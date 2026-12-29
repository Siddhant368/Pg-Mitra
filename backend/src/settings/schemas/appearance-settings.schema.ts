import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type AppearanceSettingsDocument = AppearanceSettings & Document;

export enum ThemePreference {
  LIGHT = 'light',
  DARK = 'dark',
  SYSTEM = 'system',
}

export enum DensityPreference {
  COMFORTABLE = 'comfortable',
  COMPACT = 'compact',
}

@Schema({
  timestamps: true,
  collection: 'appearance_settings',
  toJSON: {
    transform: (_doc, ret: any) => {
      ret.id = ret._id?.toString();
      ret.userId = ret.userId?.toString();
      delete ret.__v;
      return ret;
    },
  },
})
export class AppearanceSettings {
  @Prop({
    type: Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true,
    index: true,
  })
  userId: Types.ObjectId;

  @Prop({
    type: String,
    enum: Object.values(ThemePreference),
    default: ThemePreference.LIGHT,
  })
  theme: ThemePreference;

  @Prop({ trim: true, default: 'English (India)' })
  language: string;

  @Prop({
    type: String,
    enum: Object.values(DensityPreference),
    default: DensityPreference.COMFORTABLE,
  })
  density: DensityPreference;

  @Prop({ default: true })
  showQuickStatsBanner: boolean;

  @Prop({ default: false })
  reducedMotion: boolean;

  @Prop({ default: true })
  showSidebarLabels: boolean;

  @Prop({ default: false })
  highContrastBorders: boolean;
}

export const AppearanceSettingsSchema =
  SchemaFactory.createForClass(AppearanceSettings);
