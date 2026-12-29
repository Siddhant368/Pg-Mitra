import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type UserDocument = User & Document;

export enum Role {
  SUPER_ADMIN = 'SUPER_ADMIN',
  OWNER = 'OWNER',
  STAFF = 'STAFF',
}

export enum StaffRole {
  PROPERTY_MANAGER = 'Property Manager',
  WARDEN = 'Warden',
  ACCOUNTANT = 'Accountant',
  FRONT_DESK = 'Front Desk',
}

export enum StaffPermission {
  VIEW_STUDENTS = 'view_students',
  MANAGE_STUDENTS = 'manage_students',
  VIEW_PAYMENTS = 'view_payments',
  UPDATE_PAYMENT_STATUS = 'update_payment_status',
  MANAGE_ROOMS = 'manage_rooms',
  MANAGE_NOTIFICATIONS = 'manage_notifications',
}

export enum StaffStatus {
  ACTIVE = 'Active',
  INVITED = 'Invited',
  INACTIVE = 'Inactive',
}

@Schema({ timestamps: true })
export class User {
  @Prop({ required: true, trim: true })
  name: string;

  @Prop({ required: true, unique: true, lowercase: true, trim: true })
  email: string;

  @Prop({ required: true })
  password?: string; // Optional because we omit it in results

  @Prop({ type: String, enum: Role, default: Role.OWNER })
  role: Role;

  @Prop({ default: true })
  isActive: boolean;

  @Prop({ trim: true })
  phone?: string;

  @Prop({ trim: true, maxlength: 120 })
  designation?: string;

  @Prop({ trim: true })
  avatarUrl?: string;

  // Incremented on password change / logout-all-devices to invalidate old JWTs
  @Prop({ default: 0 })
  tokenVersion?: number;

  // 2FA foundation fields (actual TOTP/OTP provider not yet integrated)
  @Prop({ default: false })
  twoFactorEnabled?: boolean;

  @Prop({ trim: true })
  twoFactorMethod?: string;

  // Staff-specific fields (only used when role === Role.STAFF)
  @Prop({ type: Types.ObjectId, ref: 'Pg', index: true })
  assignedPgId?: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', index: true })
  ownerId?: Types.ObjectId;

  @Prop({ type: String, enum: Object.values(StaffRole) })
  staffRole?: StaffRole;

  @Prop({
    type: [String],
    enum: Object.values(StaffPermission),
    default: undefined,
  })
  permissions?: StaffPermission[];

  @Prop({ type: String, enum: Object.values(StaffStatus) })
  staffStatus?: StaffStatus;

  @Prop()
  passwordResetTokenHash?: string;

  @Prop()
  passwordResetExpires?: Date;
}

export const UserSchema = SchemaFactory.createForClass(User);

UserSchema.index({ assignedPgId: 1, role: 1 });

// Ensure sensitive data is not returned by default
UserSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  delete obj.passwordResetTokenHash;
  delete obj.passwordResetExpires;
  delete obj.tokenVersion;
  return obj;
};
