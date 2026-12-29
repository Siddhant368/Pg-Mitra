import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type NotificationSettingsDocument = NotificationSettings & Document;

@Schema({
  timestamps: true,
  collection: 'notification_settings',
  toJSON: {
    transform: (_doc, ret: any) => {
      ret.id = ret._id?.toString();
      ret.pgId = ret.pgId?.toString();
      ret.updatedBy = ret.updatedBy?.toString();
      delete ret.__v;
      return ret;
    },
  },
})
export class NotificationSettings {
  @Prop({
    type: Types.ObjectId,
    ref: 'Pg',
    required: true,
    unique: true,
    index: true,
  })
  pgId: Types.ObjectId;

  @Prop({ default: true })
  paymentDueReminders: boolean;

  @Prop({ default: true })
  overduePaymentAlerts: boolean;

  @Prop({ default: true })
  successfulPaymentNotifications: boolean;

  @Prop({ default: true })
  newStudentRegistrationAlerts: boolean;

  @Prop({ default: true })
  studentLeaveRequestNotifications: boolean;

  @Prop({ default: true })
  generalAnnouncements: boolean;

  @Prop({ default: true })
  emailNotifications: boolean;

  @Prop({ default: true })
  whatsappNotifications: boolean;

  @Prop({ default: true })
  inAppNotifications: boolean;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  updatedBy?: Types.ObjectId;
}

export const NotificationSettingsSchema =
  SchemaFactory.createForClass(NotificationSettings);
