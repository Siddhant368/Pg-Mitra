import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { ClientSession, Model, Types } from 'mongoose';
import { Pg, PgDocument } from '../../pgs/schemas/pg.schema.js';
import {
  Student,
  StudentDocumentType,
} from '../../students/schemas/student.schema.js';
import { Room, RoomDocument } from '../../rooms/schemas/room.schema.js';
import {
  RentPaymentStatus,
  RentRecord,
  RentRecordDocument,
} from '../schemas/rent-record.schema.js';
import { Payment, PaymentDocument } from '../schemas/payment.schema.js';
import { Counter, CounterDocument } from '../schemas/counter.schema.js';
import { Role } from '../../users/user.schema.js';

export interface AuthUserContext {
  userId: string;
  role: Role;
}

@Injectable()
export class PaymentsCoreService {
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

  toPaise(amount: number): number {
    const value = Number(amount);
    if (!Number.isFinite(value) || value < 0) {
      throw new BadRequestException('Amount must be a valid non-negative number');
    }
    return Math.round((value + Number.EPSILON) * 100);
  }

  fromPaise(amount: number): number {
    return Number(((amount || 0) / 100).toFixed(2));
  }

  escapeRegex(value: string): string {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  sanitizeCsvCell(value: unknown): string {
    const str = String(value ?? '');
    const neutralized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
    return `"${neutralized.replace(/"/g, '""')}"`;
  }

  startOfToday(): Date {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }

  endOfDayDate(dateStr: string): Date {
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr.trim())) {
      return new Date(`${dateStr.trim()}T23:59:59.999Z`);
    }
    return new Date(dateStr);
  }

  parseDateOrThrow(dateStr: string, label = 'date'): Date {
    const normalized = /^\d{4}-\d{2}-\d{2}$/.test(dateStr.trim())
      ? `${dateStr.trim()}T12:00:00.000Z`
      : dateStr;
    const d = new Date(normalized);
    if (Number.isNaN(d.getTime())) {
      throw new BadRequestException(`Invalid ${label}`);
    }
    return d;
  }

  calculateStatus(
    amountPaidPaise: number,
    remainingPaise: number,
    dueDate: Date,
  ): RentPaymentStatus {
    if (remainingPaise <= 0) return RentPaymentStatus.PAID;
    if (amountPaidPaise > 0) return RentPaymentStatus.PARTIALLY_PAID;
    if (dueDate < this.startOfToday()) return RentPaymentStatus.OVERDUE;
    return RentPaymentStatus.PENDING;
  }

  normalizeStatusQuery(status?: string): RentPaymentStatus | undefined {
    if (!status) return undefined;
    if (status === 'UNPAID') return RentPaymentStatus.PENDING;
    if (Object.values(RentPaymentStatus).includes(status as RentPaymentStatus)) {
      return status as RentPaymentStatus;
    }
    return undefined;
  }

  success(message: string, data: any) {
    return { success: true, message, data };
  }

  /**
   * Resolves authorized PG IDs strictly from authenticated user context.
   * OWNER can ONLY access their own PGs (even if another pgId is supplied).
   * SUPER_ADMIN can access system-wide PGs or filter by a valid pgId.
   */
  async resolveAuthorizedPgIds(
    user: AuthUserContext,
    suppliedPgId?: string,
  ): Promise<Types.ObjectId[]> {
    if (!user?.userId || !Types.ObjectId.isValid(user.userId)) {
      throw new BadRequestException('Invalid authenticated user context');
    }

    if (user.role === Role.SUPER_ADMIN) {
      if (suppliedPgId) {
        if (!Types.ObjectId.isValid(suppliedPgId)) {
          throw new BadRequestException('Invalid PG id');
        }
        const pg = await this.pgModel
          .findById(suppliedPgId)
          .select('_id')
          .lean()
          .exec();
        if (!pg) throw new NotFoundException('PG not found');
        return [pg._id as Types.ObjectId];
      }
      const allPgs = await this.pgModel.find({}).select('_id').lean().exec();
      return allPgs.map((p: any) => p._id as Types.ObjectId);
    }

    const ownedPgs = await this.pgModel
      .find({ ownerId: new Types.ObjectId(user.userId) })
      .select('_id')
      .lean()
      .exec();
    const ownedPgIds = ownedPgs.map((p: any) => p._id as Types.ObjectId);

    if (ownedPgIds.length === 0) {
      throw new NotFoundException('No PG found for this PG Admin');
    }

    if (suppliedPgId) {
      if (!Types.ObjectId.isValid(suppliedPgId)) {
        throw new BadRequestException('Invalid PG id');
      }
      const candidate = new Types.ObjectId(suppliedPgId);
      if (!ownedPgIds.some((id) => id.equals(candidate))) {
        throw new ForbiddenException('You do not have access to this PG');
      }
      return [candidate];
    }

    return ownedPgIds;
  }

  async resolveAuthorizedPrimaryPgId(
    user: AuthUserContext,
    suppliedPgId?: string,
  ): Promise<Types.ObjectId> {
    const pgIds = await this.resolveAuthorizedPgIds(user, suppliedPgId);
    if (pgIds.length === 0) {
      throw new NotFoundException('No PG found');
    }
    return pgIds[0];
  }

  async findAuthorizedStudent(
    user: AuthUserContext,
    residentId: string,
    pgIds?: Types.ObjectId[],
  ): Promise<{ student: StudentDocumentType; pgId: Types.ObjectId }> {
    const allowedPgIds = pgIds || (await this.resolveAuthorizedPgIds(user));
    if (allowedPgIds.length === 0) {
      throw new NotFoundException('No accessible PG found');
    }

    const query: any = {};
    if (user.role !== Role.SUPER_ADMIN) {
      query.ownerId = new Types.ObjectId(user.userId);
    }
    if (Types.ObjectId.isValid(residentId)) {
      query.$or = [
        { _id: new Types.ObjectId(residentId) },
        { studentId: residentId },
      ];
    } else {
      query.studentId = residentId;
    }

    const student = await this.studentModel.findOne(query).exec();
    if (!student) {
      throw new NotFoundException('Resident not found or access denied');
    }

    let pgId: Types.ObjectId | null = null;
    const accPgId = student.accommodation?.pgId;
    if (accPgId && Types.ObjectId.isValid(accPgId)) {
      const candidate = new Types.ObjectId(accPgId);
      if (allowedPgIds.some((id) => id.equals(candidate))) {
        pgId = candidate;
      }
    }

    if (!pgId && student.accommodation?.roomNumber) {
      const room = await this.roomModel
        .findOne({
          pgId: { $in: allowedPgIds },
          roomNumber: student.accommodation.roomNumber,
        })
        .select('_id pgId')
        .exec();
      if (room) pgId = room.pgId;
    }

    if (!pgId && student.accommodation?.pgName) {
      const namedPg = await this.pgModel
        .findOne({
          _id: { $in: allowedPgIds },
          name: new RegExp(
            `^${this.escapeRegex(student.accommodation.pgName.trim())}$`,
            'i',
          ),
        })
        .select('_id')
        .lean()
        .exec();
      if (namedPg) pgId = namedPg._id as Types.ObjectId;
    }

    // Legacy resident records may store placeholder pgId values (e.g. "pg-01").
    // Because student.ownerId is already verified against user.userId above,
    // safely associate the bill with the owner's primary owned PG.
    if (
      !pgId &&
      user.role !== Role.SUPER_ADMIN &&
      student.ownerId?.toString() === user.userId &&
      allowedPgIds.length > 0
    ) {
      pgId = allowedPgIds[0];
    }

    if (!pgId) {
      throw new ForbiddenException(
        'Resident does not belong to an authorized PG',
      );
    }

    return { student, pgId };
  }

  async resolveRoom(
    student: StudentDocumentType,
    pgId: Types.ObjectId,
  ): Promise<RoomDocument | null> {
    const acc = student.accommodation || ({} as any);
    if (acc.roomId && Types.ObjectId.isValid(acc.roomId)) {
      const room = await this.roomModel
        .findOne({ _id: new Types.ObjectId(acc.roomId), pgId })
        .exec();
      if (room) return room;
    }
    if (!acc.roomNumber) return null;
    return this.roomModel
      .findOne({ pgId, roomNumber: acc.roomNumber })
      .exec();
  }

  async refreshOverdue(pgIds: Types.ObjectId[]): Promise<void> {
    if (!pgIds.length) return;
    await this.rentRecordModel.updateMany(
      {
        pgId: { $in: pgIds },
        paymentStatus: RentPaymentStatus.PENDING,
        amountPaid: 0,
        remainingAmount: { $gt: 0 },
        dueDate: { $lt: this.startOfToday() },
      },
      { $set: { paymentStatus: RentPaymentStatus.OVERDUE } },
    );
  }

  async nextSequence(
    key: string,
    session?: ClientSession,
  ): Promise<number | null> {
    if (!this.counterModel) return null;
    const doc = await this.counterModel
      .findOneAndUpdate(
        { key },
        { $inc: { seq: 1 } },
        { new: true, upsert: true, session: session || undefined },
      )
      .exec();
    return (doc as any)?.seq ?? null;
  }

  async generateBillNumber(
    prefix: string,
    billingMonth: number,
    billingYear: number,
    session?: ClientSession,
  ): Promise<string> {
    const cleanPrefix = (prefix || 'PGM-BILL').trim().toUpperCase();
    const period = `${billingYear}${String(billingMonth).padStart(2, '0')}`;
    const seq = await this.nextSequence(
      `bill-${cleanPrefix}-${period}`,
      session,
    );
    if (seq !== null) {
      return `${cleanPrefix}-${period}-${String(seq).padStart(5, '0')}`;
    }
    return `${cleanPrefix}-${period}-${Date.now().toString().slice(-6)}`;
  }

  async generateTransactionId(session?: ClientSession): Promise<string> {
    const year = new Date().getFullYear();
    const seq = await this.nextSequence(`txn-${year}`, session);
    if (seq !== null) {
      return `PGM-${year}-${String(seq).padStart(5, '0')}`;
    }
    return `PGM-${year}-${Date.now().toString().slice(-6)}`;
  }

  async generateReceiptNumber(session?: ClientSession): Promise<string> {
    const year = new Date().getFullYear();
    const seq = await this.nextSequence(`rcp-${year}`, session);
    if (seq !== null) {
      return `RCP-${year}-${String(seq).padStart(5, '0')}`;
    }
    return `RCP-${year}-${Date.now().toString().slice(-6)}`;
  }

  async syncStudentRentSummary(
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
    const unpaid = allRecords.filter((r) => (r.remainingAmount || 0) > 0);
    const hasOverdue = unpaid.some(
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

    const nextDue =
      unpaid[0]?.dueDate || allRecords[allRecords.length - 1]?.dueDate;

    await this.studentModel.updateOne(
      { _id: studentId },
      {
        $set: {
          rentStatus: derivedStatus,
          rentDueAmount: this.fromPaise(totalRemainingPaise),
          ...(nextDue
            ? { nextRentDueDate: nextDue.toISOString().slice(0, 10) }
            : {}),
        },
      },
      session ? { session } : {},
    );
  }

  formatBill(record: any): any {
    const obj = record?.toJSON ? record.toJSON() : { ...record };
    const resident =
      obj.studentId && typeof obj.studentId === 'object'
        ? {
            id:
              obj.studentId.id ||
              obj.studentId._id?.toString() ||
              obj.studentId.toString(),
            studentId: obj.studentId.studentId,
            name: obj.studentId.name,
            phone: obj.studentId.phone,
            email: obj.studentId.email,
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
            floor: obj.roomId.floor,
          }
        : null;
    const pg =
      obj.pgId && typeof obj.pgId === 'object'
        ? {
            id: obj.pgId.id || obj.pgId._id?.toString(),
            name: obj.pgId.name,
            city: obj.pgId.city,
          }
        : null;

    const status =
      obj.paymentStatus === RentPaymentStatus.PENDING
        ? 'UNPAID'
        : obj.paymentStatus;

    return {
      ...obj,
      id: obj.id || obj._id?.toString(),
      pgId: obj.pgId?.id || obj.pgId?._id?.toString() || obj.pgId?.toString(),
      residentId:
        obj.studentId?.id ||
        obj.studentId?._id?.toString() ||
        obj.studentId?.toString(),
      studentId:
        obj.studentId?.id ||
        obj.studentId?._id?.toString() ||
        obj.studentId?.toString(),
      roomId:
        obj.roomId?.id ||
        obj.roomId?._id?.toString() ||
        obj.roomId?.toString() ||
        null,
      rentAmount: this.fromPaise(obj.monthlyRent || 0),
      monthlyRent: this.fromPaise(obj.monthlyRent || 0),
      electricityCharges: this.fromPaise(obj.electricityCharges || 0),
      maintenanceCharges: this.fromPaise(obj.maintenanceCharges || 0),
      extraCharges: this.fromPaise(obj.additionalCharges || 0),
      additionalCharges: this.fromPaise(obj.additionalCharges || 0),
      discount: this.fromPaise(obj.discount || 0),
      totalAmount: this.fromPaise(obj.totalAmount || 0),
      paidAmount: this.fromPaise(obj.amountPaid || 0),
      amountPaid: this.fromPaise(obj.amountPaid || 0),
      remainingAmount: this.fromPaise(obj.remainingAmount || 0),
      dueDate: obj.dueDate?.toISOString?.() || obj.dueDate,
      status,
      resident,
      student: resident,
      room,
      pg,
    };
  }

  formatPayment(record: any): any {
    const obj = record?.toJSON ? record.toJSON() : { ...record };
    const resident =
      obj.studentId && typeof obj.studentId === 'object'
        ? {
            id: obj.studentId.id || obj.studentId._id?.toString(),
            studentId: obj.studentId.studentId,
            name: obj.studentId.name,
            phone: obj.studentId.phone,
            email: obj.studentId.email,
            accommodation: obj.studentId.accommodation,
          }
        : null;
    const pg =
      obj.pgId && typeof obj.pgId === 'object'
        ? {
            id: obj.pgId.id || obj.pgId._id?.toString(),
            name: obj.pgId.name,
            address: obj.pgId.address,
            city: obj.pgId.city,
            contactPhone: obj.pgId.contactPhone,
          }
        : null;
    const bill =
      obj.rentRecordId && typeof obj.rentRecordId === 'object'
        ? {
            id: obj.rentRecordId.id || obj.rentRecordId._id?.toString(),
            billNumber: obj.rentRecordId.billNumber,
            billingMonth: obj.rentRecordId.billingMonth,
            billingYear: obj.rentRecordId.billingYear,
            totalAmount: this.fromPaise(obj.rentRecordId.totalAmount || 0),
            paidAmount: this.fromPaise(obj.rentRecordId.amountPaid || 0),
            remainingAmount: this.fromPaise(
              obj.rentRecordId.remainingAmount || 0,
            ),
            paymentStatus: obj.rentRecordId.paymentStatus,
          }
        : null;

    return {
      ...obj,
      id: obj.id || obj._id?.toString(),
      pgId: obj.pgId?.id || obj.pgId?._id?.toString() || obj.pgId?.toString(),
      residentId:
        obj.studentId?.id ||
        obj.studentId?._id?.toString() ||
        obj.studentId?.toString(),
      studentId:
        obj.studentId?.id ||
        obj.studentId?._id?.toString() ||
        obj.studentId?.toString(),
      billId:
        obj.rentRecordId?.id ||
        obj.rentRecordId?._id?.toString() ||
        obj.rentRecordId?.toString(),
      rentRecordId:
        obj.rentRecordId?.id ||
        obj.rentRecordId?._id?.toString() ||
        obj.rentRecordId?.toString(),
      transactionReference: obj.referenceNumber || null,
      receivedBy: obj.recordedBy?.toString(),
      recordedBy: obj.recordedBy?.toString(),
      amount: this.fromPaise(obj.amount || 0),
      status: obj.paymentStatus,
      resident,
      student: resident,
      pg,
      bill,
    };
  }
}
