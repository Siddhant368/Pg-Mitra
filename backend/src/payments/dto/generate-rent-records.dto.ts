import {
  IsArray,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsDateString,
  Max,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';

export class GenerateRentRecordsDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(12)
  billingMonth: number;

  @Type(() => Number)
  @IsInt()
  @Min(2000)
  @Max(2100)
  billingYear: number;

  @IsOptional()
  @IsDateString()
  dueDate?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  studentIds?: string[];

  @IsOptional()
  @IsNumber()
  @Min(0)
  additionalCharges?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  discount?: number;
}
