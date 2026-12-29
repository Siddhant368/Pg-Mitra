import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';
import type { Request, Response } from 'express';
import { Pg, PgDocument } from '../pgs/schemas/pg.schema.js';
import { Room, RoomDocument } from '../rooms/schemas/room.schema.js';
import {
  Role,
  StaffPermission,
  StaffRole,
  StaffStatus,
  User,
  UserDocument,
} from '../users/user.schema.js';
import { AuthService } from '../auth/auth.service.js';
import { PaymentSettingsService } from '../payments/services/payment-settings.service.js';
import {
  AdminSettings,
  AdminSettingsDocument,
} from './schemas/admin-settings.schema.js';
import {
  NotificationSettings,
  NotificationSettingsDocument,
} from './schemas/notification-settings.schema.js';
import {
  AppearanceSettings,
  AppearanceSettingsDocument,
  DensityPreference,
  ThemePreference,
} from './schemas/appearance-settings.schema.js';
import {
  AuthSession,
  AuthSessionDocument,
} from './schemas/auth-session.schema.js';
import {
  LoginActivity,
  LoginActivityDocument,
  LoginActivityStatus,
} from './schemas/login-activity.schema.js';
import {
  SupportPriority,
  SupportStatus,
  SupportTicket,
  SupportTicketDocument,
} from './schemas/support-ticket.schema.js';
import {
  AdminChangePasswordDto,
  AdminPaymentSettingsDto,
  CreateStaffDto,
  CreateSupportTicketDto,
  UpdateAdminProfileDto,
  UpdateAppearanceSettingsDto,
  UpdateGeneralSettingsDto,
  UpdateNotificationSettingsDto,
  UpdatePropertySettingsDto,
  UpdateStaffDto,
  UpdateSupportTicketStatusDto,
} from './dto/settings.dto.js';

export interface SettingsUserContext {
  userId: string;
  role: Role;
  sessionId?: string;
}

const DEFAULT_ROLE_PERMISSIONS: Record<StaffRole, StaffPermission[]> = {
  [StaffRole.PROPERTY_MANAGER]: [
    StaffPermission.VIEW_STUDENTS,
    StaffPermission.MANAGE_STUDENTS,
    StaffPermission.VIEW_PAYMENTS,
    StaffPermission.UPDATE_PAYMENT_STATUS,
    StaffPermission.MANAGE_ROOMS,
    StaffPermission.MANAGE_NOTIFICATIONS,
  ],
  [StaffRole.WARDEN]: [
    StaffPermission.VIEW_STUDENTS,
    StaffPermission.MANAGE_STUDENTS,
    StaffPermission.MANAGE_ROOMS,
    StaffPermission.MANAGE_NOTIFICATIONS,
  ],
  [StaffRole.ACCOUNTANT]: [
    StaffPermission.VIEW_STUDENTS,
    StaffPermission.VIEW_PAYMENTS,
    StaffPermission.UPDATE_PAYMENT_STATUS,
  ],
  [StaffRole.FRONT_DESK]: [
    StaffPermission.VIEW_STUDENTS,
    StaffPermission.VIEW_PAYMENTS,
    StaffPermission.MANAGE_NOTIFICATIONS,
  ],
};

function sanitizeUser(user: UserDocument) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    phone: user.phone ?? '',
    designation: user.designation ?? 'PG Owner & Administrator',
    avatarUrl: user.avatarUrl ?? null,
    role: user.role,
    isActive: user.isActive,
    twoFactorEnabled: Boolean(user.twoFactorEnabled),
    createdAt: (user as any).createdAt,
    updatedAt: (user as any).updatedAt,
  };
}

function sanitizeStaff(user: UserDocument) {
  const permsArray = user.permissions ?? [];
  const permissions: Record<StaffPermission, boolean> = {
    [StaffPermission.VIEW_STUDENTS]: permsArray.includes(StaffPermission.VIEW_STUDENTS),
    [StaffPermission.MANAGE_STUDENTS]: permsArray.includes(StaffPermission.MANAGE_STUDENTS),
    [StaffPermission.VIEW_PAYMENTS]: permsArray.includes(StaffPermission.VIEW_PAYMENTS),
    [StaffPermission.UPDATE_PAYMENT_STATUS]: permsArray.includes(StaffPermission.UPDATE_PAYMENT_STATUS),
    [StaffPermission.MANAGE_ROOMS]: permsArray.includes(StaffPermission.MANAGE_ROOMS),
    [StaffPermission.MANAGE_NOTIFICATIONS]: permsArray.includes(StaffPermission.MANAGE_NOTIFICATIONS),
  };

  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    phone: user.phone ?? '',
    role: user.staffRole ?? StaffRole.WARDEN,
    status: user.staffStatus ?? (user.isActive ? StaffStatus.ACTIVE : StaffStatus.INACTIVE),
    permissions,
    isActive: user.isActive,
    joinedAt: (user as any).createdAt
      ? new Date((user as any).createdAt).toLocaleDateString('en-IN', {
          month: 'short',
          year: 'numeric',
        })
      : 'Recently',
    createdAt: (user as any).createdAt,
    updatedAt: (user as any).updatedAt,
  };
}

