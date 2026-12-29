import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import { LateFeeType } from '../schemas/payment-settings.schema.js';

export class UpdatePaymentSettingsDto {
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  defaultMonthlyRent?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(28)
  defaultDueDay?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(30)
  gracePeriodDays?: number;

  @IsOptional()
  @IsString()
  @MaxLength(10)
  currency?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  invoicePrefix?: string;

  @IsOptional()
  @IsBoolean()
  enableOnlinePayments?: boolean;

  @IsOptional()
  @IsBoolean()
  enableCashPayments?: boolean;

  @IsOptional()
  @IsBoolean()
  enableUpiPayments?: boolean;

  @IsOptional()
  @IsBoolean()
  enableAutomaticBillGeneration?: boolean;

  @IsOptional()
  @IsBoolean()
  enablePaymentReminders?: boolean;

  @IsOptional()
  @IsBoolean()
  lateFeeEnabled?: boolean;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  lateFeeAmount?: number;

  @IsOptional()
  @IsEnum(LateFeeType)
  lateFeeType?: LateFeeType;
}
