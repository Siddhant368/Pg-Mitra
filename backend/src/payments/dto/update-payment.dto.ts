import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { PaymentTransactionStatus } from '../schemas/payment.schema.js';

export class UpdatePaymentDto {
  @IsOptional()
  @IsEnum(PaymentTransactionStatus)
  paymentStatus?: PaymentTransactionStatus;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  referenceNumber?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;
}
