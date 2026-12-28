import { IsEnum, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class DuesQueryDto {
  @IsOptional()
  @IsString()
  pgId?: string;

  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsString()
  roomNumber?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(12)
  month?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(2000)
  @Max(2100)
  year?: number;

  @IsOptional()
  @IsEnum(['PAID', 'PARTIALLY_PAID', 'UNPAID', 'PENDING', 'OVERDUE'])
  status?: 'PAID' | 'PARTIALLY_PAID' | 'UNPAID' | 'PENDING' | 'OVERDUE';

  @IsOptional()
  @IsString()
  from?: string;

  @IsOptional()
  @IsString()
  to?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 20;

  @IsOptional()
  @IsEnum([
    'remainingAmount',
    'totalAmount',
    'amountPaid',
    'dueDate',
    'createdAt',
  ])
  sortBy?:
    | 'remainingAmount'
    | 'totalAmount'
    | 'amountPaid'
    | 'dueDate'
    | 'createdAt' = 'dueDate';

  @IsOptional()
  @IsEnum(['asc', 'desc'])
  sortOrder?: 'asc' | 'desc' = 'desc';
}
