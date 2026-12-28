import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { PaymentsController } from './payments.controller.js';
import { RentBillController } from './controllers/rent-bill.controller.js';
import { PaymentReportController } from './controllers/payment-report.controller.js';
import { PaymentSettingsController } from './controllers/payment-settings.controller.js';
import { PaymentsService } from './payments.service.js';
import { PaymentsCoreService } from './services/payments-core.service.js';
import { RentBillService } from './services/rent-bill.service.js';
import { PaymentReportService } from './services/payment-report.service.js';
import { PaymentSettingsService } from './services/payment-settings.service.js';
import { RentRecord, RentRecordSchema } from './schemas/rent-record.schema.js';
import { Payment, PaymentSchema } from './schemas/payment.schema.js';
import { Counter, CounterSchema } from './schemas/counter.schema.js';
import {
  PaymentSettings,
  PaymentSettingsSchema,
} from './schemas/payment-settings.schema.js';
import { Pg, PgSchema } from '../pgs/schemas/pg.schema.js';
import { Student, StudentSchema } from '../students/schemas/student.schema.js';
import { Room, RoomSchema } from '../rooms/schemas/room.schema.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Pg.name, schema: PgSchema },
      { name: Student.name, schema: StudentSchema },
      { name: Room.name, schema: RoomSchema },
      { name: RentRecord.name, schema: RentRecordSchema },
      { name: Payment.name, schema: PaymentSchema },
      { name: Counter.name, schema: CounterSchema },
      { name: PaymentSettings.name, schema: PaymentSettingsSchema },
    ]),
  ],
  controllers: [
    PaymentsController,
    RentBillController,
    PaymentReportController,
    PaymentSettingsController,
  ],
  providers: [
    PaymentsCoreService,
    PaymentsService,
    RentBillService,
    PaymentReportService,
    PaymentSettingsService,
  ],
  exports: [
    PaymentsCoreService,
    PaymentsService,
    RentBillService,
    PaymentReportService,
    PaymentSettingsService,
  ],
})
export class PaymentsModule {}
