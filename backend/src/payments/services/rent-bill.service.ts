import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  AccountStatus,
  Student,
  StudentDocumentType,
} from '../../students/schemas/student.schema.js';
import {
  RentRecord,
  RentRecordDocument,
} from '../schemas/rent-record.schema.js';
import { Payment, PaymentDocument } from '../schemas/payment.schema.js';
import {
  PaymentSettings,
  PaymentSettingsDocument,
} from '../schemas/payment-settings.schema.js';
import { GenerateBillDto } from '../dto/generate-bill.dto.js';
import { GenerateBulkBillsDto } from '../dto/generate-bulk-bills.dto.js';
import { UpdateBillDto } from '../dto/update-bill.dto.js';
import { DuesQueryDto } from '../dto/dues-query.dto.js';
import {
  AuthUserContext,
  PaymentsCoreService,
} from './payments-core.service.js';

@Injectable()
export class RentBillService {
  constructor(
    private readonly core: PaymentsCoreService,
    @InjectModel(Student.name)
    private readonly studentModel: Model<StudentDocumentType>,
    @InjectModel(RentRecord.name)
    private readonly rentRecordModel: Model<RentRecordDocument>,
    @InjectModel(Payment.name)
    private readonly paymentModel: Model<PaymentDocument>,
    @InjectModel(PaymentSettings.name)
    private readonly settingsModel: Model<PaymentSettingsDocument>,
  ) {}

  private async getInvoicePrefix(pgId: Types.ObjectId): Promise<string> {
    const settings = await this.settingsModel
      .findOne({ pgId })
      .select('invoicePrefix')
      .lean()
      .exec();
    return settings?.invoicePrefix || 'PGM-BILL';
  }

  private async getDefaultDueDay(pgId: Types.ObjectId): Promise<number> {
    const settings = await this.settingsModel
      .findOne({ pgId })
      .select('defaultDueDay')
      .lean()
      .exec();
    return settings?.defaultDueDay || 5;
  }

  async generateBill(user: AuthUserContext, dto: GenerateBillDto) {
    const residentId = dto.residentId || dto.studentId;
    if (!residentId) {
      throw new BadRequestException('residentId is required');
    }

    const pgIds = await this.core.resolveAuthorizedPgIds(user);
    const { student, pgId } = await this.core.findAuthorizedStudent(
      user,
      residentId,
      pgIds,
    );

    if (student.accountStatus !== AccountStatus.ACTIVE) {
      throw new BadRequestException(
        'Cannot generate a rent bill for an inactive or checked-out resident',
      );
    }

    const duplicate = await this.rentRecordModel
      .findOne({
        pgId,
        studentId: student._id,
        billingMonth: dto.billingMonth,
        billingYear: dto.billingYear,
      })
      .exec();
    if (duplicate) {
      throw new ConflictException(
        `A rent bill${duplicate.billNumber ? ` (${duplicate.billNumber})` : ''} already exists for ${student.name} for ${dto.billingMonth}/${dto.billingYear}`,
      );
    }

    const room = await this.core.resolveRoom(student, pgId);
    const resolvedRent =
      (dto.rentAmount && dto.rentAmount > 0 ? dto.rentAmount : 0) ||
      (student.accommodation?.monthlyRent && student.accommodation.monthlyRent > 0
        ? student.accommodation.monthlyRent
        : 0) ||
      (room?.rentPerBed && room.rentPerBed > 0 ? room.rentPerBed : 0) ||
      (room?.monthlyRent && room.monthlyRent > 0 ? room.monthlyRent : 0) ||
      0;
    const rentPaise = this.core.toPaise(resolvedRent);
    if (rentPaise <= 0) {
      throw new BadRequestException(
        'Monthly rent is not configured for this resident or room',
      );
    }

    const electricityPaise = this.core.toPaise(dto.electricityCharges || 0);
    const maintenancePaise = this.core.toPaise(dto.maintenanceCharges || 0);
    const extraPaise = this.core.toPaise(
      dto.extraCharges ?? dto.additionalCharges ?? 0,
    );
    const discountPaise = this.core.toPaise(dto.discount || 0);
    const grossPaise = rentPaise + electricityPaise + maintenancePaise + extraPaise;
    if (discountPaise > grossPaise) {
      throw new BadRequestException(
        'Discount cannot exceed total rent and charges',
      );
    }

    const dueDate = this.core.parseDateOrThrow(dto.dueDate, 'due date');
    const totalPaise = grossPaise - discountPaise;
    const prefix = await this.getInvoicePrefix(pgId);

    let created: RentRecordDocument;
    try {
      const billNumber = await this.core.generateBillNumber(
        prefix,
        dto.billingMonth,
        dto.billingYear,
      );
      created = await this.rentRecordModel.create({
        pgId,
        studentId: student._id,
        roomId: room?._id || null,
        billNumber,
        billingMonth: dto.billingMonth,
        billingYear: dto.billingYear,
        monthlyRent: rentPaise,
        electricityCharges: electricityPaise,
        maintenanceCharges: maintenancePaise,
        additionalCharges: extraPaise,
        discount: discountPaise,
        totalAmount: totalPaise,
        amountPaid: 0,
        remainingAmount: totalPaise,
        dueDate,
        paymentStatus: this.core.calculateStatus(0, totalPaise, dueDate),
        notes: dto.notes?.trim() || undefined,
        generatedBy: new Types.ObjectId(user.userId),
      });
    } catch (error: any) {
      if (error?.code === 11000) {
        throw new ConflictException(
          `Duplicate bill detected for ${student.name} for ${dto.billingMonth}/${dto.billingYear}`,
        );
      }
      throw error;
    }

    await this.core.syncStudentRentSummary(pgId, student._id as Types.ObjectId);

    const populated = await this.rentRecordModel
      .findById(created._id)
      .populate('studentId', 'name studentId phone email accommodation.roomNumber')
      .populate('roomId', 'roomNumber floor')
      .populate('pgId', 'name city')
      .exec();

    return this.core.success(
      'Rent bill generated successfully',
      this.core.formatBill(populated || created),
    );
  }

