import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthModule } from '../auth/auth.module.js';
import { PaymentsModule } from '../payments/payments.module.js';
import { Pg, PgSchema } from '../pgs/schemas/pg.schema.js';
import { Room, RoomSchema } from '../rooms/schemas/room.schema.js';
import { User, UserSchema } from '../users/user.schema.js';
import {
  AdminSettings,
  AdminSettingsSchema,
} from './schemas/admin-settings.schema.js';
import {
  NotificationSettings,
  NotificationSettingsSchema,
} from './schemas/notification-settings.schema.js';
import {
  AppearanceSettings,
  AppearanceSettingsSchema,
} from './schemas/appearance-settings.schema.js';
import {
  AuthSession,
  AuthSessionSchema,
} from './schemas/auth-session.schema.js';
import {
  LoginActivity,
  LoginActivitySchema,
} from './schemas/login-activity.schema.js';
import {
  SupportTicket,
  SupportTicketSchema,
} from './schemas/support-ticket.schema.js';
import { SettingsService } from './settings.service.js';
import { SettingsController } from './settings.controller.js';
import { AdminProfileController } from './profile.controller.js';

@Module({
  imports: [
    AuthModule,
    PaymentsModule,
    MongooseModule.forFeature([
      { name: Pg.name, schema: PgSchema },
      { name: Room.name, schema: RoomSchema },
      { name: User.name, schema: UserSchema },
      { name: AdminSettings.name, schema: AdminSettingsSchema },
      { name: NotificationSettings.name, schema: NotificationSettingsSchema },
      { name: AppearanceSettings.name, schema: AppearanceSettingsSchema },
      { name: AuthSession.name, schema: AuthSessionSchema },
      { name: LoginActivity.name, schema: LoginActivitySchema },
      { name: SupportTicket.name, schema: SupportTicketSchema },
    ]),
  ],
  controllers: [SettingsController, AdminProfileController],
  providers: [SettingsService],
  exports: [SettingsService],
})
export class SettingsModule {}