function formatPaymentSettings(doc: any) {
  const json = typeof doc.toJSON === 'function' ? doc.toJSON() : doc;
  return {
    id: json.id,
    pgId: json.pgId,
    defaultMonthlyRent: json.defaultMonthlyRent ?? 8500,
    paymentDueDate: json.defaultDueDay ?? 5,
    latePaymentFee: json.lateFeeAmount ?? 0,
    gracePeriodDays: json.gracePeriodDays ?? 3,
    enableOnlinePayments: json.enableOnlinePayments ?? true,
    enableCashPayments: json.enableCashPayments ?? true,
    enableUpiPayments: json.enableUpiPayments ?? true,
    autoInvoiceGeneration: Boolean(json.enableAutomaticBillGeneration),
    autoPaymentReminder: Boolean(json.enablePaymentReminders),
    lateFeeEnabled: Boolean(json.lateFeeEnabled),
    lateFeeType: json.lateFeeType ?? 'FIXED',
    currency: json.currency ?? 'INR',
    invoicePrefix: json.invoicePrefix ?? 'PGM-BILL',
    updatedAt: json.updatedAt,
  };
}

function formatPgGeneral(pg: PgDocument, meta?: AdminSettingsDocument | null) {
  return {
    pgId: pg._id.toString(),
    pgName: pg.name,
    pgType: pg.type,
    contactNumber: pg.contactPhone,
    emailAddress: pg.email ?? '',
    address: pg.address,
    city: pg.city,
    state: pg.state,
    pinCode: pg.pincode,
    description: pg.description ?? '',
    logoUrl: pg.logoUrl ?? null,
    updatedAt: meta?.lastGeneralUpdatedAt ?? (pg as any).updatedAt,
  };
}

function formatPgProperty(
  pg: PgDocument,
  roomStats: { roomCount: number; bedSum: number; maxFloor: number },
  meta?: AdminSettingsDocument | null,
) {
  return {
    pgId: pg._id.toString(),
    propertyName: pg.name,
    totalFloors: Math.max(pg.totalFloors ?? 1, roomStats.maxFloor || 1),
    totalRooms: pg.totalRooms ?? roomStats.roomCount,
    totalBeds: pg.totalBeds ?? roomStats.bedSum,
    liveRoomsCount: roomStats.roomCount,
    liveBedsCount: roomStats.bedSum,
    facilities: pg.amenities ?? [],
    rules: pg.rules ?? [],
    checkInTime: pg.checkInTime ?? '10:00',
    checkOutTime: pg.checkOutTime ?? '11:00',
    images: pg.images ?? [],
    updatedAt: meta?.lastPropertyUpdatedAt ?? (pg as any).updatedAt,
  };
}

@Injectable()
export class SettingsService {
  constructor(
    @InjectModel(Pg.name) private readonly pgModel: Model<PgDocument>,
    @InjectModel(Room.name) private readonly roomModel: Model<RoomDocument>,
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    @InjectModel(AdminSettings.name)
    private readonly adminSettingsModel: Model<AdminSettingsDocument>,
    @InjectModel(NotificationSettings.name)
    private readonly notificationModel: Model<NotificationSettingsDocument>,
    @InjectModel(AppearanceSettings.name)
    private readonly appearanceModel: Model<AppearanceSettingsDocument>,
    @InjectModel(AuthSession.name)
    private readonly sessionModel: Model<AuthSessionDocument>,
    @InjectModel(LoginActivity.name)
    private readonly activityModel: Model<LoginActivityDocument>,
    @InjectModel(SupportTicket.name)
    private readonly supportModel: Model<SupportTicketDocument>,
    private readonly paymentSettingsService: PaymentSettingsService,
    private readonly authService: AuthService,
  ) {}

  private ok(message: string, data: any) {
    return { success: true, message, data };
  }

  /**
   * Resolves the authenticated user's primary PG strictly from MongoDB.
   * Never accepts a PG ID from the client request.
   */
  private async resolveOwnerPg(user: SettingsUserContext): Promise<PgDocument | null> {
    if (!Types.ObjectId.isValid(user.userId)) {
      throw new UnauthorizedException('Invalid authenticated user');
    }
    const ownerObjectId = new Types.ObjectId(user.userId);
    return this.pgModel
      .findOne({ ownerId: ownerObjectId })
      .sort({ createdAt: 1 })
      .exec();
  }