  async generateBulkBills(user: AuthUserContext, dto: GenerateBulkBillsDto) {
    const pgIds = await this.core.resolveAuthorizedPgIds(user);
    const filter: any = {
      accountStatus: AccountStatus.ACTIVE,
    };
    if (user.role === 'SUPER_ADMIN') {
      filter['accommodation.pgId'] = { $in: pgIds.map((id) => id.toString()) };
    } else {
      filter.ownerId = new Types.ObjectId(user.userId);
    }

    const requestedIds = dto.residentIds?.length
      ? dto.residentIds
      : dto.studentIds?.length
        ? dto.studentIds
        : [];
    if (requestedIds.length > 0) {
      const objectIds = requestedIds.filter((id) => Types.ObjectId.isValid(id));
      filter.$or = [
        { studentId: { $in: requestedIds } },
        ...(objectIds.length
          ? [{ _id: { $in: objectIds.map((id) => new Types.ObjectId(id)) } }]
          : []),
      ];
    }

    const eligibleResidents = await this.studentModel.find(filter).exec();

    const electricityPaise = this.core.toPaise(dto.electricityCharges || 0);
    const maintenancePaise = this.core.toPaise(dto.maintenanceCharges || 0);
    const extraPaise = this.core.toPaise(
      dto.extraCharges ?? dto.additionalCharges ?? 0,
    );
    const discountPaise = this.core.toPaise(dto.discount || 0);

    const generated: any[] = [];
    const skippedResidentIds: string[] = [];
    const failed: { residentId: string; reason: string }[] = [];

    for (const student of eligibleResidents) {
      let pgId: Types.ObjectId | null = null;
      const accPgId = student.accommodation?.pgId;
      if (accPgId && Types.ObjectId.isValid(accPgId)) {
        const candidate = new Types.ObjectId(accPgId);
        if (pgIds.some((id) => id.equals(candidate))) {
          pgId = candidate;
        }
      }
      if (!pgId && pgIds.length > 0 && user.role !== 'SUPER_ADMIN') {
        pgId = pgIds[0];
      }
      if (!pgId) {
        failed.push({
          residentId: student.studentId,
          reason: 'Resident is not linked to an authorized PG',
        });
        continue;
      }

      try {
        const existing = await this.rentRecordModel
          .findOne({
            pgId,
            studentId: student._id,
            billingMonth: dto.billingMonth,
            billingYear: dto.billingYear,
          })
          .select('_id')
          .lean()
          .exec();
        if (existing) {
          skippedResidentIds.push(student.studentId);
          continue;
        }

        const room = await this.core.resolveRoom(student, pgId);
        const resolvedRent =
          (student.accommodation?.monthlyRent &&
          student.accommodation.monthlyRent > 0
            ? student.accommodation.monthlyRent
            : 0) ||
          (room?.rentPerBed && room.rentPerBed > 0 ? room.rentPerBed : 0) ||
          (room?.monthlyRent && room.monthlyRent > 0 ? room.monthlyRent : 0) ||
          0;
        const rentPaise = this.core.toPaise(resolvedRent);
        if (rentPaise <= 0) {
          failed.push({
            residentId: student.studentId,
            reason: 'Monthly rent not configured',
          });
          continue;
        }

        const grossPaise =
          rentPaise + electricityPaise + maintenancePaise + extraPaise;
        if (discountPaise > grossPaise) {
          failed.push({
            residentId: student.studentId,
            reason: 'Discount exceeds total charges',
          });
          continue;
        }

        const defaultDay = await this.getDefaultDueDay(pgId);
        const dueDate = dto.dueDate
          ? this.core.parseDateOrThrow(dto.dueDate, 'due date')
          : new Date(
              Date.UTC(dto.billingYear, dto.billingMonth - 1, defaultDay, 12),
            );
        const totalPaise = grossPaise - discountPaise;
        const prefix = await this.getInvoicePrefix(pgId);
        const billNumber = await this.core.generateBillNumber(
          prefix,
          dto.billingMonth,
          dto.billingYear,
        );

        const created = await this.rentRecordModel.create({
          pgId,
          studentId: student._id,
          roomId: room?._id || null,
          billNumber,
          billingMonth: dto.billingMonth,
          billingYear: dto.billingYear,
          monthlyRent: rentPaise,
          electricityCharges: electricityPaise,
          maintenanceCharges: maintenancePaise,
          additionalCharges: extraPaise,
          discount: discountPaise,
          totalAmount: totalPaise,
          amountPaid: 0,
          remainingAmount: totalPaise,
          dueDate,
          paymentStatus: this.core.calculateStatus(0, totalPaise, dueDate),
          notes: dto.notes?.trim() || undefined,
          generatedBy: new Types.ObjectId(user.userId),
        });

        await this.core.syncStudentRentSummary(
          pgId,
          student._id as Types.ObjectId,
        );
        generated.push(this.core.formatBill(created));
      } catch (error: any) {
        if (error?.code === 11000) {
          skippedResidentIds.push(student.studentId);
        } else {
          failed.push({
            residentId: student.studentId,
            reason: error?.message || 'Unexpected database error',
          });
        }
      }
    }

    return this.core.success('Bulk bill generation completed', {
      generatedCount: generated.length,
      skippedCount: skippedResidentIds.length,
      failedCount: failed.length,
      skippedResidentIds,
      failed,
      bills: generated,
    });
  }

