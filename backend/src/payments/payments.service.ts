import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types, ClientSession } from 'mongoose';
import { Pg, PgDocument } from '../pgs/schemas/pg.schema.js';
import {
  Student,
  StudentDocumentType,
  AccountStatus,
} from '../students/schemas/student.schema.js';
import { Room, RoomDocument } from '../rooms/schemas/room.schema.js';
import {
  RentRecord,
  RentRecordDocument,
  RentPaymentStatus,
} from './schemas/rent-record.schema.js';
import {
  Payment,
  PaymentDocument,
  PaymentTransactionStatus,
} from './schemas/payment.schema.js';
import { Counter, CounterDocument } from './schemas/counter.schema.js';
import { GenerateRentRecordsDto } from './dto/generate-rent-records.dto.js';
import { GenerateSingleBillDto } from './dto/generate-single-bill.dto.js';
import { RentRecordQueryDto } from './dto/rent-record-query.dto.js';
import { PaymentQueryDto } from './dto/payment-query.dto.js';
import { CreatePaymentDto } from './dto/create-payment.dto.js';

@Injectable()
export class PaymentsService {
  constructor(
    @InjectModel(Pg.name) private readonly pgModel: Model<PgDocument>,
    @InjectModel(Student.name)
    private readonly studentModel: Model<StudentDocumentType>,
    @InjectModel(Room.name) private readonly roomModel: Model<RoomDocument>,
    @InjectModel(RentRecord.name)
    private readonly rentRecordModel: Model<RentRecordDocument>,
    @InjectModel(Payment.name)
    private readonly paymentModel: Model<PaymentDocument>,
    @Optional()
    @InjectModel(Counter.name)
    private readonly counterModel?: Model<CounterDocument>,
  ) {}

