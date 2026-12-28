import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type RentRecordDocument = RentRecord & Document;

export enum RentPaymentStatus {
  PAID = 'PAID',
  PENDING = 'PENDING',
  OVERDUE = 'OVERDUE',
  PARTIALLY_PAID = 'PARTIALLY_PAID',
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
      if (ret.roomId instanceof Types.ObjectId) {
        ret.roomId = ret.roomId.toString();
      }
      delete ret.__v;
      return ret;
    },
  },
})
export class RentRecord {
  @Prop({ type: Types.ObjectId, ref: 'Pg', required: true, index: true })
  pgId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Student', required: true, index: true })
  studentId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Room', required: false, default: null, index: true })
  roomId?: Types.ObjectId | null;

  @Prop({ trim: true, unique: true, sparse: true })
  billNumber?: string;

  @Prop({ required: true, min: 1, max: 12 })
  billingMonth: number;

  @Prop({ required: true, min: 2000 })
  billingYear: number;

  // All monetary fields are stored as integer paise to avoid floating-point drift.
  @Prop({ required: true, min: 0 })
  monthlyRent: number;

  @Prop({ required: true, min: 0, default: 0 })
  electricityCharges: number;

  @Prop({ required: true, min: 0, default: 0 })
  maintenanceCharges: number;

  // Extra / miscellaneous charges (kept as additionalCharges for backwards compatibility).
  @Prop({ required: true, min: 0, default: 0 })
  additionalCharges: number;

  @Prop({ required: true, min: 0, default: 0 })
  discount: number;

  @Prop({ required: true, min: 0 })
  totalAmount: number;

  @Prop({ required: true, min: 0, default: 0 })
  amountPaid: number;

  @Prop({ required: true, min: 0 })
  remainingAmount: number;

  @Prop({ required: true, type: Date })
  dueDate: Date;

  @Prop({
    type: String,
    enum: Object.values(RentPaymentStatus),
    required: true,
    default: RentPaymentStatus.PENDING,
    index: true,
  })
  paymentStatus: RentPaymentStatus;

  @Prop({ trim: true, maxlength: 500 })
  notes?: string;

  @Prop({ type: Types.ObjectId, ref: 'User', required: false })
  generatedBy?: Types.ObjectId;
}

export const RentRecordSchema = SchemaFactory.createForClass(RentRecord);

// Strictly prevent duplicate bills for the same PG + resident + billing month + billing year.
RentRecordSchema.index(
  { pgId: 1, studentId: 1, billingMonth: 1, billingYear: 1 },
  { unique: true },
);
RentRecordSchema.index({ pgId: 1, billingYear: 1, billingMonth: 1 });
RentRecordSchema.index({ pgId: 1, paymentStatus: 1, dueDate: 1 });
RentRecordSchema.index({ pgId: 1, dueDate: 1 });