  async findBills(user: AuthUserContext, query: DuesQueryDto) {
    const pgIds = await this.core.resolveAuthorizedPgIds(user, query.pgId);
    await this.core.refreshOverdue(pgIds);

    const filter: any = { pgId: { $in: pgIds } };
    if (query.month) filter.billingMonth = query.month;
    if (query.year) filter.billingYear = query.year;

    const status = this.core.normalizeStatusQuery(query.status);
    if (status) filter.paymentStatus = status;

    if (query.from || query.to) {
      filter.dueDate = {};
      if (query.from) filter.dueDate.$gte = new Date(query.from);
      if (query.to) filter.dueDate.$lte = this.core.endOfDayDate(query.to);
    }

    if (query.search?.trim() || query.roomNumber?.trim()) {
      const studentFilter: any =
        user.role === 'SUPER_ADMIN'
          ? { 'accommodation.pgId': { $in: pgIds.map((id) => id.toString()) } }
          : { ownerId: new Types.ObjectId(user.userId) };
      if (query.roomNumber?.trim()) {
        studentFilter['accommodation.roomNumber'] = query.roomNumber.trim();
      }
      if (query.search?.trim()) {
        const regex = new RegExp(this.core.escapeRegex(query.search.trim()), 'i');
        const matchedStudents = await this.studentModel
          .find({
            ...studentFilter,
            $or: [
              { name: regex },
              { studentId: regex },
              { 'accommodation.roomNumber': regex },
            ],
          })
          .select('_id')
          .lean()
          .exec();
        filter.$and = [
          {
            $or: [
              { billNumber: regex },
              { studentId: { $in: matchedStudents.map((s: any) => s._id) } },
            ],
          },
        ];
      } else {
        const matchedStudents = await this.studentModel
          .find(studentFilter)
          .select('_id')
          .lean()
          .exec();
        filter.studentId = { $in: matchedStudents.map((s: any) => s._id) };
      }
    }

    const page = query.page || 1;
    const limit = query.limit || 20;
    const sortField = query.sortBy || 'dueDate';
    const sort: Record<string, 1 | -1> = {
      [sortField]: query.sortOrder === 'asc' ? 1 : -1,
    };

    const [items, total] = await Promise.all([
      this.rentRecordModel
        .find(filter)
        .populate('studentId', 'name studentId phone email accommodation.roomNumber')
        .populate('roomId', 'roomNumber floor')
        .populate('pgId', 'name city')
        .sort(sort)
        .skip((page - 1) * limit)
        .limit(limit)
        .exec(),
      this.rentRecordModel.countDocuments(filter).exec(),
    ]);

    return this.core.success('Rent bills fetched successfully', {
      items: items.map((r) => this.core.formatBill(r)),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  }

  async findBillById(user: AuthUserContext, id: string) {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid bill id');
    }
    const pgIds = await this.core.resolveAuthorizedPgIds(user);
    await this.core.refreshOverdue(pgIds);
    const bill = await this.rentRecordModel
      .findOne({ _id: new Types.ObjectId(id), pgId: { $in: pgIds } })
      .populate('studentId', 'name studentId phone email accommodation')
      .populate('roomId', 'roomNumber floor')
      .populate('pgId', 'name address city contactPhone')
      .exec();
    if (!bill) throw new NotFoundException('Rent bill not found or access denied');
    return this.core.success(
      'Rent bill fetched successfully',
      this.core.formatBill(bill),
    );
  }

  async updateBill(user: AuthUserContext, id: string, dto: UpdateBillDto) {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid bill id');
    }
    const pgIds = await this.core.resolveAuthorizedPgIds(user);
    const bill = await this.rentRecordModel
      .findOne({ _id: new Types.ObjectId(id), pgId: { $in: pgIds } })
      .exec();
    if (!bill) throw new NotFoundException('Rent bill not found or access denied');

    if (dto.electricityCharges !== undefined) {
      bill.electricityCharges = this.core.toPaise(dto.electricityCharges);
    }
    if (dto.maintenanceCharges !== undefined) {
      bill.maintenanceCharges = this.core.toPaise(dto.maintenanceCharges);
    }
    if (dto.extraCharges !== undefined || dto.additionalCharges !== undefined) {
      bill.additionalCharges = this.core.toPaise(
        dto.extraCharges ?? dto.additionalCharges ?? 0,
      );
    }
    if (dto.discount !== undefined) {
      bill.discount = this.core.toPaise(dto.discount);
    }
    if (dto.dueDate !== undefined) {
      bill.dueDate = this.core.parseDateOrThrow(dto.dueDate, 'due date');
    }
    if (dto.notes !== undefined) {
      bill.notes = dto.notes.trim() || undefined;
    }

    const grossPaise =
      bill.monthlyRent +
      (bill.electricityCharges || 0) +
      (bill.maintenanceCharges || 0) +
      (bill.additionalCharges || 0);
    if (bill.discount > grossPaise) {
      throw new BadRequestException(
        'Discount cannot exceed total rent and charges',
      );
    }
    const newTotal = grossPaise - bill.discount;
    if (newTotal < bill.amountPaid) {
      throw new BadRequestException(
        `Updated bill total (${this.core.fromPaise(newTotal)}) cannot be less than amount already paid (${this.core.fromPaise(bill.amountPaid)})`,
      );
    }

    bill.totalAmount = newTotal;
    bill.remainingAmount = Math.max(0, newTotal - bill.amountPaid);
    bill.paymentStatus = this.core.calculateStatus(
      bill.amountPaid,
      bill.remainingAmount,
      bill.dueDate,
    );
    await bill.save();

    await this.core.syncStudentRentSummary(
      bill.pgId,
      bill.studentId as Types.ObjectId,
    );

    const populated = await this.rentRecordModel
      .findById(bill._id)
      .populate('studentId', 'name studentId phone email accommodation.roomNumber')
      .populate('roomId', 'roomNumber floor')
      .populate('pgId', 'name city')
      .exec();

    return this.core.success(
      'Rent bill updated successfully',
      this.core.formatBill(populated || bill),
    );
  }

  async getBillHistory(user: AuthUserContext, id: string) {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid bill id');
    }
    const pgIds = await this.core.resolveAuthorizedPgIds(user);
    const bill = await this.rentRecordModel
      .findOne({ _id: new Types.ObjectId(id), pgId: { $in: pgIds } })
      .populate('studentId', 'name studentId phone email accommodation.roomNumber')
      .populate('roomId', 'roomNumber floor')
      .populate('pgId', 'name city')
      .exec();
    if (!bill) throw new NotFoundException('Rent bill not found or access denied');

    const payments = await this.paymentModel
      .find({ rentRecordId: bill._id, pgId: { $in: pgIds } })
      .sort({ paymentDate: -1, createdAt: -1 })
      .exec();

    return this.core.success('Bill payment history fetched successfully', {
      bill: this.core.formatBill(bill),
      payments: payments.map((p) => this.core.formatPayment(p)),
    });
  }
}
