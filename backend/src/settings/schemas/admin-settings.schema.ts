import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type AdminSettingsDocument = AdminSettings & Document;

@Schema({
  timestamps: true,
  collection: 'admin_settings',
  toJSON: {
    transform: (_doc, ret: any) => {
      ret.id = ret._id?.toString();
      ret.pgId = ret.pgId?.toString();
      ret.ownerId = ret.ownerId?.toString();
      ret.updatedBy = ret.updatedBy?.toString();
      delete ret.__v;
      return ret;
    },
  },
})
export class AdminSettings {
  @Prop({
    type: Types.ObjectId,
    ref: 'Pg',
    required: true,
    unique: true,
    index: true,
  })
  pgId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  ownerId: Types.ObjectId;

  @Prop({ type: Date })
  lastGeneralUpdatedAt?: Date;

  @Prop({ type: Date })
  lastPropertyUpdatedAt?: Date;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  updatedBy?: Types.ObjectId;
}

export const AdminSettingsSchema = SchemaFactory.createForClass(AdminSettings);
