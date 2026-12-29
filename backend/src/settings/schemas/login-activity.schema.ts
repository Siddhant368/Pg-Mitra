import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type LoginActivityDocument = LoginActivity & Document;

export enum LoginActivityStatus {
  SUCCESS = 'Success',
  FAILED = 'Failed',
  PASSWORD_CHANGED = 'Password Changed',
  SESSIONS_REVOKED = 'Sessions Revoked',
}

@Schema({
  timestamps: true,
  collection: 'login_activities',
  toJSON: {
    transform: (_doc, ret: any) => {
      ret.id = ret._id?.toString();
      ret.userId = ret.userId?.toString();
      delete ret.__v;
      return ret;
    },
  },
})
export class LoginActivity {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  userId: Types.ObjectId;

  @Prop({ required: true, trim: true })
  device: string;

  @Prop({ required: true, trim: true })
  browser: string;

  @Prop({ trim: true, default: 'Unknown IP' })
  ip: string;

  @Prop({ trim: true, default: 'India' })
  location: string;

  @Prop({
    type: String,
    enum: Object.values(LoginActivityStatus),
    required: true,
    default: LoginActivityStatus.SUCCESS,
  })
  status: LoginActivityStatus;
}

export const LoginActivitySchema = SchemaFactory.createForClass(LoginActivity);
LoginActivitySchema.index({ userId: 1, createdAt: -1 });
