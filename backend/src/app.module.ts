import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { ThrottlerModule } from '@nestjs/throttler';
import { AuthModule } from './auth/auth.module.js';
import { UsersModule } from './users/users.module.js';
import { DemoRequestsModule } from './demo-requests/demo-requests.module.js';
import { OwnerModule } from './owner/owner.module.js';
import { PgsModule } from './pgs/pgs.module.js';
import { RoomsModule } from './rooms/rooms.module.js';
import { StudentsModule } from './students/students.module.js';
import { PaymentsModule } from './payments/payments.module.js';
import { SettingsModule } from './settings/settings.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    MongooseModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        uri: configService.getOrThrow<string>('MONGODB_URI'),
      }),
      inject: [ConfigService],
    }),
    ThrottlerModule.forRoot([{
      ttl: 60000,
      limit: 60,
    }]),
    AuthModule,
    UsersModule,
    DemoRequestsModule,
    OwnerModule,
    PgsModule,
    RoomsModule,
    StudentsModule,
    PaymentsModule,
    SettingsModule,
  ],
})
export class AppModule {}