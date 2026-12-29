import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type AuthSessionDocument = AuthSession & Document;

@Schema({
  timestamps: true,
  collection: 'auth_sessions',
  toJSON: {
    transform: (_doc, ret: any) => {
      ret.id = ret._id?.toString();
      ret.userId = ret.userId?.toString();
      delete ret.__v;
      return ret;
    },
  },
})
export class AuthSession {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  userId: Types.ObjectId;

  @Prop({ required: true, unique: true, index: true })
  sessionId: string;

  @Prop({ required: true, trim: true })
  device: string;

  @Prop({
    type: String,
    enum: ['desktop', 'mobile', 'tablet'],
    default: 'desktop',
  })
  deviceType: 'desktop' | 'mobile' | 'tablet';

  @Prop({ required: true, trim: true })
  browser: string;

  @Prop({ trim: true, default: 'Unknown IP' })
  ip: string;

  @Prop({ trim: true, default: 'India' })
  location: string;

  @Prop({ type: Date, default: () => new Date() })
  lastActiveAt: Date;

  @Prop({ default: false, index: true })
  isRevoked: boolean;

  @Prop({ type: Date })
  revokedAt?: Date;
}

export const AuthSessionSchema = SchemaFactory.createForClass(AuthSession);
AuthSessionSchema.index({ userId: 1, isRevoked: 1, lastActiveAt: -1 });
