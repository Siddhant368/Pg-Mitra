import { Injectable } from '@nestjs/common';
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

  async getSettings(user: AuthUserContext, suppliedPgId?: string) {
    const pgId = await this.core.resolveAuthorizedPrimaryPgId(
      user,
      suppliedPgId,
    );
    let settings = await this.settingsModel.findOne({ pgId }).exec();
    if (!settings) {
      settings = await this.settingsModel.create({
        pgId,
        defaultDueDay: 5,
        currency: 'INR',
        invoicePrefix: 'PGM-BILL',
        enableAutomaticBillGeneration: false,
        enablePaymentReminders: true,
        lateFeeEnabled: false,
        lateFeeAmount: 0,
        lateFeeType: LateFeeType.FIXED,
        updatedBy: new Types.ObjectId(user.userId),
      });
    }
    return this.core.success(
      'Payment settings fetched successfully',
      settings.toJSON(),
    );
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

    const update: Record<string, any> = {
      updatedBy: new Types.ObjectId(user.userId),
    };
    if (dto.defaultDueDay !== undefined) update.defaultDueDay = dto.defaultDueDay;
    if (dto.currency !== undefined) update.currency = dto.currency.trim().toUpperCase();
    if (dto.invoicePrefix !== undefined) {
      update.invoicePrefix = dto.invoicePrefix.trim().toUpperCase() || 'PGM-BILL';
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
        { new: true, upsert: true, setDefaultsOnInsert: true },
      )
      .exec();

    return this.core.success(
      'Payment settings updated successfully',
      updated.toJSON(),
    );
  }
}