  private async requireOwnerPg(user: SettingsUserContext): Promise<PgDocument> {
    const pg = await this.resolveOwnerPg(user);
    if (!pg) {
      throw new NotFoundException(
        'No PG property found for your account. Please add a PG first.',
      );
    }
    return pg;
  }

  private async getRoomStats(pgId: Types.ObjectId) {
    const agg = await this.roomModel
      .aggregate([
        { $match: { pgId } },
        {
          $group: {
            _id: null,
            roomCount: { $sum: 1 },
            bedSum: { $sum: { $ifNull: ['$bedCapacity', 0] } },
            maxFloor: { $max: { $ifNull: ['$floor', 1] } },
          },
        },
      ])
      .exec();
    return (
      agg[0] || {
        roomCount: 0,
        bedSum: 0,
        maxFloor: 1,
      }
    );
  }

  private async getOrCreateAdminMeta(pg: PgDocument, userId: string) {
    return this.adminSettingsModel
      .findOneAndUpdate(
        { pgId: pg._id },
        {
          $setOnInsert: {
            pgId: pg._id,
            ownerId: pg.ownerId,
            updatedBy: new Types.ObjectId(userId),
          },
        },
        { new: true, upsert: true, setDefaultsOnInsert: true },
      )
      .exec();
  }

  private async getOrCreateNotifications(pgId: Types.ObjectId, userId: string) {
    return this.notificationModel
      .findOneAndUpdate(
        { pgId },
        {
          $setOnInsert: {
            pgId,
            paymentDueReminders: true,
            overduePaymentAlerts: true,
            successfulPaymentNotifications: true,
            newStudentRegistrationAlerts: true,
            studentLeaveRequestNotifications: true,
            generalAnnouncements: true,
            emailNotifications: true,
            whatsappNotifications: true,
            inAppNotifications: true,
            updatedBy: new Types.ObjectId(userId),
          },
        },
        { new: true, upsert: true, setDefaultsOnInsert: true },
      )
      .exec();
  }

  private async getOrCreateAppearance(userId: string) {
    const uid = new Types.ObjectId(userId);
    return this.appearanceModel
      .findOneAndUpdate(
        { userId: uid },
        {
          $setOnInsert: {
            userId: uid,
            theme: ThemePreference.LIGHT,
            language: 'English (India)',
            density: DensityPreference.COMFORTABLE,
            showQuickStatsBanner: true,
            reducedMotion: false,
            showSidebarLabels: true,
            highContrastBorders: false,
          },
        },
        { new: true, upsert: true, setDefaultsOnInsert: true },
      )
      .exec();
  }

  /* ------------------------------------------------------------------------ */
  /*  Aggregated Settings                                                     */
  /* ------------------------------------------------------------------------ */

  async getAllSettings(user: SettingsUserContext) {
    const userDoc = await this.userModel.findById(user.userId).exec();
    if (!userDoc) throw new NotFoundException('User account not found');

    const [appearance, pg] = await Promise.all([
      this.getOrCreateAppearance(user.userId),
      this.resolveOwnerPg(user),
    ]);

    if (!pg) {
      return this.ok('Settings fetched successfully (no PG property yet)', {
        hasPg: false,
        general: null,
        property: null,
        payment: null,
        notifications: null,
        appearance: appearance.toJSON(),
        profile: sanitizeUser(userDoc),
        lastSavedAt: (userDoc as any).updatedAt,
      });
    }

    const pgId = pg._id as Types.ObjectId;
    const [meta, roomStats, payment, notifications] = await Promise.all([
      this.getOrCreateAdminMeta(pg, user.userId),
      this.getRoomStats(pgId),
      this.paymentSettingsService.getOrCreateForPg(pgId, user.userId),
      this.getOrCreateNotifications(pgId, user.userId),
    ]);

    const timestamps = [
      (pg as any).updatedAt,
      (meta as any)?.updatedAt,
      (payment as any)?.updatedAt,
      (notifications as any)?.updatedAt,
      (appearance as any)?.updatedAt,
    ]
      .filter(Boolean)
      .map((d) => new Date(d).getTime());

    return this.ok('Settings fetched successfully', {
      hasPg: true,
      pgId: pgId.toString(),
      general: formatPgGeneral(pg, meta),
      property: formatPgProperty(pg, roomStats, meta),
      payment: formatPaymentSettings(payment),
      notifications: notifications.toJSON(),
      appearance: appearance.toJSON(),
      profile: sanitizeUser(userDoc),
      lastSavedAt:
        timestamps.length > 0 ? new Date(Math.max(...timestamps)) : null,
    });
  }

  /* ------------------------------------------------------------------------ */
  /*  General & Property Settings (reuse Pg collection)                       */
  /* ------------------------------------------------------------------------ */

