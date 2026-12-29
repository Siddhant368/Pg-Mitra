import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { Types } from 'mongoose';
import { SettingsService } from './settings.service.js';
import { Role, StaffPermission, StaffRole, StaffStatus } from '../users/user.schema.js';
import { SupportPriority, SupportStatus } from './schemas/support-ticket.schema.js';

function createExecChain<T>(value: T) {
  return {
    sort: vi.fn().mockReturnThis(),
    limit: vi.fn().mockReturnThis(),
    exec: vi.fn().mockResolvedValue(value),
  };
}

describe('SettingsService', () => {
  const ownerId = new Types.ObjectId();
  const otherOwnerId = new Types.ObjectId();
  const pgId = new Types.ObjectId();

  let pgModel: any;
  let roomModel: any;
  let userModel: any;
  let adminSettingsModel: any;
  let notificationModel: any;
  let appearanceModel: any;
  let sessionModel: any;
  let activityModel: any;
  let supportModel: any;
  let paymentSettingsService: any;
  let authService: any;
  let service: SettingsService;

  const ownerCtx = { userId: ownerId.toString(), role: Role.OWNER, sessionId: 'sid-current' };

  const mockPg = {
    _id: pgId,
    ownerId,
    name: 'Heritage PG',
    type: 'COLIVING',
    contactPhone: '9876543210',
    email: 'desk@heritagepg.in',
    address: '12 Main Rd',
    city: 'Pune',
    state: 'Maharashtra',
    pincode: '411036',
    description: 'Calm PG',
    totalFloors: 3,
    totalRooms: 20,
    totalBeds: 50,
    amenities: ['High-Speed WiFi'],
    rules: [],
    images: [],
    checkInTime: '10:00',
    checkOutTime: '11:00',
    updatedAt: new Date(),
  };

  beforeEach(() => {
    pgModel = {
      findOne: vi.fn().mockReturnValue(createExecChain(mockPg)),
      findOneAndUpdate: vi.fn().mockReturnValue(createExecChain(mockPg)),
    };
    roomModel = {
      aggregate: vi.fn().mockReturnValue({
        exec: vi.fn().mockResolvedValue([{ roomCount: 10, bedSum: 25, maxFloor: 3 }]),
      }),
    };
    userModel = {
      findById: vi.fn(),
      findOne: vi.fn(),
      find: vi.fn(),
      create: vi.fn(),
      findByIdAndUpdate: vi.fn(),
      findOneAndUpdate: vi.fn(),
      findOneAndDelete: vi.fn(),
    };
    adminSettingsModel = {
      findOneAndUpdate: vi.fn().mockReturnValue(
        createExecChain({ pgId, ownerId, updatedAt: new Date(), toJSON: () => ({ pgId: pgId.toString() }) }),
      ),
    };
    notificationModel = {
      findOneAndUpdate: vi.fn().mockReturnValue(
        createExecChain({
          toJSON: () => ({
            pgId: pgId.toString(),
            paymentDueReminders: true,
            emailNotifications: false,
          }),
        }),
      ),
    };
    appearanceModel = {
      findOneAndUpdate: vi.fn().mockReturnValue(
        createExecChain({
          toJSON: () => ({
            theme: 'dark',
            language: 'English (India)',
            density: 'compact',
          }),
        }),
      ),
    };
    sessionModel = {
      find: vi.fn().mockReturnValue(createExecChain([])),
      countDocuments: vi.fn().mockReturnValue({ exec: vi.fn().mockResolvedValue(2) }),
      updateMany: vi.fn().mockReturnValue({ exec: vi.fn().mockResolvedValue({ modifiedCount: 1 }) }),
      findOneAndUpdate: vi.fn(),
    };
    activityModel = {
      find: vi.fn().mockReturnValue(createExecChain([])),
    };
    supportModel = {
      create: vi.fn(),
      find: vi.fn(),
      findOne: vi.fn(),
      findByIdAndUpdate: vi.fn(),
    };
    paymentSettingsService = {
      getOrCreateForPg: vi.fn().mockResolvedValue({
        toJSON: () => ({
          id: 'ps-1',
          pgId: pgId.toString(),
          defaultMonthlyRent: 8500,
          defaultDueDay: 5,
          gracePeriodDays: 3,
          lateFeeAmount: 250,
          enableOnlinePayments: true,
          enableCashPayments: true,
          enableUpiPayments: true,
          enableAutomaticBillGeneration: true,
          enablePaymentReminders: true,
          lateFeeEnabled: true,
          currency: 'INR',
          invoicePrefix: 'PGM-BILL',
        }),
      }),
      updateForPg: vi.fn().mockResolvedValue({
        toJSON: () => ({
          id: 'ps-1',
          pgId: pgId.toString(),
          defaultMonthlyRent: 9500,
          defaultDueDay: 7,
          gracePeriodDays: 4,
          lateFeeAmount: 300,
          enableOnlinePayments: true,
          enableCashPayments: false,
          enableUpiPayments: true,
          enableAutomaticBillGeneration: false,
          enablePaymentReminders: true,
          lateFeeEnabled: true,
          currency: 'INR',
          invoicePrefix: 'PGM-BILL',
        }),
      }),
    };
    authService = {
      recordActivity: vi.fn().mockResolvedValue(undefined),
      generateTokenCookie: vi.fn().mockResolvedValue({ token: 'fresh-jwt' }),
    };

    service = new SettingsService(
      pgModel,
      roomModel,
      userModel,
      adminSettingsModel,
      notificationModel,
      appearanceModel,
      sessionModel,
      activityModel,
      supportModel,
      paymentSettingsService,
      authService,
    );
  });

  it('fetches aggregated settings strictly scoped to authenticated owner PG', async () => {
    userModel.findById.mockReturnValue(
      createExecChain({
        _id: ownerId,
        name: 'Aarav',
        email: 'aarav@pg.in',
        role: Role.OWNER,
        isActive: true,
        twoFactorEnabled: false,
      }),
    );

    const res = await service.getAllSettings(ownerCtx);

    expect(pgModel.findOne).toHaveBeenCalledWith({ ownerId });
    expect(res.success).toBe(true);
    expect(res.data.hasPg).toBe(true);
    expect(res.data.general.pgName).toBe('Heritage PG');
    expect(res.data.property.liveRoomsCount).toBe(10);
    expect(res.data.payment.defaultMonthlyRent).toBe(8500);
    expect(res.data.profile.password).toBeUndefined();
  });

  it('returns clean hasPg: false response when owner has not added a PG yet', async () => {
    pgModel.findOne.mockReturnValue(createExecChain(null));
    userModel.findById.mockReturnValue(
      createExecChain({
        _id: otherOwnerId,
        name: 'New Owner',
        email: 'new@pg.in',
        role: Role.OWNER,
        isActive: true,
      }),
    );

    const res = await service.getAllSettings({
      userId: otherOwnerId.toString(),
      role: Role.OWNER,
    });
    expect(res.success).toBe(true);
    expect(res.data.hasPg).toBe(false);
    expect(res.data.general).toBeNull();
    expect(res.data.profile.name).toBe('New Owner');
  });

  it('prevents saving property settings when totalBeds < totalRooms', async () => {
    await expect(
      service.updatePropertySettings(ownerCtx, { totalRooms: 20, totalBeds: 10 }),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejects duplicate staff emails and never exposes password hashes', async () => {
    userModel.findOne.mockReturnValueOnce(createExecChain({ _id: new Types.ObjectId() }));
    await expect(
      service.createStaff(ownerCtx, {
        name: 'Rohan',
        email: 'taken@pg.in',
        phone: '9876543210',
        role: StaffRole.WARDEN,
      }),
    ).rejects.toThrow(ConflictException);

    userModel.findOne.mockReturnValueOnce(createExecChain(null));
    userModel.create.mockResolvedValue({
      _id: new Types.ObjectId(),
      name: 'Rohan',
      email: 'rohan@pg.in',
      phone: '9876543210',
      password: '$2b$10$secret-hash-must-not-leak',
      role: Role.STAFF,
      staffRole: StaffRole.WARDEN,
      staffStatus: StaffStatus.INVITED,
      isActive: false,
      permissions: [StaffPermission.VIEW_STUDENTS],
      createdAt: new Date(),
    });

    const res = await service.createStaff(ownerCtx, {
      name: 'Rohan',
      email: 'rohan@pg.in',
      phone: '9876543210',
      role: StaffRole.WARDEN,
      permissions: [StaffPermission.VIEW_STUDENTS],
    });
    expect(res.success).toBe(true);
    expect((res.data as any).password).toBeUndefined();
    expect(res.data.permissions.view_students).toBe(true);
    expect(res.data.permissions.manage_rooms).toBe(false);
  });

  it('blocks cross-PG staff access and invalid ObjectIds', async () => {
    await expect(service.getStaffById(ownerCtx, 'not-an-id')).rejects.toThrow(
      BadRequestException,
    );

    userModel.findOne.mockReturnValue(createExecChain(null));
    await expect(
      service.getStaffById(ownerCtx, new Types.ObjectId().toString()),
    ).rejects.toThrow(NotFoundException);
  });

  it('verifies current password, bumps tokenVersion, revokes other sessions, and issues fresh token', async () => {
    const oldHash = await bcrypt.hash('OldPass@123', 4);
    const updatedUser = {
      _id: ownerId,
      name: 'Aarav',
      email: 'aarav@pg.in',
      role: Role.OWNER,
      isActive: true,
      tokenVersion: 1,
    };

    userModel.findById.mockReturnValue(
      createExecChain({ ...updatedUser, password: oldHash, tokenVersion: 0 }),
    );
    userModel.findByIdAndUpdate.mockReturnValue(createExecChain(updatedUser));

    await expect(
      service.changePassword(
        ownerCtx,
        { currentPassword: 'WrongPassword!', newPassword: 'NewStrong@123' },
        {} as any,
        {} as any,
      ),
    ).rejects.toThrow(BadRequestException);

    const res = await service.changePassword(
      ownerCtx,
      { currentPassword: 'OldPass@123', newPassword: 'NewStrong@123' },
      {} as any,
      {} as any,
    );

    expect(res.success).toBe(true);
    expect(res.data.token).toBe('fresh-jwt');
    expect(sessionModel.updateMany).toHaveBeenCalledWith(
      { userId: ownerId, isRevoked: false, sessionId: { $ne: 'sid-current' } },
      expect.objectContaining({ $set: expect.objectContaining({ isRevoked: true }) }),
    );
    expect(authService.recordActivity).toHaveBeenCalled();
  });

  it('honestly reports 2FA infrastructure as not yet configured', async () => {
    userModel.findById.mockReturnValue(
      createExecChain({ _id: ownerId, twoFactorEnabled: false }),
    );
    const res = await service.getSecurityOverview(ownerCtx);
    expect(res.success).toBe(true);
    expect(res.data.twoFactor.infrastructureReady).toBe(false);
    expect(res.data.twoFactor.enabled).toBe(false);
  });

  it('delegates payment settings updates without touching student payments', async () => {
    const res = await service.updatePaymentSettings(ownerCtx, {
      defaultMonthlyRent: 9500,
      paymentDueDate: 7,
      enableCashPayments: false,
    });
    expect(paymentSettingsService.updateForPg).toHaveBeenCalledWith(
      pgId,
      ownerId.toString(),
      expect.objectContaining({
        defaultMonthlyRent: 9500,
        defaultDueDay: 7,
        enableCashPayments: false,
      }),
    );
    expect(res.success).toBe(true);
    expect(res.data.defaultMonthlyRent).toBe(9500);
  });

  it('creates support tickets and allows Super Admin status updates', async () => {
    const ticketId = new Types.ObjectId();
    supportModel.create.mockResolvedValue({
      toJSON: () => ({
        id: ticketId.toString(),
        subject: 'Rent reminder question',
        status: SupportStatus.OPEN,
        priority: SupportPriority.HIGH,
      }),
    });

    const created = await service.createSupportTicket(ownerCtx, {
      subject: 'Rent reminder question',
      description: 'How do I schedule WhatsApp reminders?',
      category: 'Notifications',
      priority: SupportPriority.HIGH,
    });
    expect(created.success).toBe(true);
    expect(created.data.status).toBe(SupportStatus.OPEN);

    supportModel.findByIdAndUpdate.mockReturnValue(
      createExecChain({
        toJSON: () => ({ id: ticketId.toString(), status: SupportStatus.RESOLVED }),
      }),
    );
    const updated = await service.updateSupportTicketStatus(
      { userId: otherOwnerId.toString(), role: Role.SUPER_ADMIN },
      ticketId.toString(),
      { status: SupportStatus.RESOLVED },
    );
    expect(updated.data.status).toBe(SupportStatus.RESOLVED);
  });
});
