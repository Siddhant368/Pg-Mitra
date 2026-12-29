import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  LateFeeType,
  PaymentSettings,
  PaymentSettingsDocument,
} from '../schemas/payment-settings.schema.js';
import { UpdatePaymentSettingsDto } from '../dto/payment-settings.dto.js';
import {
  AuthUserContext,
  PaymentsCoreService,
} from './payments-core.service.js';

@Injectable()
export class PaymentSettingsService {
  constructor(
    private readonly core: PaymentsCoreService,
    @InjectModel(PaymentSettings.name)
    private readonly settingsModel: Model<PaymentSettingsDocument>,
  ) {}

  async getOrCreateForPg(pgId: Types.ObjectId, userId: string) {
    let settings = await this.settingsModel.findOne({ pgId }).exec();
    if (!settings) {
      settings = await this.settingsModel
        .findOneAndUpdate(
          { pgId },
          {
            $setOnInsert: {
              pgId,
              defaultMonthlyRent: 8500,
              defaultDueDay: 5,
              gracePeriodDays: 3,
              currency: 'INR',
              invoicePrefix: 'PGM-BILL',
              enableOnlinePayments: true,
              enableCashPayments: true,
              enableUpiPayments: true,
              enableAutomaticBillGeneration: false,
              enablePaymentReminders: true,
              lateFeeEnabled: false,
              lateFeeAmount: 0,
              lateFeeType: LateFeeType.FIXED,
              updatedBy: new Types.ObjectId(userId),
            },
          },
          { new: true, upsert: true, setDefaultsOnInsert: true },
        )
        .exec();
    }
    return settings;
  }

  async getSettings(user: AuthUserContext, suppliedPgId?: string) {
    const pgId = await this.core.resolveAuthorizedPrimaryPgId(
      user,
      suppliedPgId,
    );
    const settings = await this.getOrCreateForPg(pgId, user.userId);
    return this.core.success(
      'Payment settings fetched successfully',
      settings.toJSON(),
    );
  }

  async updateForPg(
    pgId: Types.ObjectId,
    userId: string,
    dto: UpdatePaymentSettingsDto,
  ) {
    const existing = await this.getOrCreateForPg(pgId, userId);

    const nextOnline =
      dto.enableOnlinePayments ?? existing.enableOnlinePayments ?? true;
    const nextCash =
      dto.enableCashPayments ?? existing.enableCashPayments ?? true;
    const nextUpi = dto.enableUpiPayments ?? existing.enableUpiPayments ?? true;

    if (!nextOnline && !nextCash && !nextUpi) {
      throw new BadRequestException(
        'At least one payment method (Online, Cash, or UPI) must remain enabled.',
      );
    }

    const update: Record<string, any> = {
      updatedBy: new Types.ObjectId(userId),
    };
    if (dto.defaultMonthlyRent !== undefined) {
      update.defaultMonthlyRent = dto.defaultMonthlyRent;
    }
    if (dto.defaultDueDay !== undefined) update.defaultDueDay = dto.defaultDueDay;
    if (dto.gracePeriodDays !== undefined) {
      update.gracePeriodDays = dto.gracePeriodDays;
    }
    if (dto.currency !== undefined) {
      update.currency = dto.currency.trim().toUpperCase();
    }
    if (dto.invoicePrefix !== undefined) {
      update.invoicePrefix = dto.invoicePrefix.trim().toUpperCase() || 'PGM-BILL';
    }
    if (dto.enableOnlinePayments !== undefined) {
      update.enableOnlinePayments = dto.enableOnlinePayments;
    }
    if (dto.enableCashPayments !== undefined) {
      update.enableCashPayments = dto.enableCashPayments;
    }
    if (dto.enableUpiPayments !== undefined) {
      update.enableUpiPayments = dto.enableUpiPayments;
    }
    if (dto.enableAutomaticBillGeneration !== undefined) {
      update.enableAutomaticBillGeneration = dto.enableAutomaticBillGeneration;
    }
    if (dto.enablePaymentReminders !== undefined) {
      update.enablePaymentReminders = dto.enablePaymentReminders;
    }
    if (dto.lateFeeEnabled !== undefined) {
      update.lateFeeEnabled = dto.lateFeeEnabled;
    }
    if (dto.lateFeeAmount !== undefined) {
      update.lateFeeAmount = dto.lateFeeAmount;
    }
    if (dto.lateFeeType !== undefined) {
      update.lateFeeType = dto.lateFeeType;
    }

    const updated = await this.settingsModel
      .findOneAndUpdate(
        { pgId },
        { $set: update },
        { new: true, upsert: true, setDefaultsOnInsert: true, runValidators: true },
      )
      .exec();

    return updated;
  }

  async updateSettings(
    user: AuthUserContext,
    dto: UpdatePaymentSettingsDto,
    suppliedPgId?: string,
  ) {
    const pgId = await this.core.resolveAuthorizedPrimaryPgId(
      user,
      suppliedPgId,
    );
    const updated = await this.updateForPg(pgId, user.userId, dto);
    return this.core.success(
      'Payment settings updated successfully',
      updated.toJSON(),
    );
  }
}