  async updateGeneralSettings(
    user: SettingsUserContext,
    dto: UpdateGeneralSettingsDto,
  ) {
    const pg = await this.requireOwnerPg(user);
    const update: Record<string, any> = {
      updatedBy: new Types.ObjectId(user.userId),
    };

    if (dto.pgName !== undefined) update.name = dto.pgName.trim();
    if (dto.pgType !== undefined) update.type = dto.pgType;
    if (dto.contactNumber !== undefined) update.contactPhone = dto.contactNumber.trim();
    if (dto.emailAddress !== undefined) update.email = dto.emailAddress.trim().toLowerCase();
    if (dto.address !== undefined) update.address = dto.address.trim();
    if (dto.city !== undefined) update.city = dto.city.trim();
    if (dto.state !== undefined) update.state = dto.state.trim();
    if (dto.pinCode !== undefined) update.pincode = dto.pinCode.trim();
    if (dto.description !== undefined) update.description = dto.description.trim();
    if (dto.logoUrl !== undefined) update.logoUrl = dto.logoUrl || '';

    const updatedPg = await this.pgModel
      .findOneAndUpdate(
        { _id: pg._id, ownerId: pg.ownerId },
        { $set: update },
        { new: true, runValidators: true },
      )
      .exec();

    if (!updatedPg) {
      throw new NotFoundException('PG property not found');
    }

    const meta = await this.adminSettingsModel
      .findOneAndUpdate(
        { pgId: pg._id },
        {
          $set: {
            lastGeneralUpdatedAt: new Date(),
            updatedBy: new Types.ObjectId(user.userId),
          },
          $setOnInsert: { pgId: pg._id, ownerId: pg.ownerId },
        },
        { new: true, upsert: true, setDefaultsOnInsert: true },
      )
      .exec();

    return this.ok(
      'General settings updated successfully',
      formatPgGeneral(updatedPg, meta),
    );
  }

  async updatePropertySettings(
    user: SettingsUserContext,
    dto: UpdatePropertySettingsDto,
  ) {
    const pg = await this.requireOwnerPg(user);
    const update: Record<string, any> = {
      updatedBy: new Types.ObjectId(user.userId),
    };

    const nextRooms = dto.totalRooms ?? pg.totalRooms;
    const nextBeds = dto.totalBeds ?? pg.totalBeds;
    if (nextBeds < nextRooms) {
      throw new BadRequestException(
        'Total beds must be greater than or equal to total rooms.',
      );
    }

    if (dto.propertyName !== undefined) update.name = dto.propertyName.trim();
    if (dto.totalFloors !== undefined) update.totalFloors = dto.totalFloors;
    if (dto.totalRooms !== undefined) update.totalRooms = dto.totalRooms;
    if (dto.totalBeds !== undefined) update.totalBeds = dto.totalBeds;
    if (dto.facilities !== undefined) {
      update.amenities = Array.from(
        new Set(dto.facilities.map((f) => f.trim()).filter(Boolean)),
      );
    }
    if (dto.rules !== undefined) update.rules = dto.rules;
    if (dto.checkInTime !== undefined) update.checkInTime = dto.checkInTime;
    if (dto.checkOutTime !== undefined) update.checkOutTime = dto.checkOutTime;
    if (dto.images !== undefined) update.images = dto.images;

    const updatedPg = await this.pgModel
      .findOneAndUpdate(
        { _id: pg._id, ownerId: pg.ownerId },
        { $set: update },
        { new: true, runValidators: true },
      )
      .exec();

    if (!updatedPg) {
      throw new NotFoundException('PG property not found');
    }

    const [roomStats, meta] = await Promise.all([
      this.getRoomStats(pg._id as Types.ObjectId),
      this.adminSettingsModel
        .findOneAndUpdate(
          { pgId: pg._id },
          {
            $set: {
              lastPropertyUpdatedAt: new Date(),
              updatedBy: new Types.ObjectId(user.userId),
            },
            $setOnInsert: { pgId: pg._id, ownerId: pg.ownerId },
          },
          { new: true, upsert: true, setDefaultsOnInsert: true },
        )
        .exec(),
    ]);

    return this.ok(
      'PG property information updated successfully',
      formatPgProperty(updatedPg, roomStats, meta),
    );
  }

  /* ------------------------------------------------------------------------ */
  /*  Payment Settings (reuse PaymentSettings collection)                     */
  /* ------------------------------------------------------------------------ */

  async getPaymentSettings(user: SettingsUserContext) {
    const pg = await this.requireOwnerPg(user);
    const doc = await this.paymentSettingsService.getOrCreateForPg(
      pg._id as Types.ObjectId,
      user.userId,
    );
    return this.ok(
      'Payment settings fetched successfully',
      formatPaymentSettings(doc),
    );
  }

