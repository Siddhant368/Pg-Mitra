import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type SupportTicketDocument = SupportTicket & Document;

export enum SupportPriority {
  LOW = 'Low',
  MEDIUM = 'Medium',
  HIGH = 'High',
}

export enum SupportStatus {
  OPEN = 'Open',
  IN_PROGRESS = 'In Progress',
  RESOLVED = 'Resolved',
  CLOSED = 'Closed',
}

@Schema({
  timestamps: true,
  collection: 'support_tickets',
  toJSON: {
    transform: (_doc, ret: any) => {
      ret.id = ret._id?.toString();
      ret.pgId = ret.pgId?.toString();
      ret.userId = ret.userId?.toString();
      ret.resolvedBy = ret.resolvedBy?.toString();
      delete ret.__v;
      return ret;
    },
  },
})
export class SupportTicket {
  @Prop({ type: Types.ObjectId, ref: 'Pg', required: false, index: true })
  pgId?: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  userId: Types.ObjectId;

  @Prop({ required: true, trim: true, maxlength: 160 })
  subject: string;

  @Prop({ required: true, trim: true, maxlength: 3000 })
  description: string;

  @Prop({ required: true, trim: true, maxlength: 80 })
  category: string;

  @Prop({
    type: String,
    enum: Object.values(SupportPriority),
    default: SupportPriority.MEDIUM,
  })
  priority: SupportPriority;

  @Prop({
    type: String,
    enum: Object.values(SupportStatus),
    default: SupportStatus.OPEN,
    index: true,
  })
  status: SupportStatus;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  resolvedBy?: Types.ObjectId;
}

export const SupportTicketSchema = SchemaFactory.createForClass(SupportTicket);
SupportTicketSchema.index({ pgId: 1, createdAt: -1 });
SupportTicketSchema.index({ userId: 1, createdAt: -1 });
