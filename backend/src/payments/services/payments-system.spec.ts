import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Types } from 'mongoose';
import { Role } from '../../users/user.schema.js';
import { AccountStatus } from '../../students/schemas/student.schema.js';
import { RentPaymentStatus } from '../schemas/rent-record.schema.js';
import { PaymentMethod } from '../schemas/payment.schema.js';
import { PaymentsCoreService } from './payments-core.service.js';
import { RentBillService } from './rent-bill.service.js';
import { PaymentReportService } from './payment-report.service.js';
import { PaymentSettingsService } from './payment-settings.service.js';
import { PaymentsService } from '../payments.service.js';

describe('PG Mitra Payment Management System', () => {
  const ownerA = { userId: new Types.ObjectId().toString(), role: Role.OWNER };
  const pgA = new Types.ObjectId();
  const pgB = new Types.ObjectId();
  const stuA = new Types.ObjectId();
  const stuB = new Types.ObjectId();
  const roomA = new Types.ObjectId();

  let pgModel: any;
  let studentModel: any;
  let roomModel: any;
  let rentRecordModel: any;
  let paymentModel: any;
  let counterModel: any;
  let settingsModel: any;

  let core: PaymentsCoreService;
  let billService: RentBillService;
  let reportService: PaymentReportService;
  let settingsService: PaymentSettingsService;
  let paymentsService: PaymentsService;

  const makeStudent = (overrides: Record<string, any> = {}) => ({
    _id: stuA,
    ownerId: new Types.ObjectId(ownerA.userId),
    studentId: 'PGM-2026-001',
    name: 'Aarav Sharma',
    phone: '9876543210',
    email: 'aarav@example.com',
    accountStatus: AccountStatus.ACTIVE,
    accommodation: {
      pgId: pgA.toString(),
      pgName: 'Green Valley PG',
      roomId: roomA.toString(),
      roomNumber: '101',
      monthlyRent: 8000,
    },
    ...overrides,
  });

  beforeEach(() => {
    pgModel = {
      find: vi.fn().mockReturnValue({
        select: vi.fn().mockReturnValue({
          lean: vi.fn().mockReturnValue({
            exec: vi.fn().mockResolvedValue([{ _id: pgA }]),
          }),
        }),
      }),
      findById: vi.fn().mockReturnValue({
        select: vi.fn().mockReturnValue({
          lean: vi.fn().mockReturnValue({
            exec: vi.fn().mockResolvedValue({ _id: pgA, name: 'Green Valley PG' }),
          }),
        }),
      }),
    };

    studentModel = {
      find: vi.fn().mockReturnValue({ exec: vi.fn().mockResolvedValue([]) }),
      findOne: vi.fn().mockReturnValue({ exec: vi.fn().mockResolvedValue(makeStudent()) }),
      updateOne: vi.fn().mockResolvedValue({ modifiedCount: 1 }),
    };

    roomModel = {
      findOne: vi.fn().mockReturnValue({
        exec: vi.fn().mockResolvedValue({
          _id: roomA,
          pgId: pgA,
          roomNumber: '101',
          floor: 1,
          rentPerBed: 8000,
          monthlyRent: 8000,
        }),
      }),
    };

    rentRecordModel = {
      find: vi.fn().mockReturnValue({
        sort: vi.fn().mockReturnValue({
          session: vi.fn().mockReturnValue({
            exec: vi.fn().mockResolvedValue([]),
          }),
        }),
      }),
      findOne: vi.fn().mockReturnValue({
        exec: vi.fn().mockResolvedValue(null),
        select: vi.fn().mockReturnValue({
          lean: vi.fn().mockReturnValue({ exec: vi.fn().mockResolvedValue(null) }),
        }),
      }),
      findById: vi.fn(),
      findOneAndUpdate: vi.fn(),
      create: vi.fn(),
      updateMany: vi.fn().mockResolvedValue({ modifiedCount: 0 }),
      updateOne: vi.fn().mockResolvedValue({ modifiedCount: 1 }),
      countDocuments: vi.fn().mockResolvedValue(0),
      aggregate: vi.fn().mockReturnValue({ exec: vi.fn().mockResolvedValue([]) }),
      db: {
        startSession: vi.fn().mockResolvedValue({
          withTransaction: vi.fn().mockRejectedValue(Object.assign(new Error('Transaction numbers are only allowed on a replica set'), { code: 20 })),
          endSession: vi.fn().mockResolvedValue(undefined),
        }),
      },
    };

    paymentModel = {
      find: vi.fn().mockReturnValue({
        populate: vi.fn().mockReturnThis(),
        sort: vi.fn().mockReturnThis(),
        skip: vi.fn().mockReturnThis(),
        limit: vi.fn().mockReturnThis(),
        exec: vi.fn().mockResolvedValue([]),
      }),
      findOne: vi.fn().mockReturnValue({
        exec: vi.fn().mockResolvedValue(null),
        select: vi.fn().mockReturnValue({
          lean: vi.fn().mockReturnValue({ exec: vi.fn().mockResolvedValue(null) }),
        }),
      }),
      countDocuments: vi.fn().mockReturnValue({ exec: vi.fn().mockResolvedValue(0) }),
      aggregate: vi.fn().mockReturnValue({ exec: vi.fn().mockResolvedValue([]) }),
    };

    let counterSeq = 0;
    counterModel = {
      findOneAndUpdate: vi.fn().mockImplementation(() => ({
        exec: vi.fn().mockImplementation(async () => ({ seq: ++counterSeq })),
      })),
    };

    settingsModel = {
      findOne: vi.fn().mockReturnValue({
        select: vi.fn().mockReturnValue({
          lean: vi.fn().mockReturnValue({
            exec: vi.fn().mockResolvedValue({
              invoicePrefix: 'PGM-BILL',
              defaultDueDay: 5,
            }),
          }),
        }),
        exec: vi.fn().mockResolvedValue(null),
      }),
      findOneAndUpdate: vi.fn(),
      create: vi.fn(),
    };

    core = new PaymentsCoreService(
      pgModel,
      studentModel,
      roomModel,
      rentRecordModel,
      paymentModel,
      counterModel,
    );
    billService = new RentBillService(
      core,
      studentModel,
      rentRecordModel,
      paymentModel,
      settingsModel,
    );
    reportService = new PaymentReportService(
      core,
      rentRecordModel,
      paymentModel,
      studentModel,
    );
    settingsService = new PaymentSettingsService(core, settingsModel);
    paymentsService = new PaymentsService(
      pgModel,
      studentModel,
      roomModel,
      rentRecordModel,
      paymentModel,
      counterModel,
    );
  });

  it('1. generates individual bill with itemized charges and unique billNumber', async () => {
    const billId = new Types.ObjectId();
    rentRecordModel.create.mockImplementation(async (doc: any) => ({ _id: billId, ...doc }));
    rentRecordModel.findById.mockReturnValue({
      populate: vi.fn().mockReturnValue({
        populate: vi.fn().mockReturnValue({
          populate: vi.fn().mockReturnValue({
            exec: vi.fn().mockResolvedValue({
              _id: billId,
              pgId: { _id: pgA, name: 'Green Valley PG' },
              studentId: { _id: stuA, name: 'Aarav Sharma', studentId: 'PGM-2026-001' },
              roomId: { _id: roomA, roomNumber: '101' },
              billNumber: 'PGM-BILL-202612-00001',
              billingMonth: 12,
              billingYear: 2026,
              monthlyRent: 800000,
              electricityCharges: 60000,
              maintenanceCharges: 30000,
              additionalCharges: 20000,
              discount: 10000,
              totalAmount: 900000,
              amountPaid: 0,
              remainingAmount: 900000,
              dueDate: new Date('2026-12-30T12:00:00.000Z'),
              paymentStatus: RentPaymentStatus.PENDING,
            }),
          }),
        }),
      }),
    });

    const res = await billService.generateBill(ownerA, {
      residentId: stuA.toString(),
      billingMonth: 12,
      billingYear: 2026,
      dueDate: '2026-12-30',
      electricityCharges: 600,
      maintenanceCharges: 300,
      extraCharges: 200,
      discount: 100,
    });

    expect(rentRecordModel.create).toHaveBeenCalledWith(
      expect.objectContaining({
        billNumber: 'PGM-BILL-202612-00001',
        totalAmount: 900000,
        remainingAmount: 900000,
      }),
    );
    expect(res.data.totalAmount).toBe(9000);
    expect(res.data.status).toBe('UNPAID');
  });

  it('2. generates bulk bills returning generated, skipped, and failed counts', async () => {
    const stuNoRent = makeStudent({
      _id: new Types.ObjectId(),
      studentId: 'PGM-2026-003',
      accommodation: { pgId: pgA.toString(), roomNumber: '102', monthlyRent: 0 },
    });
    const stuExisting = makeStudent({
      _id: stuB,
      studentId: 'PGM-2026-002',
    });
    studentModel.find.mockReturnValue({
      exec: vi.fn().mockResolvedValue([makeStudent(), stuExisting, stuNoRent]),
    });
    roomModel.findOne.mockReturnValue({
      exec: vi.fn().mockResolvedValue({ _id: roomA, pgId: pgA, roomNumber: '101', rentPerBed: 0, monthlyRent: 0 }),
    });
    rentRecordModel.findOne
      .mockReturnValueOnce({ select: vi.fn().mockReturnValue({ lean: vi.fn().mockReturnValue({ exec: vi.fn().mockResolvedValue(null) }) }) })
      .mockReturnValueOnce({ select: vi.fn().mockReturnValue({ lean: vi.fn().mockReturnValue({ exec: vi.fn().mockResolvedValue({ _id: new Types.ObjectId() }) }) }) })
      .mockReturnValueOnce({ select: vi.fn().mockReturnValue({ lean: vi.fn().mockReturnValue({ exec: vi.fn().mockResolvedValue(null) }) }) });
    rentRecordModel.create.mockImplementation(async (doc: any) => ({ _id: new Types.ObjectId(), ...doc }));

    const res = await billService.generateBulkBills(ownerA, {
      billingMonth: 12,
      billingYear: 2026,
      electricityCharges: 500,
    });

    expect(res.data.generatedCount).toBe(1);
    expect(res.data.skippedCount).toBe(1);
    expect(res.data.failedCount).toBe(1);
  });

  it('3. prevents duplicate bills for same resident and month', async () => {
    rentRecordModel.findOne.mockReturnValue({
      exec: vi.fn().mockResolvedValue({ _id: new Types.ObjectId(), billNumber: 'PGM-BILL-202612-00001' }),
    });

    await expect(
      billService.generateBill(ownerA, {
        residentId: stuA.toString(),
        billingMonth: 12,
        billingYear: 2026,
        dueDate: '2026-12-30',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('4. prevents cross-PG access for PG Admin (OWNER)', async () => {
    await expect(
      core.resolveAuthorizedPgIds(ownerA, pgB.toString()),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('5. rejects billing updates that drop total below already paid amount', async () => {
    const billDoc = {
      _id: new Types.ObjectId(),
      pgId: pgA,
      studentId: stuA,
      monthlyRent: 800000,
      electricityCharges: 50000,
      maintenanceCharges: 0,
      additionalCharges: 0,
      discount: 0,
      totalAmount: 850000,
      amountPaid: 820000,
      remainingAmount: 30000,
      dueDate: new Date('2026-12-30T12:00:00.000Z'),
      save: vi.fn(),
    };
    rentRecordModel.findOne.mockReturnValue({ exec: vi.fn().mockResolvedValue(billDoc) });

    await expect(
      billService.updateBill(ownerA, billDoc._id.toString(), {
        electricityCharges: 0,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('6. computes overdue, partially paid, and paid statuses accurately', () => {
    const past = new Date();
    past.setDate(past.getDate() - 5);
    expect(core.calculateStatus(0, 300000, past)).toBe(
      RentPaymentStatus.OVERDUE,
    );
    expect(core.calculateStatus(200000, 300000, past)).toBe(
      RentPaymentStatus.PARTIALLY_PAID,
    );
    expect(core.calculateStatus(500000, 0, past)).toBe(RentPaymentStatus.PAID);
  });

  it('7. prevents concurrent overpayment via conditional remainingAmount check', async () => {
    const billId = new Types.ObjectId();
    rentRecordModel.findOne.mockReturnValue({
      exec: vi.fn().mockResolvedValue({
        _id: billId,
        pgId: pgA,
        studentId: stuA,
        totalAmount: 800000,
        amountPaid: 0,
        remainingAmount: 800000,
        dueDate: new Date('2026-12-30T12:00:00.000Z'),
      }),
    });
    // Simulate concurrent request already consumed the balance.
    rentRecordModel.findOneAndUpdate.mockReturnValue({
      exec: vi.fn().mockResolvedValue(null),
    });

    await expect(
      paymentsService.recordPayment(ownerA.userId, {
        billId: billId.toString(),
        residentId: stuA.toString(),
        amount: 8000,
        paymentMethod: PaymentMethod.UPI,
        paymentDate: '2026-12-28',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('8. rejects duplicate transaction references within the same PG', async () => {
    const billId = new Types.ObjectId();
    rentRecordModel.findOne.mockReturnValue({
      exec: vi.fn().mockResolvedValue({
        _id: billId,
        pgId: pgA,
        studentId: stuA,
        totalAmount: 800000,
        amountPaid: 0,
        remainingAmount: 800000,
        dueDate: new Date('2026-12-30T12:00:00.000Z'),
      }),
    });
    paymentModel.findOne
      .mockReturnValueOnce({
        select: vi.fn().mockReturnValue({
          lean: vi.fn().mockReturnValue({
            exec: vi.fn().mockResolvedValue({ transactionId: 'PGM-2026-00009' }),
          }),
        }),
      });

    await expect(
      paymentsService.recordPayment(ownerA.userId, {
        billId: billId.toString(),
        residentId: stuA.toString(),
        amount: 4000,
        paymentMethod: PaymentMethod.UPI,
        transactionReference: 'UTR123456789',
        paymentDate: '2026-12-28',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('9. returns dashboard summary calculated via MongoDB aggregation', async () => {
    rentRecordModel.aggregate.mockReturnValue({
      exec: vi.fn().mockResolvedValue([
        {
          totalMonthlyRent: 2400000,
          totalCollected: 1200000,
          totalPending: 700000,
          totalOverdue: 500000,
          fullyPaidResidents: 1,
          partiallyPaidResidents: 1,
          unpaidResidents: 0,
          overdueResidents: 1,
          totalBills: 3,
        },
      ]),
    });

    const res = await reportService.getDashboardSummary(ownerA, 12, 2026);
    expect(res.data.totalMonthlyRent).toBe(24000);
    expect(res.data.totalCollected).toBe(12000);
    expect(res.data.totalPending).toBe(7000);
    expect(res.data.totalOverdue).toBe(5000);
    expect(res.data.collectionPercentage).toBe(50);
  });

  it('10. retrieves real receipt details or returns 404 when missing', async () => {
    paymentModel.findOne.mockReturnValue({
      populate: vi.fn().mockReturnThis(),
      exec: vi.fn().mockResolvedValue(null),
    });

    await expect(
      reportService.getReceiptByNumber(ownerA, 'RCP-2026-99999'),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('11. updates PG-specific payment settings scoped to authorized PG', async () => {
    settingsModel.findOneAndUpdate.mockReturnValue({
      exec: vi.fn().mockResolvedValue({
        toJSON: () => ({
          pgId: pgA.toString(),
          defaultDueDay: 10,
          currency: 'INR',
          invoicePrefix: 'GV-BILL',
          lateFeeEnabled: true,
          lateFeeAmount: 200,
          lateFeeType: 'FIXED',
        }),
      }),
    });

    const res = await settingsService.updateSettings(ownerA, {
      defaultDueDay: 10,
      invoicePrefix: 'gv-bill',
      lateFeeEnabled: true,
      lateFeeAmount: 200,
    });
    expect(res.data.defaultDueDay).toBe(10);
    expect(res.data.invoicePrefix).toBe('GV-BILL');
  });

  it('12. neutralizes CSV formula injection when exporting reports', () => {
    expect(core.sanitizeCsvCell('=CMD("calc")')).toBe(`"'=CMD(""calc"")"`);
    expect(core.sanitizeCsvCell('Normal Name')).toBe('"Normal Name"');
  });
});