  async updatePaymentSettings(
    user: SettingsUserContext,
    dto: AdminPaymentSettingsDto,
  ) {
    const pg = await this.requireOwnerPg(user);
    const updated = await this.paymentSettingsService.updateForPg(
      pg._id as Types.ObjectId,
      user.userId,
      {
        defaultMonthlyRent: dto.defaultMonthlyRent,
        defaultDueDay: dto.paymentDueDate,
        gracePeriodDays: dto.gracePeriodDays,
        lateFeeAmount: dto.latePaymentFee,
        lateFeeEnabled:
          dto.lateFeeEnabled ??
          (dto.latePaymentFee !== undefined
            ? dto.latePaymentFee > 0
            : undefined),
        enableOnlinePayments: dto.enableOnlinePayments,
        enableCashPayments: dto.enableCashPayments,
        enableUpiPayments: dto.enableUpiPayments,
        enableAutomaticBillGeneration: dto.autoInvoiceGeneration,
        enablePaymentReminders: dto.autoPaymentReminder,
        invoicePrefix: dto.invoicePrefix,
        currency: dto.currency,
      },
    );

    return this.ok(
      'Payment settings updated successfully',
      formatPaymentSettings(updated),
    );
  }

  /* ------------------------------------------------------------------------ */
  /*  Notification Settings                                                   */
  /* ------------------------------------------------------------------------ */

  async getNotificationSettings(user: SettingsUserContext) {
    const pg = await this.requireOwnerPg(user);
    const doc = await this.getOrCreateNotifications(
      pg._id as Types.ObjectId,
      user.userId,
    );
    return this.ok('Notification settings fetched successfully', doc.toJSON());
  }

  async updateNotificationSettings(
    user: SettingsUserContext,
    dto: UpdateNotificationSettingsDto,
  ) {
    const pg = await this.requireOwnerPg(user);
    const update: Record<string, any> = {
      updatedBy: new Types.ObjectId(user.userId),
    };
    const keys: (keyof UpdateNotificationSettingsDto)[] = [
      'paymentDueReminders',
      'overduePaymentAlerts',
      'successfulPaymentNotifications',
      'newStudentRegistrationAlerts',
      'studentLeaveRequestNotifications',
      'generalAnnouncements',
      'emailNotifications',
      'whatsappNotifications',
      'inAppNotifications',
    ];
    for (const key of keys) {
      if (dto[key] !== undefined) update[key] = dto[key];
    }

    const updated = await this.notificationModel
      .findOneAndUpdate(
        { pgId: pg._id },
        { $set: update, $setOnInsert: { pgId: pg._id } },
        { new: true, upsert: true, setDefaultsOnInsert: true },
      )
      .exec();

    return this.ok(
      'Notification settings updated successfully',
      updated.toJSON(),
    );
  }

  /* ------------------------------------------------------------------------ */
  /*  Profile Settings & Change Password                                      */
  /* ------------------------------------------------------------------------ */

  async getProfile(user: SettingsUserContext) {
    const doc = await this.userModel.findById(user.userId).exec();
    if (!doc) throw new NotFoundException('Profile not found');
    return this.ok('Profile fetched successfully', sanitizeUser(doc));
  }

  async updateProfile(user: SettingsUserContext, dto: UpdateAdminProfileDto) {
    const update: Record<string, any> = {};
    if (dto.name !== undefined) update.name = dto.name.trim();
    if (dto.phone !== undefined) update.phone = dto.phone.trim();
    if (dto.designation !== undefined) update.designation = dto.designation.trim();
    if (dto.avatarUrl !== undefined) update.avatarUrl = dto.avatarUrl || '';

    if (dto.email !== undefined) {
      const normalized = dto.email.trim().toLowerCase();
      const existing = await this.userModel
        .findOne({ email: normalized, _id: { $ne: new Types.ObjectId(user.userId) } })
        .exec();
      if (existing) {
        throw new ConflictException('This email address is already in use.');
      }
      update.email = normalized;
    }

    const updated = await this.userModel
      .findByIdAndUpdate(user.userId, { $set: update }, { new: true, runValidators: true })
      .exec();

    if (!updated) throw new NotFoundException('Profile not found');
    return this.ok('Profile updated successfully', sanitizeUser(updated));
  }

