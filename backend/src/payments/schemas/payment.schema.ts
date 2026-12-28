import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type PaymentDocument = Payment & Document;

export enum PaymentMethod {
  CASH = 'CASH',
  UPI = 'UPI',
  BANK_TRANSFER = 'BANK_TRANSFER',
  ONLINE = 'ONLINE',
  CARD = 'CARD',
  OTHER = 'OTHER',
}

export enum PaymentTransactionStatus {
  SUCCESS = 'SUCCESS',
  PENDING = 'PENDING',
  FAILED = 'FAILED',
  REFUNDED = 'REFUNDED',
}

@Schema({
  timestamps: true,
  toJSON: {
    transform: (_doc, ret: any) => {
      ret.id = ret._id?.toString();
      if (ret.pgId instanceof Types.ObjectId) ret.pgId = ret.pgId.toString();
      if (ret.studentId instanceof Types.ObjectId) {
        ret.studentId = ret.studentId.toString();
      }
      if (ret.rentRecordId instanceof Types.ObjectId) {
        ret.rentRecordId = ret.rentRecordId.toString();
      }
      if (ret.recordedBy instanceof Types.ObjectId) {
        ret.recordedBy = ret.recordedBy.toString();
      }
      delete ret.__v;
      return ret;
    },
  },
})
export class Payment {
  @Prop({ type: Types.ObjectId, ref: 'Pg', required: true, index: true })
  pgId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Student', required: true, index: true })
  studentId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'RentRecord', required: true, index: true })
  rentRecordId: Types.ObjectId;

  @Prop({ required: true, unique: true, trim: true })
  transactionId: string;

  @Prop({ trim: true, unique: true, sparse: true })
  receiptNumber?: string;

  // Stored as integer paise to avoid floating-point financial calculations.
  @Prop({ required: true, min: 1 })
  amount: number;

  @Prop({ type: String, enum: Object.values(PaymentMethod), required: true })
  paymentMethod: PaymentMethod;

  @Prop({ required: true, type: Date })
  paymentDate: Date;

  @Prop({ trim: true })
  referenceNumber?: string;

  @Prop({ trim: true, maxlength: 500 })
  notes?: string;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  recordedBy: Types.ObjectId;

  @Prop({
    type: String,
    enum: Object.values(PaymentTransactionStatus),
    required: true,
    default: PaymentTransactionStatus.SUCCESS,
  })
  paymentStatus: PaymentTransactionStatus;

  @Prop({ trim: true })
  idempotencyKey?: string;
}

export const PaymentSchema = SchemaFactory.createForClass(Payment);

PaymentSchema.index({ pgId: 1, paymentDate: -1 });
PaymentSchema.index({ studentId: 1, paymentDate: -1 });
PaymentSchema.index({ rentRecordId: 1, paymentDate: -1 });
PaymentSchema.index(
  { idempotencyKey: 1 },
  { unique: true, sparse: true },
);
// Prevent duplicate non-empty transaction references within the same PG.
PaymentSchema.index(
  { pgId: 1, referenceNumber: 1 },
  {
    unique: true,
    partialFilterExpression: { referenceNumber: { $type: 'string', $gt: '' } },
  },
);