  private escapeRegex(value: string): string {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  private endOfDayDate(dateStr: string): Date {
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr.trim())) {
      return new Date(`${dateStr.trim()}T23:59:59.999Z`);
    }
    return new Date(dateStr);
  }

  private toPaise(amount: number): number {
    const value = Number(amount);
    if (!Number.isFinite(value) || value < 0) {
      throw new BadRequestException('Amount must be a valid positive number');
    }
    return Math.round((value + Number.EPSILON) * 100);
  }

  private fromPaise(amount: number): number {
    return Number((amount / 100).toFixed(2));
  }

  private startOfToday(): Date {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }

  private calculateStatus(
    amountPaidPaise: number,
    remainingPaise: number,
    dueDate: Date,
  ): RentPaymentStatus {
    if (remainingPaise === 0) return RentPaymentStatus.PAID;
    if (amountPaidPaise > 0) return RentPaymentStatus.PARTIALLY_PAID;
    if (dueDate < this.startOfToday()) return RentPaymentStatus.OVERDUE;
    return RentPaymentStatus.PENDING;
  }

  private formatRent(record: any): any {
    const obj = record?.toJSON ? record.toJSON() : { ...record };
    const student =
      obj.studentId && typeof obj.studentId === 'object'
        ? {
            id:
              obj.studentId.id ||
              obj.studentId._id?.toString() ||
              obj.studentId.toString(),
            studentId: obj.studentId.studentId,
            name: obj.studentId.name,
            phone: obj.studentId.phone,
            roomNumber:
              obj.studentId.accommodation?.roomNumber ||
              obj.roomId?.roomNumber ||
              null,
          }
        : null;
    const room =
      obj.roomId && typeof obj.roomId === 'object'
        ? {
            id: obj.roomId.id || obj.roomId._id?.toString(),
            roomNumber: obj.roomId.roomNumber,
          }
        : null;
    const pg =
      obj.pgId && typeof obj.pgId === 'object'
        ? {
            id: obj.pgId.id || obj.pgId._id?.toString(),
            name: obj.pgId.name,
          }
        : null;
    return {
      ...obj,
      id: obj.id || obj._id?.toString(),
      pgId: obj.pgId?.id || obj.pgId?._id?.toString() || obj.pgId?.toString(),
      studentId:
        obj.studentId?.id ||
        obj.studentId?._id?.toString() ||
        obj.studentId?.toString(),
      roomId:
        obj.roomId?.id ||
        obj.roomId?._id?.toString() ||
        obj.roomId?.toString() ||
        null,
      monthlyRent: this.fromPaise(obj.monthlyRent || 0),
      additionalCharges: this.fromPaise(obj.additionalCharges || 0),
      discount: this.fromPaise(obj.discount || 0),
      totalAmount: this.fromPaise(obj.totalAmount || 0),
      amountPaid: this.fromPaise(obj.amountPaid || 0),
      remainingAmount: this.fromPaise(obj.remainingAmount || 0),
      dueDate: obj.dueDate?.toISOString?.() || obj.dueDate,
      student,
      room,
      pg,
    };
  }

  private formatPayment(record: any): any {
    const obj = record?.toJSON ? record.toJSON() : { ...record };
    const student =
      obj.studentId && typeof obj.studentId === 'object'
        ? {
            id: obj.studentId.id || obj.studentId._id?.toString(),
            studentId: obj.studentId.studentId,
            name: obj.studentId.name,
            phone: obj.studentId.phone,
            accommodation: obj.studentId.accommodation,
          }
        : null;
    const pg =
      obj.pgId && typeof obj.pgId === 'object'
        ? {
            id: obj.pgId.id || obj.pgId._id?.toString(),
            name: obj.pgId.name,
          }
        : null;
    return {
      ...obj,
      id: obj.id || obj._id?.toString(),
      pgId: obj.pgId?.id || obj.pgId?._id?.toString() || obj.pgId?.toString(),
      studentId:
        obj.studentId?.id ||
        obj.studentId?._id?.toString() ||
        obj.studentId?.toString(),
      rentRecordId:
        obj.rentRecordId?.id ||
        obj.rentRecordId?._id?.toString() ||
        obj.rentRecordId?.toString(),
      recordedBy: obj.recordedBy?.toString(),
      amount: this.fromPaise(obj.amount || 0),
      student,
      pg,
    };
  }

  private async getOwnedPgIds(ownerId: string): Promise<Types.ObjectId[]> {
    if (!Types.ObjectId.isValid(ownerId)) {
      throw new BadRequestException('Invalid authenticated owner');
    }
    const pgs = await this.pgModel
      .find({ ownerId: new Types.ObjectId(ownerId) })
      .select('_id')
      .lean()
      .exec();
    return pgs.map((pg: any) => pg._id as Types.ObjectId);
  }

  private async validateOwnedPgFilter(
    ownerId: string,
    suppliedPgId?: string,
  ): Promise<Types.ObjectId[]> {
    const ownedPgIds = await this.getOwnedPgIds(ownerId);
    if (ownedPgIds.length === 0) {
      throw new NotFoundException('No PG found for this owner');
    }

    if (!suppliedPgId) return ownedPgIds;
    if (!Types.ObjectId.isValid(suppliedPgId)) {
      throw new BadRequestException('Invalid PG id');
    }
    const supplied = new Types.ObjectId(suppliedPgId);
    if (!ownedPgIds.some((id) => id.equals(supplied))) {
      throw new NotFoundException('PG not found or access denied');
    }
    return [supplied];
  }

  private async refreshOverdue(pgIds: Types.ObjectId[]): Promise<void> {
    await this.rentRecordModel.updateMany(
      {
        pgId: { $in: pgIds },
        paymentStatus: RentPaymentStatus.PENDING,
        amountPaid: 0,
        dueDate: { $lt: this.startOfToday() },
      },
      { $set: { paymentStatus: RentPaymentStatus.OVERDUE } },
    );
  }

  private async findOwnedStudent(
    ownerId: string,
    studentId: string,
    pgIds?: Types.ObjectId[],
  ): Promise<{ student: StudentDocumentType; pgId: Types.ObjectId }> {
    const ownedPgIds = pgIds || (await this.getOwnedPgIds(ownerId));
    if (ownedPgIds.length === 0) {
      throw new NotFoundException('No PG found for this owner');
    }

    const query: any = {
      ownerId: new Types.ObjectId(ownerId),
    };
    if (Types.ObjectId.isValid(studentId)) {
      query.$or = [
        { _id: new Types.ObjectId(studentId) },
        { studentId },
      ];
    } else {
      query.studentId = studentId;
    }

    const student = await this.studentModel.findOne(query).exec();
    if (!student) {
      throw new NotFoundException('Student not found or access denied');
    }

    const accommodationPgId = student.accommodation?.pgId;
    let pgId: Types.ObjectId | null = null;
    if (accommodationPgId && Types.ObjectId.isValid(accommodationPgId)) {
      const candidate = new Types.ObjectId(accommodationPgId);
      if (ownedPgIds.some((id) => id.equals(candidate))) pgId = candidate;
    }

    if (!pgId) {
      const room = await this.roomModel
        .findOne({
          ownerId: new Types.ObjectId(ownerId),
          pgId: { $in: ownedPgIds },
          roomNumber: student.accommodation?.roomNumber,
        })
        .select('_id pgId')
        .exec();
      if (room) pgId = room.pgId;
    }

    if (!pgId && student.ownerId?.toString() === ownerId && ownedPgIds.length > 0) {
      pgId = ownedPgIds[0];
    }

    if (!pgId) {
      throw new NotFoundException('Student does not belong to an accessible PG');
    }
    return { student, pgId };
  }

  private async resolveRoom(
    student: StudentDocumentType,
    pgId: Types.ObjectId,
  ): Promise<RoomDocument | null> {
    const accommodation = student.accommodation || ({} as any);
    if (accommodation.roomId && Types.ObjectId.isValid(accommodation.roomId)) {
      const room = await this.roomModel
        .findOne({
          _id: new Types.ObjectId(accommodation.roomId),
          pgId,
        })
        .exec();
      if (room) return room;
    }
    if (!accommodation.roomNumber) return null;
    return this.roomModel
      .findOne({ pgId, roomNumber: accommodation.roomNumber })
      .exec();
  }

  private async nextSequence(
    counterId: string,
    session?: ClientSession,
  ): Promise<number | null> {
    if (!this.counterModel) return null;
    const doc = await this.counterModel
      .findOneAndUpdate(
        { key: counterId },
        { $inc: { seq: 1 } },
        { new: true, upsert: true, session: session || undefined },
      )
      .exec();
    return doc?.seq ?? null;
  }

  private async generateBillNumber(
    billingMonth: number,
    billingYear: number,
    session?: ClientSession,
  ): Promise<string> {
    const period = `${billingYear}${String(billingMonth).padStart(2, '0')}`;
    const prefix = `BILL-${period}-`;
    const seq = await this.nextSequence(`bill-${period}`, session);
    if (seq !== null) {
      return `${prefix}${String(seq).padStart(5, '0')}`;
    }

    const latest = await this.rentRecordModel
      .findOne({ billNumber: { $regex: `^${prefix}` } })
      .sort({ billNumber: -1 })
      .select('billNumber')
      .session(session || null)
      .exec();

    let sequence = 1;
    if (latest?.billNumber) {
      const match = latest.billNumber.match(/(\d+)$/);
      if (match) sequence = Number(match[1]) + 1;
    }
    return `${prefix}${String(sequence).padStart(5, '0')}`;
  }

  private async generateTransactionId(
    session?: ClientSession,
  ): Promise<string> {
    const year = new Date().getFullYear();
    const prefix = `PGM-${year}-`;
    const seq = await this.nextSequence(`txn-${year}`, session);
    if (seq !== null) {
      return `${prefix}${String(seq).padStart(5, '0')}`;
    }

    const latest = await this.paymentModel
      .findOne({ transactionId: { $regex: `^${prefix}` } })
      .sort({ transactionId: -1 })
      .select('transactionId')
      .session(session || null)
      .exec();

    let sequence = 1;
    if (latest?.transactionId) {
      const match = latest.transactionId.match(/(\d+)$/);
      if (match) sequence = Number(match[1]) + 1;
    }
    return `${prefix}${String(sequence).padStart(5, '0')}`;
  }

  private async syncStudentRentSummary(
    ownerId: string,
    pgId: Types.ObjectId,
    studentId: Types.ObjectId,
    session?: ClientSession,
  ): Promise<void> {
    const allRecords = await this.rentRecordModel
      .find({ pgId, studentId })
      .sort({ dueDate: 1 })
      .session(session || null)
      .exec();

    if (!allRecords.length) return;

    const totalRemainingPaise = allRecords.reduce(
      (sum, r) => sum + (r.remainingAmount || 0),
      0,
    );
    const unpaidRecords = allRecords.filter((r) => (r.remainingAmount || 0) > 0);
    const hasOverdue = unpaidRecords.some(
      (r) => r.paymentStatus === RentPaymentStatus.OVERDUE,
    );
    const hasPartial = allRecords.some(
      (r) => r.paymentStatus === RentPaymentStatus.PARTIALLY_PAID,
    );

    let derivedStatus = 'PAID';
    if (totalRemainingPaise > 0) {
      if (hasOverdue) derivedStatus = 'OVERDUE';
      else if (hasPartial) derivedStatus = 'PARTIAL';
      else derivedStatus = 'PENDING';
    }

    const nextDue = unpaidRecords[0]?.dueDate || allRecords[allRecords.length - 1]?.dueDate;

    await this.studentModel.updateOne(
      { _id: studentId, ownerId: new Types.ObjectId(ownerId) },
      {
        $set: {
          rentStatus: derivedStatus,
          rentDueAmount: this.fromPaise(totalRemainingPaise),
          ...(nextDue ? { nextRentDueDate: nextDue.toISOString().slice(0, 10) } : {}),
        },
      },
      session ? { session } : {},
    );
  }

  private success(message: string, data: any) {
    return { success: true, message, data };
  }

  async generateRentRecords(ownerId: string, dto: GenerateRentRecordsDto) {
    const pgIds = await this.getOwnedPgIds(ownerId);
    if (pgIds.length === 0) {
      throw new NotFoundException('No PG found for this owner');
    }

    const filter: any = {
      ownerId: new Types.ObjectId(ownerId),
      accountStatus: AccountStatus.ACTIVE,
      'accommodation.pgId': { $in: pgIds.map((id) => id.toString()) },
    };
    if (dto.studentIds?.length) {
      const objectIds = dto.studentIds.filter((id) => Types.ObjectId.isValid(id));
      filter.$or = [
        { studentId: { $in: dto.studentIds } },
        ...(objectIds.length
          ? [{ _id: { $in: objectIds.map((id) => new Types.ObjectId(id)) } }]
          : []),
      ];
    }

    const students = await this.studentModel.find(filter).exec();
    const dueDate = dto.dueDate
      ? new Date(`${dto.dueDate.slice(0, 10)}T12:00:00.000Z`)
      : new Date(Date.UTC(dto.billingYear, dto.billingMonth - 1, 5, 12));

    const additionalChargesPaise = this.toPaise(dto.additionalCharges || 0);
    const discountPaise = this.toPaise(dto.discount || 0);
    const created: RentRecordDocument[] = [];
    const skipped: string[] = [];

    for (const student of students) {
      let pgId: Types.ObjectId | null = null;
      if (
        student.accommodation?.pgId &&
        Types.ObjectId.isValid(student.accommodation.pgId)
      ) {
        const candidate = new Types.ObjectId(student.accommodation.pgId);
        if (pgIds.some((id) => id.equals(candidate))) pgId = candidate;
      }
      if (!pgId) continue;

      const room = await this.resolveRoom(student, pgId);
      const monthlyRentPaise = this.toPaise(
        student.accommodation?.monthlyRent ??
          room?.rentPerBed ??
          room?.monthlyRent ??
          0,
      );
      if (monthlyRentPaise <= 0) {
        skipped.push(student.studentId);
        continue;
      }
      if (discountPaise > monthlyRentPaise + additionalChargesPaise) {
        throw new BadRequestException(
          `Discount cannot exceed total rent for student ${student.studentId}`,
        );
      }

      const totalAmountPaise =
        monthlyRentPaise + additionalChargesPaise - discountPaise;
      const existing = await this.rentRecordModel.findOne({
        pgId,
        studentId: student._id,
        billingMonth: dto.billingMonth,
        billingYear: dto.billingYear,
      });
      if (existing) {
        skipped.push(student.studentId);
        continue;
      }

      try {
        const billNumber = await this.generateBillNumber(
          dto.billingMonth,
          dto.billingYear,
        );
        const record = await this.rentRecordModel.create({
          pgId,
          studentId: student._id,
          roomId: room?._id || null,
          billNumber,
          billingMonth: dto.billingMonth,
          billingYear: dto.billingYear,
          monthlyRent: monthlyRentPaise,
          additionalCharges: additionalChargesPaise,
          discount: discountPaise,
          totalAmount: totalAmountPaise,
          amountPaid: 0,
          remainingAmount: totalAmountPaise,
          dueDate,
          paymentStatus: this.calculateStatus(0, totalAmountPaise, dueDate),
          generatedBy: new Types.ObjectId(ownerId),
        });
        await this.syncStudentRentSummary(
          ownerId,
          pgId,
          student._id as Types.ObjectId,
        );
        created.push(record);
      } catch (error: any) {
        if (error?.code === 11000) {
          skipped.push(student.studentId);
          continue;
        }
        throw error;
      }
    }

    return this.success('Rent records generation completed', {
      created: created.length,
      skipped: skipped.length,
      skippedStudentIds: skipped,
      records: created.map((record) => this.formatRent(record)),
    });
  }

  async getStudentBillPreview(
    ownerId: string,
    studentId: string,
    month?: number,
    year?: number,
  ) {
    const pgIds = await this.getOwnedPgIds(ownerId);
    const { student, pgId } = await this.findOwnedStudent(
      ownerId,
      studentId,
      pgIds,
    );
    const now = new Date();
    const billingMonth = month && month >= 1 && month <= 12 ? month : now.getMonth() + 1;
    const billingYear = year && year >= 2000 && year <= 2100 ? year : now.getFullYear();

    const [pg, room, existing] = await Promise.all([
      this.pgModel.findById(pgId).select('name address city').lean().exec(),
      this.resolveRoom(student, pgId),
      this.rentRecordModel
        .findOne({
          pgId,
          studentId: student._id,
          billingMonth,
          billingYear,
        })
        .populate('studentId', 'name studentId phone accommodation.roomNumber')
        .populate('roomId', 'roomNumber')
        .populate('pgId', 'name')
        .exec(),
    ]);

    const monthlyRentRupees = Number(
      student.accommodation?.monthlyRent ??
        room?.rentPerBed ??
        room?.monthlyRent ??
        0,
    );

    const suggestedDueDate = `${billingYear}-${String(billingMonth).padStart(2, '0')}-05`;

    return this.success('Bill preview fetched successfully', {
      student: {
        id: student._id.toString(),
        studentId: student.studentId,
        name: student.name,
        phone: student.phone,
        email: student.email,
        accountStatus: student.accountStatus,
      },
      pg: pg
        ? {
            id: pg._id.toString(),
            name: pg.name,
            city: (pg as any).city || '',
            address: (pg as any).address || '',
          }
        : null,
      room: {
        id: room?._id?.toString() || student.accommodation?.roomId || null,
        roomNumber:
          room?.roomNumber || student.accommodation?.roomNumber || null,
        floor: student.accommodation?.floor || (room as any)?.floor || null,
        roomType: (room as any)?.roomType || null,
        bedNumber: student.accommodation?.bedNumber || null,
      },
      monthlyRent: monthlyRentRupees,
      billingMonth,
      billingYear,
      suggestedDueDate,
      alreadyGenerated: Boolean(existing),
      existingBill: existing ? this.formatRent(existing) : null,
    });
  }

  async generateSingleBill(
    ownerId: string,
    studentId: string,
    dto: GenerateSingleBillDto,
  ) {
    const pgIds = await this.getOwnedPgIds(ownerId);
    const { student, pgId } = await this.findOwnedStudent(
      ownerId,
      studentId,
      pgIds,
    );

    if (student.accountStatus !== AccountStatus.ACTIVE) {
      throw new BadRequestException(
        'Cannot generate a rent bill for an inactive resident',
      );
    }

    const existing = await this.rentRecordModel
      .findOne({
        pgId,
        studentId: student._id,
        billingMonth: dto.billingMonth,
        billingYear: dto.billingYear,
      })
      .exec();
    if (existing) {
      const label = existing.billNumber ? ` (${existing.billNumber})` : '';
      throw new ConflictException(
        `A rent bill${label} has already been generated for ${student.name} for ${dto.billingMonth}/${dto.billingYear}`,
      );
    }

    const room = await this.resolveRoom(student, pgId);
    const monthlyRentPaise = this.toPaise(
      student.accommodation?.monthlyRent ??
        room?.rentPerBed ??
        room?.monthlyRent ??
        0,
    );
    if (monthlyRentPaise <= 0) {
      throw new BadRequestException(
        'Monthly rent is not configured for this resident or room. Please assign a rent amount first.',
      );
    }

    const additionalChargesPaise = this.toPaise(dto.additionalCharges || 0);
    const discountPaise = this.toPaise(dto.discount || 0);
    if (discountPaise > monthlyRentPaise + additionalChargesPaise) {
      throw new BadRequestException(
        'Discount cannot exceed the sum of monthly rent and additional charges',
      );
    }

    const dueDate = new Date(`${dto.dueDate.slice(0, 10)}T12:00:00.000Z`);
    if (Number.isNaN(dueDate.getTime())) {
      throw new BadRequestException('Invalid due date');
    }

    const totalAmountPaise =
      monthlyRentPaise + additionalChargesPaise - discountPaise;

    let record: RentRecordDocument;
    try {
      const billNumber = await this.generateBillNumber(
        dto.billingMonth,
        dto.billingYear,
      );
      record = await this.rentRecordModel.create({
        pgId,
        studentId: student._id,
        roomId: room?._id || null,
        billNumber,
        billingMonth: dto.billingMonth,
        billingYear: dto.billingYear,
        monthlyRent: monthlyRentPaise,
        additionalCharges: additionalChargesPaise,
        discount: discountPaise,
        totalAmount: totalAmountPaise,
        amountPaid: 0,
        remainingAmount: totalAmountPaise,
        dueDate,
        paymentStatus: this.calculateStatus(0, totalAmountPaise, dueDate),
        notes: dto.notes?.trim() || undefined,
        generatedBy: new Types.ObjectId(ownerId),
      });
    } catch (error: any) {
      if (error?.code === 11000) {
        throw new ConflictException(
          `A rent bill already exists for ${student.name} for ${dto.billingMonth}/${dto.billingYear}`,
        );
      }
      throw error;
    }

    await this.syncStudentRentSummary(
      ownerId,
      pgId,
      student._id as Types.ObjectId,
    );

    const populated = await this.rentRecordModel
      .findById(record._id)
      .populate('studentId', 'name studentId phone accommodation.roomNumber')
      .populate('roomId', 'roomNumber')
      .populate('pgId', 'name')
      .exec();

    return this.success('Monthly rent bill generated successfully', {
      bill: this.formatRent(populated || record),
    });
  }

  async findRentRecords(ownerId: string, query: RentRecordQueryDto) {
    const pgIds = await this.validateOwnedPgFilter(ownerId, query.pgId);
    await this.refreshOverdue(pgIds);

    const filter: any = {
      pgId: { $in: pgIds },
    };
    if (query.month) filter.billingMonth = query.month;
    if (query.year) filter.billingYear = query.year;
    if (query.status) filter.paymentStatus = query.status;
    if (query.dueDateFrom || query.dueDateTo) {
      filter.dueDate = {};
      if (query.dueDateFrom) filter.dueDate.$gte = new Date(query.dueDateFrom);
      if (query.dueDateTo)
        filter.dueDate.$lte = this.endOfDayDate(query.dueDateTo);
    }
    if (query.studentId) {
      const student = await this.findOwnedStudent(ownerId, query.studentId, pgIds);
      filter.studentId = student.student._id;
    }
    if (query.roomId) {
      if (!Types.ObjectId.isValid(query.roomId)) {
        throw new BadRequestException('Invalid room id');
      }
      filter.roomId = new Types.ObjectId(query.roomId);
    }
    if (query.search?.trim()) {
      const regex = new RegExp(this.escapeRegex(query.search.trim()), 'i');
      const students = await this.studentModel
        .find({
          ownerId: new Types.ObjectId(ownerId),
          $or: [
            { name: regex },
            { studentId: regex },
            { 'accommodation.roomNumber': regex },
          ],
        })
        .select('_id')
        .lean()
        .exec();
      const searchClause = {
        $or: [
          { billNumber: regex },
          { studentId: { $in: students.map((student: any) => student._id) } },
        ],
      };
      if (filter.$and) {
        filter.$and.push(searchClause);
      } else {
        filter.$and = [searchClause];
      }
    }

    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;
    const sortField =
      query.sortBy && ['dueDate', 'totalAmount', 'amountPaid', 'createdAt'].includes(query.sortBy)
        ? query.sortBy
        : 'createdAt';
    const sort: Record<string, 1 | -1> = {
      [sortField]: query.sortOrder === 'asc' ? 1 : -1,
    };

    const [records, total] = await Promise.all([
      this.rentRecordModel
        .find(filter)
        .populate('studentId', 'name studentId phone accommodation.roomNumber')
        .populate('roomId', 'roomNumber')
        .populate('pgId', 'name')
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .exec(),
      this.rentRecordModel.countDocuments(filter).exec(),
    ]);

    return this.success('Rent records fetched successfully', {
      items: records.map((record) => this.formatRent(record)),
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  }

  async findRentRecord(ownerId: string, id: string) {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid rent record id');
    }
    const pgIds = await this.getOwnedPgIds(ownerId);
    await this.refreshOverdue(pgIds);
    const record = await this.rentRecordModel
      .findOne({ _id: new Types.ObjectId(id), pgId: { $in: pgIds } })
      .populate('studentId', 'name studentId phone accommodation')
      .populate('roomId', 'roomNumber')
      .populate('pgId', 'name')
      .exec();
    if (!record) throw new NotFoundException('Rent record not found or access denied');
    return this.success('Rent record fetched successfully', this.formatRent(record));
  }

  async findStudentRentRecords(ownerId: string, studentId: string, query: RentRecordQueryDto) {
    const pgIds = await this.validateOwnedPgFilter(ownerId, query.pgId);
    const { student } = await this.findOwnedStudent(ownerId, studentId, pgIds);
    await this.refreshOverdue(pgIds);

    const filter: any = {
      pgId: { $in: pgIds },
      studentId: student._id,
    };
    if (query.month) filter.billingMonth = query.month;
    if (query.year) filter.billingYear = query.year;
    if (query.status) filter.paymentStatus = query.status;

    const page = query.page || 1;
    const limit = query.limit || 20;
    const [items, total] = await Promise.all([
      this.rentRecordModel
        .find(filter)
        .populate('roomId', 'roomNumber')
        .sort({ billingYear: -1, billingMonth: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .exec(),
      this.rentRecordModel.countDocuments(filter).exec(),
    ]);
    return this.success('Student rent records fetched successfully', {
      items: items.map((record) => this.formatRent(record)),
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  }

  async findRentTransactions(ownerId: string, rentRecordId: string) {
    if (!Types.ObjectId.isValid(rentRecordId)) {
      throw new BadRequestException('Invalid rent record id');
    }
    const pgIds = await this.getOwnedPgIds(ownerId);
    const rent = await this.rentRecordModel
      .findOne({
        _id: new Types.ObjectId(rentRecordId),
        pgId: { $in: pgIds },
      })
      .exec();
    if (!rent) throw new NotFoundException('Rent record not found or access denied');
    const items = await this.paymentModel
      .find({ rentRecordId: rent._id })
      .sort({ paymentDate: -1, createdAt: -1 })
      .exec();
    return this.success('Rent transactions fetched successfully', {
      rentRecord: this.formatRent(rent),
      items: items.map((item) => this.formatPayment(item)),
    });
  }

  private async generateReceiptNumber(session?: ClientSession): Promise<string> {
    const year = new Date().getFullYear();
    const prefix = `RCP-${year}-`;
    const seq = await this.nextSequence(`rcp-${year}`, session);
    if (seq !== null) {
      return `${prefix}${String(seq).padStart(5, '0')}`;
    }
    return `${prefix}${Date.now().toString().slice(-6)}`;
  }

  async findResidentTransactions(
    ownerId: string,
    residentId: string,
    query: PaymentQueryDto,
  ) {
    const pgIds = await this.validateOwnedPgFilter(ownerId, query.pgId);
    const { student } = await this.findOwnedStudent(ownerId, residentId, pgIds);
    const filter: any = { pgId: { $in: pgIds }, studentId: student._id };
    if (query.paymentMethod) filter.paymentMethod = query.paymentMethod;
    if (query.paymentStatus) filter.paymentStatus = query.paymentStatus;
    if (query.from || query.to) {
      filter.paymentDate = {};
      if (query.from) filter.paymentDate.$gte = new Date(query.from);
      if (query.to) filter.paymentDate.$lte = this.endOfDayDate(query.to);
    }

    const page = query.page || 1;
    const limit = query.limit || 20;
    const [items, total] = await Promise.all([
      this.paymentModel
        .find(filter)
        .populate('studentId', 'name studentId phone accommodation.roomNumber')
        .populate('rentRecordId', 'billNumber billingMonth billingYear totalAmount amountPaid remainingAmount paymentStatus')
        .populate('pgId', 'name')
        .sort({ paymentDate: -1, createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .exec(),
      this.paymentModel.countDocuments(filter).exec(),
    ]);

    return this.success('Resident payment transactions fetched successfully', {
      items: items.map((item) => this.formatPayment(item)),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  }

  async recordPayment(
    ownerId: string,
    dto: CreatePaymentDto,
    idempotencyKey?: string,
  ) {
    const residentIdInput = dto.residentId || dto.studentId || '';
    const billIdInput = dto.billId || dto.rentRecordId || '';
    const refInput = (dto.transactionReference || dto.referenceNumber || '').trim() || undefined;
    const key = dto.idempotencyKey || idempotencyKey;

    if (!residentIdInput) {
      throw new BadRequestException('studentId / residentId is required');
    }
    if (!billIdInput) {
      throw new BadRequestException('rentRecordId / billId is required');
    }

    if (key) {
      const existing = await this.paymentModel.findOne({ idempotencyKey: key }).exec();
      if (existing) {
        if (!Types.ObjectId.isValid(billIdInput)) {
          throw new BadRequestException('Invalid rent record / bill id');
        }
        const pgIds = await this.getOwnedPgIds(ownerId);
        const { student } = await this.findOwnedStudent(ownerId, residentIdInput, pgIds);
        if (
          existing.studentId.toString() !== student._id.toString() ||
          existing.rentRecordId.toString() !== billIdInput ||
          existing.amount !== this.toPaise(dto.amount) ||
          !pgIds.some((pgId) => pgId.equals(existing.pgId))
        ) {
          throw new ConflictException('Idempotency key was already used for another payment');
        }
        const rent = await this.rentRecordModel
          .findById(existing.rentRecordId)
          .exec();
        if (!rent) throw new NotFoundException('Existing payment rent record not found');
        return this.success('Payment already recorded', {
          transactionId: existing.transactionId,
          receiptNumber: existing.receiptNumber,
          amount: this.fromPaise(existing.amount),
          amountPaid: this.fromPaise(rent.amountPaid),
          remainingAmount: this.fromPaise(rent.remainingAmount),
          paymentStatus: rent.paymentStatus,
          duplicate: true,
        });
      }
    }

    if (!Types.ObjectId.isValid(billIdInput)) {
      throw new BadRequestException('Invalid rent record / bill id');
    }
    const pgIds = await this.getOwnedPgIds(ownerId);
    const { student } = await this.findOwnedStudent(
      ownerId,
      residentIdInput,
      pgIds,
    );
    const rent = await this.rentRecordModel
      .findOne({
        _id: new Types.ObjectId(billIdInput),
        studentId: student._id,
        pgId: { $in: pgIds },
      })
      .exec();
    if (!rent) {
      throw new NotFoundException('Rent record not found or access denied');
    }

    if (refInput) {
      const dupRef = await this.paymentModel
        .findOne({ pgId: rent.pgId, referenceNumber: refInput })
        .select('transactionId')
        .lean()
        .exec();
      if (dupRef) {
        throw new ConflictException(
          `Transaction reference "${refInput}" was already used (${dupRef.transactionId})`,
        );
      }
    }

    const amountPaise = this.toPaise(dto.amount);
    if (amountPaise <= 0) throw new BadRequestException('Payment amount must be greater than zero');
    if (amountPaise > rent.remainingAmount) {
      throw new BadRequestException(
        `Payment amount exceeds the outstanding amount of ${this.fromPaise(rent.remainingAmount)}`,
      );
    }

    const paymentDate = new Date(dto.paymentDate);
    if (Number.isNaN(paymentDate.getTime())) {
      throw new BadRequestException('Invalid payment date');
    }

    const performUpdate = async (session?: ClientSession) => {
      if (key) {
        const inTransactionDuplicate = await this.paymentModel
          .findOne({ idempotencyKey: key })
          .session(session || null)
          .exec();
        if (inTransactionDuplicate) return inTransactionDuplicate;
      }

      // Guard against concurrent overpayment with a conditional remainingAmount check.
      const updatedRentDoc = await this.rentRecordModel
        .findOneAndUpdate(
          {
            _id: rent._id,
            remainingAmount: { $gte: amountPaise },
          },
          {
            $inc: { amountPaid: amountPaise, remainingAmount: -amountPaise },
          },
          { new: true, ...(session ? { session } : {}) },
        )
        .exec();

      if (!updatedRentDoc) {
        throw new ConflictException(
          'Payment amount exceeds remaining balance or another payment was processed concurrently',
        );
      }

      const nextStatus = this.calculateStatus(
        updatedRentDoc.amountPaid,
        updatedRentDoc.remainingAmount,
        updatedRentDoc.dueDate,
      );
      await this.rentRecordModel.updateOne(
        { _id: updatedRentDoc._id },
        { $set: { paymentStatus: nextStatus } },
        session ? { session } : {},
      );

      // Atomic counter increments run outside the transaction session to avoid
      // parallel-operation transaction aborts on MongoDB replica sets / Atlas.
      const transactionId = await this.generateTransactionId();
      const receiptNumber = await this.generateReceiptNumber();

      const payment = new this.paymentModel({
        pgId: updatedRentDoc.pgId,
        studentId: updatedRentDoc.studentId,
        rentRecordId: updatedRentDoc._id,
        transactionId,
        receiptNumber,
        amount: amountPaise,
        paymentMethod: dto.paymentMethod,
        paymentDate,
        referenceNumber: refInput,
        notes: dto.notes?.trim() || undefined,
        recordedBy: new Types.ObjectId(ownerId),
        paymentStatus: PaymentTransactionStatus.SUCCESS,
        idempotencyKey: key,
      });

      try {
        if (session) await payment.save({ session });
        else await payment.save();
      } catch (saveErr: any) {
        // Compensate standalone balance update if payment insert fails (e.g. duplicate reference race).
        if (!session) {
          await this.rentRecordModel.updateOne(
            { _id: rent._id },
            {
              $inc: { amountPaid: -amountPaise, remainingAmount: amountPaise },
              $set: { paymentStatus: rent.paymentStatus },
            },
          );
        }
        if (saveErr?.code === 11000) {
          throw new ConflictException(
            'Duplicate transaction reference or idempotency key detected',
          );
        }
        throw saveErr;
      }

      await this.syncStudentRentSummary(
        ownerId,
        updatedRentDoc.pgId,
        updatedRentDoc.studentId,
        session,
      );

      return payment;
    };

    let payment: PaymentDocument;
    const connection = this.rentRecordModel.db;
    const session = await connection.startSession();
    try {
      let result: PaymentDocument | null = null;
      await session.withTransaction(async () => {
        result = await performUpdate(session);
      });
      if (!result) throw new ConflictException('Payment transaction could not be completed');
      payment = result;
    } catch (error: any) {
      const unsupported =
        error?.code === 20 ||
        error?.code === 251 ||
        /Transaction numbers are only allowed|replica set/i.test(
          error?.message || '',
        );
      if (!unsupported) throw error;
      payment = await performUpdate();
    } finally {
      await session.endSession();
    }

    const updatedRent = await this.rentRecordModel.findById(payment.rentRecordId).exec();
    if (!updatedRent) throw new NotFoundException('Updated rent record not found');
    return this.success('Payment recorded successfully', {
      transactionId: payment.transactionId,
      receiptNumber: payment.receiptNumber,
      amount: this.fromPaise(payment.amount),
      amountPaid: this.fromPaise(updatedRent.amountPaid),
      remainingAmount: this.fromPaise(updatedRent.remainingAmount),
      paymentStatus: updatedRent.paymentStatus,
      payment: this.formatPayment(payment),
    });
  }

  async findTransactions(ownerId: string, query: PaymentQueryDto) {
    const pgIds = await this.validateOwnedPgFilter(ownerId, query.pgId);
    const filter: any = { pgId: { $in: pgIds } };
    if (query.studentId) {
      const { student } = await this.findOwnedStudent(ownerId, query.studentId, pgIds);
      filter.studentId = student._id;
    }
    if (query.paymentMethod) filter.paymentMethod = query.paymentMethod;
    if (query.paymentStatus) filter.paymentStatus = query.paymentStatus;
    if (query.from || query.to) {
      filter.paymentDate = {};
      if (query.from) filter.paymentDate.$gte = new Date(query.from);
      if (query.to) filter.paymentDate.$lte = this.endOfDayDate(query.to);
    }
    if (query.search?.trim()) {
      const regex = new RegExp(this.escapeRegex(query.search.trim()), 'i');
      const students = await this.studentModel
        .find({
          ownerId: new Types.ObjectId(ownerId),
          $or: [{ name: regex }, { studentId: regex }, { 'accommodation.roomNumber': regex }],
        })
        .select('_id')
        .lean()
        .exec();
      filter.$or = [
        { transactionId: regex },
        { referenceNumber: regex },
        { studentId: { $in: students.map((student: any) => student._id) } },
      ];
    }

    const page = query.page || 1;
    const limit = query.limit || 20;
    const sortField =
      query.sortBy && ['paymentDate', 'amount', 'createdAt'].includes(query.sortBy)
        ? query.sortBy
        : 'paymentDate';
    const sort: Record<string, 1 | -1> = {
      [sortField]: query.sortOrder === 'asc' ? 1 : -1,
    };
    const [items, total] = await Promise.all([
      this.paymentModel
        .find(filter)
        .populate('studentId', 'name studentId accommodation.roomNumber')
        .populate('pgId', 'name')
        .sort(sort)
        .skip((page - 1) * limit)
        .limit(limit)
        .exec(),
      this.paymentModel.countDocuments(filter).exec(),
    ]);
    return this.success('Payment transactions fetched successfully', {
      items: items.map((item) => this.formatPayment(item)),
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  }

  async findTransaction(ownerId: string, id: string) {
    const pgIds = await this.getOwnedPgIds(ownerId);
    let payment: PaymentDocument | null = null;
    if (Types.ObjectId.isValid(id)) {
      payment = await this.paymentModel
        .findOne({
          _id: new Types.ObjectId(id),
          pgId: { $in: pgIds },
        })
        .populate('studentId', 'name studentId phone accommodation')
        .populate('pgId', 'name')
        .populate('rentRecordId')
        .exec();
    }
    if (!payment) {
      payment = await this.paymentModel
        .findOne({ transactionId: id, pgId: { $in: pgIds } })
        .populate('studentId', 'name studentId phone accommodation')
        .populate('pgId', 'name')
        .populate('rentRecordId')
        .exec();
    }
    if (!payment) throw new NotFoundException('Transaction not found or access denied');
    return this.success('Transaction fetched successfully', this.formatPayment(payment));
  }

  async findStudentSummary(ownerId: string, studentId: string) {
    const pgIds = await this.getOwnedPgIds(ownerId);
    const { student, pgId } = await this.findOwnedStudent(ownerId, studentId, pgIds);
    await this.refreshOverdue(pgIds);
    const [rentRecords, history] = await Promise.all([
      this.rentRecordModel
        .find({ pgId, studentId: student._id })
        .sort({ billingYear: -1, billingMonth: -1 })
        .exec(),
      this.paymentModel
        .find({ pgId, studentId: student._id })
        .sort({ paymentDate: -1 })
        .exec(),
    ]);
    const totalOutstanding = rentRecords.reduce(
      (sum, record) => sum + record.remainingAmount,
      0,
    );
    const totalPaid = rentRecords.reduce((sum, record) => sum + record.amountPaid, 0);
    const latest = rentRecords[0];
    const room = await this.resolveRoom(student, pgId);

    return this.success('Student payment summary fetched successfully', {
      student: {
        id: student._id.toString(),
        studentId: student.studentId,
        name: student.name,
        phone: student.phone,
      },
      room: {
        id: room?._id?.toString() || student.accommodation?.roomId || null,
        roomNumber:
          room?.roomNumber || student.accommodation?.roomNumber || null,
      },
      monthlyRent: this.fromPaise(
        (latest?.monthlyRent ||
          this.toPaise(student.accommodation?.monthlyRent || room?.rentPerBed || room?.monthlyRent || 0)),
      ),
      totalOutstandingAmount: this.fromPaise(totalOutstanding),
      totalAmountPaid: this.fromPaise(totalPaid),
      currentPaymentStatus: latest?.paymentStatus || 'PENDING',
      paymentHistory: history.map((item) => this.formatPayment(item)),
      rentRecords: rentRecords.map((record) => this.formatRent(record)),
    });
  }

  async getOverview(ownerId: string, month?: number, year?: number) {
    const pgIds = await this.validateOwnedPgFilter(ownerId);
    await this.refreshOverdue(pgIds);
    const now = new Date();
    const billingMonth = month || now.getMonth() + 1;
    const billingYear = year || now.getFullYear();
    const records = await this.rentRecordModel
      .find({
        pgId: { $in: pgIds },
        billingMonth,
        billingYear,
      })
      .exec();
    const activeStudents = await this.studentModel.countDocuments({
      ownerId: new Types.ObjectId(ownerId),
      accountStatus: AccountStatus.ACTIVE,
      'accommodation.pgId': { $in: pgIds.map((id) => id.toString()) },
    });

    const expected = records.reduce((sum, record) => sum + record.totalAmount, 0);
    const collected = records.reduce((sum, record) => sum + record.amountPaid, 0);
    const pending = records.reduce((sum, record) => sum + record.remainingAmount, 0);
    const statusCount = {
      paid: records.filter((record) => record.paymentStatus === RentPaymentStatus.PAID).length,
      pending: records.filter((record) => record.paymentStatus === RentPaymentStatus.PENDING).length,
      overdue: records.filter((record) => record.paymentStatus === RentPaymentStatus.OVERDUE).length,
      partial: records.filter((record) => record.paymentStatus === RentPaymentStatus.PARTIALLY_PAID).length,
    };

    return this.success('Payment overview fetched successfully', {
      totalStudents: activeStudents,
      totalExpectedRent: this.fromPaise(expected),
      totalRentCollected: this.fromPaise(collected),
      totalPendingAmount: this.fromPaise(pending),
      paidStudents: statusCount.paid,
      pendingStudents: statusCount.pending,
      overdueStudents: statusCount.overdue,
      partiallyPaidStudents: statusCount.partial,
      collectionPercentage: expected > 0 ? Number(((collected / expected) * 100).toFixed(2)) : 0,
      billingMonth,
      billingYear,
    });
  }

  async getMonthlyReports(ownerId: string, year?: number) {
    const pgIds = await this.validateOwnedPgFilter(ownerId);
    await this.refreshOverdue(pgIds);
    const reportYear = year || new Date().getFullYear();
    const records = await this.rentRecordModel
      .find({ pgId: { $in: pgIds }, billingYear: reportYear })
      .exec();
    const monthly: any[] = [];

    for (let month = 1; month <= 12; month++) {
      const items = records.filter((record) => record.billingMonth === month);
      const expected = items.reduce((sum, record) => sum + record.totalAmount, 0);
      const collected = items.reduce((sum, record) => sum + record.amountPaid, 0);
      const pending = items.reduce((sum, record) => sum + record.remainingAmount, 0);
      monthly.push({
        month,
        expectedRent: this.fromPaise(expected),
        collectedRent: this.fromPaise(collected),
        pendingRent: this.fromPaise(pending),
        paidStudents: items.filter((record) => record.paymentStatus === RentPaymentStatus.PAID).length,
        pendingStudents: items.filter((record) => record.paymentStatus === RentPaymentStatus.PENDING).length,
        overdueStudents: items.filter((record) => record.paymentStatus === RentPaymentStatus.OVERDUE).length,
        partiallyPaidStudents: items.filter((record) => record.paymentStatus === RentPaymentStatus.PARTIALLY_PAID).length,
        collectionPercentage: expected > 0 ? Number(((collected / expected) * 100).toFixed(2)) : 0,
      });
    }
    const expectedRent = records.reduce((sum, record) => sum + record.totalAmount, 0);
    const collectedRent = records.reduce((sum, record) => sum + record.amountPaid, 0);
    return this.success('Monthly report fetched successfully', {
      year: reportYear,
      expectedRent: this.fromPaise(expectedRent),
      collectedRent: this.fromPaise(collectedRent),
      pendingRent: this.fromPaise(expectedRent - collectedRent),
      collectionPercentage: expectedRent > 0 ? Number(((collectedRent / expectedRent) * 100).toFixed(2)) : 0,
      monthly,
    });
  }

  async getYearlyReports(ownerId: string, fromYear?: number, toYear?: number) {
    const pgIds = await this.validateOwnedPgFilter(ownerId);
    await this.refreshOverdue(pgIds);
    const currentYear = new Date().getFullYear();
    const start = fromYear || currentYear - 4;
    const end = toYear || currentYear;
    if (start > end) throw new BadRequestException('fromYear cannot exceed toYear');

    const records = await this.rentRecordModel
      .find({ pgId: { $in: pgIds }, billingYear: { $gte: start, $lte: end } })
      .exec();
    const yearly: any[] = [];
    for (let year = start; year <= end; year++) {
      const items = records.filter((record) => record.billingYear === year);
      const expected = items.reduce((sum, record) => sum + record.totalAmount, 0);
      const collected = items.reduce((sum, record) => sum + record.amountPaid, 0);
      yearly.push({
        year,
        expectedRent: this.fromPaise(expected),
        collectedRent: this.fromPaise(collected),
        pendingRent: this.fromPaise(expected - collected),
        collectionPercentage: expected > 0 ? Number(((collected / expected) * 100).toFixed(2)) : 0,
      });
    }
    return this.success('Yearly report fetched successfully', { fromYear: start, toYear: end, yearly });
  }

  async getReminders(ownerId: string, status: 'PENDING' | 'OVERDUE') {
    const pgIds = await this.validateOwnedPgFilter(ownerId);
    await this.refreshOverdue(pgIds);
    const records = await this.rentRecordModel
      .find({
        pgId: { $in: pgIds },
        paymentStatus: status as RentPaymentStatus,
        remainingAmount: { $gt: 0 },
      })
      .populate('studentId', 'name studentId phone accommodation.roomNumber')
      .populate('pgId', 'name')
      .sort({ dueDate: 1 })
      .exec();
    return this.success(
      status === 'OVERDUE' ? 'Overdue reminders fetched successfully' : 'Pending reminders fetched successfully',
      {
        items: records.map((record) => {
          const formatted = this.formatRent(record);
          return {
            ...formatted,
            student: (record as any).studentId,
            reminderType: status,
          };
        }),
      },
    );
  }
}