  async changePassword(
    user: SettingsUserContext,
    dto: AdminChangePasswordDto,
    req: Request,
    res: Response,
  ) {
    const userDoc = await this.userModel.findById(user.userId).exec();
    if (!userDoc || !userDoc.password) {
      throw new UnauthorizedException('User account not found');
    }

    const matches = await bcrypt.compare(dto.currentPassword, userDoc.password);
    if (!matches) {
      throw new BadRequestException('Current password is incorrect.');
    }
    if (dto.currentPassword === dto.newPassword) {
      throw new BadRequestException(
        'New password must be different from your current password.',
      );
    }

    const hashedPassword = await bcrypt.hash(dto.newPassword, 10);
    const nextVersion = (userDoc.tokenVersion ?? 0) + 1;

    const updatedUser = await this.userModel
      .findByIdAndUpdate(
        user.userId,
        { $set: { password: hashedPassword, tokenVersion: nextVersion } },
        { new: true },
      )
      .exec();

    // Revoke all other active sessions for security
    const revokedFilter: Record<string, any> = {
      userId: new Types.ObjectId(user.userId),
      isRevoked: false,
    };
    if (user.sessionId) {
      revokedFilter.sessionId = { $ne: user.sessionId };
    }
    await this.sessionModel
      .updateMany(revokedFilter, {
        $set: { isRevoked: true, revokedAt: new Date() },
      })
      .exec();

    await this.authService.recordActivity(
      user.userId,
      LoginActivityStatus.PASSWORD_CHANGED,
      req,
    );

    // Issue fresh cookie + token for the current session so admin stays signed in
    const refreshed = updatedUser
      ? await this.authService.generateTokenCookie(
          updatedUser,
          res,
          req,
          user.sessionId,
        )
      : null;

    return this.ok(
      'Password changed successfully. Other active sessions have been signed out.',
      {
        token: refreshed?.token,
        user: updatedUser ? sanitizeUser(updatedUser) : undefined,
      },
    );
  }

  /* ------------------------------------------------------------------------ */
  /*  Staff & Permissions (reuse User collection with Role.STAFF)             */
  /* ------------------------------------------------------------------------ */

  async listStaff(
    user: SettingsUserContext,
    query?: { search?: string; role?: string },
  ) {
    const pg = await this.requireOwnerPg(user);
    const filter: Record<string, any> = {
      assignedPgId: pg._id,
      role: Role.STAFF,
    };
    if (query?.role && query.role !== 'All') {
      filter.staffRole = query.role;
    }
    if (query?.search?.trim()) {
      const rx = new RegExp(
        query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
        'i',
      );
      filter.$or = [{ name: rx }, { email: rx }, { phone: rx }];
    }

    const staff = await this.userModel
      .find(filter)
      .sort({ createdAt: -1 })
      .exec();

    return this.ok(
      'Staff list fetched successfully',
      staff.map(sanitizeStaff),
    );
  }

  async getStaffById(user: SettingsUserContext, staffId: string) {
    const pg = await this.requireOwnerPg(user);
    if (!Types.ObjectId.isValid(staffId)) {
      throw new BadRequestException('Invalid staff ID');
    }
    const staff = await this.userModel
      .findOne({
        _id: new Types.ObjectId(staffId),
        assignedPgId: pg._id,
        role: Role.STAFF,
      })
      .exec();
    if (!staff) {
      throw new NotFoundException('Staff member not found in your PG');
    }
    return this.ok('Staff member fetched successfully', sanitizeStaff(staff));
  }

  async createStaff(user: SettingsUserContext, dto: CreateStaffDto) {
    const pg = await this.requireOwnerPg(user);
    const normalizedEmail = dto.email.trim().toLowerCase();

    const existing = await this.userModel.findOne({ email: normalizedEmail }).exec();
    if (existing) {
      throw new ConflictException('A user with this email already exists.');
    }

    // Generate an unusable random password hash until an invite/onboarding flow sets one
    const placeholderPassword = await bcrypt.hash(
      crypto.randomBytes(32).toString('hex'),
      10,
    );
    const status = dto.status ?? StaffStatus.INVITED;
    const permissions =
      dto.permissions ?? DEFAULT_ROLE_PERMISSIONS[dto.role] ?? [];

    const created = await this.userModel.create({
      name: dto.name.trim(),
      email: normalizedEmail,
      phone: dto.phone.trim(),
      password: placeholderPassword,
      role: Role.STAFF,
      assignedPgId: pg._id,
      ownerId: pg.ownerId,
      staffRole: dto.role,
      staffStatus: status,
      isActive: status === StaffStatus.ACTIVE,
      permissions: Array.from(new Set(permissions)),
      tokenVersion: 0,
    });

    return this.ok('Staff member added successfully', sanitizeStaff(created));
  }

