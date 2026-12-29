import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type PgDocument = Pg & Document;

export enum PgType {
  BOYS = 'BOYS',
  GIRLS = 'GIRLS',
  COLIVING = 'COLIVING',
}

export interface PgRule {
  id: string;
  text: string;
  mandatory: boolean;
}

export interface PgImage {
  id: string;
  url: string;
  label: string;
  isCover?: boolean;
}

@Schema({
  timestamps: true,
  toJSON: {
    virtuals: true,
    transform: (_doc, ret: any) => {
      ret.id = ret._id.toString();
      delete ret.__v;
      return ret;
    },
  },
})
export class Pg {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  ownerId: Types.ObjectId;

  @Prop({ required: true, trim: true })
  name: string;

  @Prop({ trim: true })
  description: string;

  @Prop({ trim: true, lowercase: true })
  email?: string;

  @Prop({ trim: true })
  logoUrl?: string;

  @Prop({ required: true, trim: true })
  address: string;

  @Prop({ required: true, trim: true })
  city: string;

  @Prop({ required: true, trim: true })
  state: string;

  @Prop({ required: true, trim: true })
  pincode: string;

  @Prop({ required: true, trim: true })
  contactPhone: string;

  @Prop({ type: String, required: true, enum: Object.values(PgType) })
  type: PgType;

  @Prop({ min: 1, default: 1 })
  totalFloors?: number;

  @Prop({ required: true, min: 0 })
  totalRooms: number;

  @Prop({ required: true, min: 0 })
  totalBeds: number;

  @Prop({ trim: true })
  rentRange: string;

  @Prop({ type: [String], default: [] })
  amenities: string[];

  @Prop({ trim: true, default: '10:00' })
  checkInTime?: string;

  @Prop({ trim: true, default: '11:00' })
  checkOutTime?: string;

  @Prop({
    type: [
      {
        _id: false,
        id: { type: String, required: true },
        text: { type: String, required: true, trim: true },
        mandatory: { type: Boolean, default: true },
      },
    ],
    default: [],
  })
  rules?: PgRule[];

  @Prop({
    type: [
      {
        _id: false,
        id: { type: String, required: true },
        url: { type: String, required: true, trim: true },
        label: { type: String, required: true, trim: true },
        isCover: { type: Boolean, default: false },
      },
    ],
    default: [],
  })
  images?: PgImage[];

  @Prop({ type: Types.ObjectId, ref: 'User' })
  updatedBy?: Types.ObjectId;
}

export const PgSchema = SchemaFactory.createForClass(Pg);
