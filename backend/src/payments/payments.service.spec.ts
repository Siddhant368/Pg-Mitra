import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Types } from 'mongoose';
import { PaymentsService } from './payments.service.js';
import { RentPaymentStatus } from './schemas/rent-record.schema.js';
import { AccountStatus } from '../students/schemas/student.schema.js';
import { PaymentMethod } from './schemas/payment.schema.js';

describe('PaymentsService', () => {
  let service: PaymentsService;
  let pgModel: any;
  let studentModel: any;
  let roomModel: any;
  let rentRecordModel: any;
  let paymentModel: any;
  let counterModel: any;

  const ownerId = new Types.ObjectId();
  const pgId = new Types.ObjectId();
  const studentObjectId = new Types.ObjectId();
  const roomId = new Types.ObjectId();

  const mockOwnedPg = () => {
    pgModel.find.mockReturnValue({
      select: vi.fn().mockReturnValue({
        lean: vi.fn().mockReturnValue({
          exec: vi.fn().mockResolvedValue([{ _id: pgId }]),
        }),
      }),
    });
    pgModel.findById.mockReturnValue({
      select: vi.fn().mockReturnValue({
        lean: vi.fn().mockReturnValue({
          exec: vi.fn().mockResolvedValue({
            _id: pgId,
            name: 'Green Valley PG',
            city: 'Jaipur',
            address: 'Mansarovar',
          }),
        }),
      }),
    });
  };

  const mockStudent = (overrides: Record<string, any> = {}) => {
    const doc = {
      _id: studentObjectId,
      ownerId,
      studentId: 'STU-001',
      name: 'Aarav Sharma',
      phone: '9876543210',
      email: 'aarav@example.com',
      accountStatus: AccountStatus.ACTIVE,
      accommodation: {
        pgId: pgId.toString(),
        pgName: 'Green Valley PG',
        roomId: roomId.toString(),
        roomNumber: '101',
        bedNumber: 'A',
        floor: '1st',
        monthlyRent: 8000,
      },
      ...overrides,
    };
    studentModel.findOne.mockReturnValue({
      exec: vi.fn().mockResolvedValue(doc),
    });
    return doc;
  };

  const mockRoom = (overrides: Record<string, any> = {}) => {
    const doc = {
      _id: roomId,
      pgId,
      roomNumber: '101',
      floor: '1st',
      roomType: 'Double',
      rentPerBed: 8000,
      monthlyRent: 8000,
      ...overrides,
    };
    roomModel.findOne.mockReturnValue({
      exec: vi.fn().mockResolvedValue(doc),
    });
    return doc;
  };

  beforeEach(() => {
    pgModel = {
      find: vi.fn().mockReturnValue({
        select: vi.fn().mockReturnValue({
          lean: vi.fn().mockReturnValue({
            exec: vi.fn().mockResolvedValue([]),
          }),
        }),
      }),
      findById: vi.fn(),
    };
    studentModel = {
      find: vi.fn(),
      findOne: vi.fn(),
      countDocuments: vi.fn(),
      updateOne: vi.fn().mockResolvedValue({ modifiedCount: 1 }),
    };
    roomModel = {
      findOne: vi.fn(),
    };
    rentRecordModel = {
      updateMany: vi.fn(),
      findOne: vi.fn().mockReturnValue({
        exec: vi.fn().mockResolvedValue(null),
      }),
      findById: vi.fn(),
      find: vi.fn().mockReturnValue({
        sort: vi.fn().mockReturnValue({
          session: vi.fn().mockReturnValue({
            exec: vi.fn().mockResolvedValue([]),
          }),
        }),
      }),
      create: vi.fn(),
      countDocuments: vi.fn(),
      db: {
        startSession: vi.fn(),
      },
    };
    paymentModel = {
      findOne: vi.fn(),
    };
    counterModel = {
      findOneAndUpdate: vi.fn().mockReturnValue({
        exec: vi.fn().mockResolvedValue({ _id: 'bill-202612', seq: 1 }),
      }),
    };

    service = new PaymentsService(
      pgModel,
      studentModel,
      roomModel,
      rentRecordModel,
      paymentModel,
      counterModel,
    );
  });

  it('uses integer paise without floating-point drift', () => {
    expect((service as any).toPaise(12.345)).toBe(1235);
    expect((service as any).fromPaise(1235)).toBe(12.35);
  });

  it('calculates paid, partial, overdue and pending statuses', () => {
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    expect(
      (service as any).calculateStatus(500000, 0, yesterday),
    ).toBe(RentPaymentStatus.PAID);
    expect(
      (service as any).calculateStatus(250000, 250000, tomorrow),
    ).toBe(RentPaymentStatus.PARTIALLY_PAID);
    expect(
      (service as any).calculateStatus(0, 500000, yesterday),
    ).toBe(RentPaymentStatus.OVERDUE);
    expect(
      (service as any).calculateStatus(0, 500000, tomorrow),
    ).toBe(RentPaymentStatus.PENDING);
  });

  it('rejects owners who do not have an owned PG', async () => {
    await expect(
      service.generateRentRecords(new Types.ObjectId().toString(), {
        billingMonth: 12,
        billingYear: 2026,
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('rejects invalid rent record ids', async () => {
    await expect(
      service.findRentRecord(new Types.ObjectId().toString(), 'invalid'),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('generates sequential unique bill numbers from atomic counter', async () => {
    counterModel.findOneAndUpdate.mockReturnValue({
      exec: vi.fn().mockResolvedValue({ _id: 'bill-202612', seq: 42 }),
    });
    const billNumber = await (service as any).generateBillNumber(12, 2026);
    expect(billNumber).toBe('BILL-202612-00042');
  });

  it('returns bill preview with resident, room, PG, rent and duplicate status', async () => {
    mockOwnedPg();
    mockStudent();
    mockRoom();

    const existingBillDoc = {
      _id: new Types.ObjectId(),
      pgId,
      studentId: studentObjectId,
      roomId,
      billNumber: 'BILL-202612-00001',
      billingMonth: 12,
      billingYear: 2026,
      monthlyRent: 800000,
      additionalCharges: 0,
      discount: 0,
      totalAmount: 800000,
      amountPaid: 0,
      remainingAmount: 800000,
      dueDate: new Date('2026-12-05T12:00:00.000Z'),
      paymentStatus: RentPaymentStatus.PENDING,
    };
    rentRecordModel.findOne.mockReturnValue({
      populate: vi.fn().mockReturnValue({
        populate: vi.fn().mockReturnValue({
          populate: vi.fn().mockReturnValue({
            exec: vi.fn().mockResolvedValue(existingBillDoc),
          }),
        }),
      }),
    });

    const result = await service.getStudentBillPreview(
      ownerId.toString(),
      studentObjectId.toString(),
      12,
      2026,
    );

    expect(result.success).toBe(true);
    expect(result.data.student.name).toBe('Aarav Sharma');
    expect(result.data.pg.name).toBe('Green Valley PG');
    expect(result.data.room.roomNumber).toBe('101');
    expect(result.data.monthlyRent).toBe(8000);
    expect(result.data.alreadyGenerated).toBe(true);
    expect(result.data.existingBill.billNumber).toBe('BILL-202612-00001');
  });

  it('generates a single monthly rent bill with unique billNumber and exact totals', async () => {
    mockOwnedPg();
    mockStudent();
    mockRoom();

    const createdId = new Types.ObjectId();
    rentRecordModel.create.mockImplementation(async (data: any) => ({
      _id: createdId,
      ...data,
    }));
    rentRecordModel.findById.mockReturnValue({
      populate: vi.fn().mockReturnValue({
        populate: vi.fn().mockReturnValue({
          populate: vi.fn().mockReturnValue({
            exec: vi.fn().mockResolvedValue({
              _id: createdId,
              pgId: { _id: pgId, name: 'Green Valley PG' },
              studentId: {
                _id: studentObjectId,
                studentId: 'STU-001',
                name: 'Aarav Sharma',
                phone: '9876543210',
              },
              roomId: { _id: roomId, roomNumber: '101' },
              billNumber: 'BILL-202612-00001',
              billingMonth: 12,
              billingYear: 2026,
              monthlyRent: 800000,
              additionalCharges: 50000,
              discount: 20000,
              totalAmount: 830000,
              amountPaid: 0,
              remainingAmount: 830000,
              dueDate: new Date('2026-12-30T12:00:00.000Z'),
              paymentStatus: RentPaymentStatus.PENDING,
            }),
          }),
        }),
      }),
    });

    const result = await service.generateSingleBill(
      ownerId.toString(),
      studentObjectId.toString(),
      {
        billingMonth: 12,
        billingYear: 2026,
        dueDate: '2026-12-30',
        additionalCharges: 500,
        discount: 200,
        notes: 'Includes electricity',
      },
    );

    expect(rentRecordModel.create).toHaveBeenCalledWith(
      expect.objectContaining({
        billNumber: 'BILL-202612-00001',
        monthlyRent: 800000,
        additionalCharges: 50000,
        discount: 20000,
        totalAmount: 830000,
        amountPaid: 0,
        remainingAmount: 830000,
        paymentStatus: RentPaymentStatus.PENDING,
      }),
    );
    expect(result.data.bill.billNumber).toBe('BILL-202612-00001');
    expect(result.data.bill.totalAmount).toBe(8300);
    expect(result.data.bill.remainingAmount).toBe(8300);
  });

  it('prevents duplicate bill generation for same resident and month', async () => {
    mockOwnedPg();
    mockStudent();
    rentRecordModel.findOne.mockReturnValue({
      exec: vi.fn().mockResolvedValue({
        _id: new Types.ObjectId(),
        billNumber: 'BILL-202612-00001',
      }),
    });

    await expect(
      service.generateSingleBill(
        ownerId.toString(),
        studentObjectId.toString(),
        {
          billingMonth: 12,
          billingYear: 2026,
          dueDate: '2026-12-30',
        },
      ),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('rejects bill generation when monthly rent is missing or zero', async () => {
    mockOwnedPg();
    mockStudent({
      accommodation: {
        pgId: pgId.toString(),
        roomNumber: '101',
        monthlyRent: 0,
      },
    });
    mockRoom({ rentPerBed: 0, monthlyRent: 0 });

    await expect(
      service.generateSingleBill(
        ownerId.toString(),
        studentObjectId.toString(),
        {
          billingMonth: 12,
          billingYear: 2026,
          dueDate: '2026-12-30',
        },
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects bill generation when discount exceeds rent plus charges', async () => {
    mockOwnedPg();
    mockStudent();
    mockRoom();

    await expect(
      service.generateSingleBill(
        ownerId.toString(),
        studentObjectId.toString(),
        {
          billingMonth: 12,
          billingYear: 2026,
          dueDate: '2026-12-30',
          additionalCharges: 100,
          discount: 9000,
        },
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects bill generation for inactive residents', async () => {
    mockOwnedPg();
    mockStudent({ accountStatus: AccountStatus.INACTIVE });

    await expect(
      service.generateSingleBill(
        ownerId.toString(),
        studentObjectId.toString(),
        {
          billingMonth: 12,
          billingYear: 2026,
          dueDate: '2026-12-30',
        },
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects recording payment when no rent bill exists', async () => {
    mockOwnedPg();
    mockStudent();
    rentRecordModel.findOne.mockReturnValue({
      exec: vi.fn().mockResolvedValue(null),
    });

    await expect(
      service.recordPayment(ownerId.toString(), {
        studentId: studentObjectId.toString(),
        rentRecordId: new Types.ObjectId().toString(),
        amount: 5000,
        paymentMethod: PaymentMethod.UPI,
        paymentDate: '2026-12-28',
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