  async updateStaff(
    user: SettingsUserContext,
    staffId: string,
    dto: UpdateStaffDto,
  ) {
    const pg = await this.requireOwnerPg(user);
    if (!Types.ObjectId.isValid(staffId)) {
      throw new BadRequestException('Invalid staff ID');
    }

    const staff = await this.userModel
      .findOne({
        _id: new Types.ObjectId(staffId),
        assignedPgId: pg._id,
        role: Role.STAFF,
      })
      .exec();
    if (!staff) {
      throw new NotFoundException('Staff member not found in your PG');
    }

    const update: Record<string, any> = {};
    if (dto.name !== undefined) update.name = dto.name.trim();
    if (dto.phone !== undefined) update.phone = dto.phone.trim();
    if (dto.role !== undefined) update.staffRole = dto.role;
    if (dto.permissions !== undefined) {
      update.permissions = Array.from(new Set(dto.permissions));
    }
    if (dto.status !== undefined) {
      update.staffStatus = dto.status;
      update.isActive = dto.status === StaffStatus.ACTIVE;
      if (dto.status === StaffStatus.INACTIVE) {
        update.tokenVersion = (staff.tokenVersion ?? 0) + 1;
      }
    }
    if (dto.email !== undefined) {
      const normalized = dto.email.trim().toLowerCase();
      const dup = await this.userModel
        .findOne({ email: normalized, _id: { $ne: staff._id } })
        .exec();
      if (dup) {
        throw new ConflictException('Another account already uses this email.');
      }
      update.email = normalized;
    }

    const updated = await this.userModel
      .findOneAndUpdate(
        { _id: staff._id, assignedPgId: pg._id, role: Role.STAFF },
        { $set: update },
        { new: true, runValidators: true },
      )
      .exec();

    if (!updated) {
      throw new NotFoundException('Staff member not found in your PG');
    }
    return this.ok('Staff member updated successfully', sanitizeStaff(updated));
  }

  async deleteStaff(user: SettingsUserContext, staffId: string) {
    const pg = await this.requireOwnerPg(user);
    if (!Types.ObjectId.isValid(staffId)) {
      throw new BadRequestException('Invalid staff ID');
    }

    const deleted = await this.userModel
      .findOneAndDelete({
        _id: new Types.ObjectId(staffId),
        assignedPgId: pg._id,
        role: Role.STAFF,
      })
      .exec();
    if (!deleted) {
      throw new NotFoundException('Staff member not found in your PG');
    }

    await this.sessionModel
      .updateMany(
        { userId: deleted._id, isRevoked: false },
        { $set: { isRevoked: true, revokedAt: new Date() } },
      )
      .exec();

    return this.ok('Staff access removed successfully', {
      deletedId: deleted._id.toString(),
    });
  }

  /* ------------------------------------------------------------------------ */
  /*  Appearance Settings (user-specific)                                     */
  /* ------------------------------------------------------------------------ */

  async getAppearance(user: SettingsUserContext) {
    const doc = await this.getOrCreateAppearance(user.userId);
    return this.ok('Appearance preferences fetched successfully', doc.toJSON());
  }

  async updateAppearance(
    user: SettingsUserContext,
    dto: UpdateAppearanceSettingsDto,
  ) {
    const uid = new Types.ObjectId(user.userId);
    const update: Record<string, any> = {};
    if (dto.theme !== undefined) update.theme = dto.theme;
    if (dto.language !== undefined) update.language = dto.language.trim();
    if (dto.density !== undefined) update.density = dto.density;
    if (dto.showQuickStatsBanner !== undefined) {
      update.showQuickStatsBanner = dto.showQuickStatsBanner;
    }
    if (dto.reducedMotion !== undefined) update.reducedMotion = dto.reducedMotion;
    if (dto.showSidebarLabels !== undefined) {
      update.showSidebarLabels = dto.showSidebarLabels;
    }
    if (dto.highContrastBorders !== undefined) {
      update.highContrastBorders = dto.highContrastBorders;
    }

    const updated = await this.appearanceModel
      .findOneAndUpdate(
        { userId: uid },
        { $set: update, $setOnInsert: { userId: uid } },
        { new: true, upsert: true, setDefaultsOnInsert: true },
      )
      .exec();

    return this.ok('Appearance preferences updated successfully', updated.toJSON());
  }

  /* ------------------------------------------------------------------------ */
  /*  Security & Sessions                                                     */
  /* ------------------------------------------------------------------------ */

  async getSecurityOverview(user: SettingsUserContext) {
    const uid = new Types.ObjectId(user.userId);
    const [userDoc, activity, sessionsCount] = await Promise.all([
      this.userModel.findById(uid).exec(),
      this.activityModel
        .find({ userId: uid })
        .sort({ createdAt: -1 })
        .limit(15)
        .exec(),
      this.sessionModel.countDocuments({ userId: uid, isRevoked: false }).exec(),
    ]);

    return this.ok('Security settings fetched successfully', {
      twoFactor: {
        enabled: Boolean(userDoc?.twoFactorEnabled),
        infrastructureReady: false,
        note: 'Two-factor authentication requires a TOTP/OTP provider integration before it can be activated.',
      },
      activeSessionsCount: sessionsCount,
      recentLoginActivity: activity.map((a) => ({
        id: a._id.toString(),
        device: a.device,
        browser: a.browser,
        location: a.location,
        ip: a.ip,
        status: a.status,
        createdAt: (a as any).createdAt,
      })),
    });
  }

