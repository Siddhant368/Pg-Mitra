import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type PaymentSettingsDocument = PaymentSettings & Document;

export enum LateFeeType {
  FIXED = 'FIXED',
  PERCENTAGE = 'PERCENTAGE',
}

@Schema({
  timestamps: true,
  collection: 'payment_settings',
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
export class PaymentSettings {
  @Prop({
    type: Types.ObjectId,
    ref: 'Pg',
    required: true,
    unique: true,
    index: true,
  })
  pgId: Types.ObjectId;

  @Prop({ required: true, min: 0, default: 8500 })
  defaultMonthlyRent: number;

  @Prop({ required: true, min: 1, max: 28, default: 5 })
  defaultDueDay: number;

  @Prop({ required: true, min: 0, max: 30, default: 3 })
  gracePeriodDays: number;

  @Prop({ required: true, trim: true, uppercase: true, default: 'INR' })
  currency: string;

  @Prop({
    required: true,
    trim: true,
    uppercase: true,
    maxlength: 20,
    default: 'PGM-BILL',
  })
  invoicePrefix: string;

  @Prop({ required: true, default: true })
  enableOnlinePayments: boolean;

  @Prop({ required: true, default: true })
  enableCashPayments: boolean;

  @Prop({ required: true, default: true })
  enableUpiPayments: boolean;

  @Prop({ required: true, default: false })
  enableAutomaticBillGeneration: boolean;

  @Prop({ required: true, default: true })
  enablePaymentReminders: boolean;

  @Prop({ required: true, default: false })
  lateFeeEnabled: boolean;

  @Prop({ required: true, min: 0, default: 0 })
  lateFeeAmount: number;

  @Prop({
    type: String,
    enum: Object.values(LateFeeType),
    required: true,
    default: LateFeeType.FIXED,
  })
  lateFeeType: LateFeeType;

  @Prop({ type: Types.ObjectId, ref: 'User', required: false })
  updatedBy?: Types.ObjectId;
}

export const PaymentSettingsSchema =
  SchemaFactory.createForClass(PaymentSettings);