  async listSessions(user: SettingsUserContext) {
    const uid = new Types.ObjectId(user.userId);
    const sessions = await this.sessionModel
      .find({ userId: uid, isRevoked: false })
      .sort({ lastActiveAt: -1 })
      .exec();

    return this.ok(
      'Active sessions fetched successfully',
      sessions.map((s) => ({
        id: s.sessionId,
        device: s.device,
        deviceType: s.deviceType,
        browser: `${s.browser} · ${s.location}`,
        location: s.location,
        ip: s.ip,
        lastActiveAt: s.lastActiveAt,
        isCurrent: Boolean(user.sessionId && s.sessionId === user.sessionId),
      })),
    );
  }

  async revokeSession(user: SettingsUserContext, sessionId: string) {
    const uid = new Types.ObjectId(user.userId);
    const session = await this.sessionModel
      .findOneAndUpdate(
        { userId: uid, sessionId, isRevoked: false },
        { $set: { isRevoked: true, revokedAt: new Date() } },
        { new: true },
      )
      .exec();
    if (!session) {
      throw new NotFoundException('Active session not found');
    }
    return this.ok('Session revoked successfully', { sessionId });
  }

  async logoutAllDevices(
    user: SettingsUserContext,
    req: Request,
    res: Response,
  ) {
    const uid = new Types.ObjectId(user.userId);
    const userDoc = await this.userModel.findById(uid).exec();
    if (!userDoc) throw new NotFoundException('User not found');

    const filter: Record<string, any> = { userId: uid, isRevoked: false };
    if (user.sessionId) {
      filter.sessionId = { $ne: user.sessionId };
    }

    const result = await this.sessionModel
      .updateMany(filter, {
        $set: { isRevoked: true, revokedAt: new Date() },
      })
      .exec();

    const updatedUser = await this.userModel
      .findByIdAndUpdate(
        uid,
        { $set: { tokenVersion: (userDoc.tokenVersion ?? 0) + 1 } },
        { new: true },
      )
      .exec();

    await this.authService.recordActivity(
      uid,
      LoginActivityStatus.SESSIONS_REVOKED,
      req,
    );

    const refreshed = updatedUser
      ? await this.authService.generateTokenCookie(
          updatedUser,
          res,
          req,
          user.sessionId,
        )
      : null;

    return this.ok('Signed out from all other devices successfully', {
      revokedCount: result.modifiedCount ?? 0,
      token: refreshed?.token,
    });
  }

  /* ------------------------------------------------------------------------ */
  /*  Help & Support Tickets                                                  */
  /* ------------------------------------------------------------------------ */

  async createSupportTicket(
    user: SettingsUserContext,
    dto: CreateSupportTicketDto,
  ) {
    const pg = await this.resolveOwnerPg(user);
    const ticket = await this.supportModel.create({
      pgId: pg?._id,
      userId: new Types.ObjectId(user.userId),
      subject: dto.subject.trim(),
      description: dto.description.trim(),
      category: dto.category.trim(),
      priority: dto.priority ?? SupportPriority.MEDIUM,
      status: SupportStatus.OPEN,
    });
    return this.ok('Support request submitted successfully', ticket.toJSON());
  }

  async listSupportTickets(user: SettingsUserContext) {
    const filter: Record<string, any> =
      user.role === Role.SUPER_ADMIN
        ? {}
        : { userId: new Types.ObjectId(user.userId) };
    const tickets = await this.supportModel
      .find(filter)
      .sort({ createdAt: -1 })
      .limit(50)
      .exec();
    return this.ok(
      'Support requests fetched successfully',
      tickets.map((t) => t.toJSON()),
    );
  }

  async getSupportTicket(user: SettingsUserContext, id: string) {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid support ticket ID');
    }
    const filter: Record<string, any> = { _id: new Types.ObjectId(id) };
    if (user.role !== Role.SUPER_ADMIN) {
      filter.userId = new Types.ObjectId(user.userId);
    }
    const ticket = await this.supportModel.findOne(filter).exec();
    if (!ticket) {
      throw new NotFoundException('Support request not found');
    }
    return this.ok('Support request fetched successfully', ticket.toJSON());
  }

  async updateSupportTicketStatus(
    user: SettingsUserContext,
    id: string,
    dto: UpdateSupportTicketStatusDto,
  ) {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid support ticket ID');
    }
    const updated = await this.supportModel
      .findByIdAndUpdate(
        id,
        {
          $set: {
            status: dto.status,
            ...(dto.status === SupportStatus.RESOLVED ||
            dto.status === SupportStatus.CLOSED
              ? { resolvedBy: new Types.ObjectId(user.userId) }
              : {}),
          },
        },
        { new: true },
      )
      .exec();
    if (!updated) {
      throw new NotFoundException('Support request not found');
    }
    return this.ok(
      'Support request status updated successfully',
      updated.toJSON(),
    );
  }
}
