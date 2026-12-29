import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsEmail,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { PgType } from '../../pgs/schemas/pg.schema.js';
import {
  StaffPermission,
  StaffRole,
  StaffStatus,
} from '../../users/user.schema.js';
import {
  DensityPreference,
  ThemePreference,
} from '../schemas/appearance-settings.schema.js';
import {
  SupportPriority,
  SupportStatus,
} from '../schemas/support-ticket.schema.js';

export class UpdateGeneralSettingsDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  pgName?: string;

  @IsOptional()
  @IsEnum(PgType)
  pgType?: PgType;

  @IsOptional()
  @IsString()
  @Matches(/^\d{10}$/, { message: 'Contact number must be 10 digits' })
  contactNumber?: string;

  @IsOptional()
  @IsEmail({}, { message: 'Enter a valid email address' })
  emailAddress?: string;

  @IsOptional()
  @IsString()
  @MinLength(4)
  @MaxLength(250)
  address?: string;

  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  city?: string;

  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  state?: string;

  @IsOptional()
  @IsString()
  @Matches(/^\d{6}$/, { message: 'PIN code must be exactly 6 digits' })
  pinCode?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2_000_000)
  logoUrl?: string | null;
}

export class PgRuleDto {
  @IsString()
  @MinLength(1)
  @MaxLength(60)
  id: string;

  @IsString()
  @MinLength(2)
  @MaxLength(300)
  text: string;

  @IsBoolean()
  mandatory: boolean;
}

export class PgImageDto {
  @IsString()
  @MinLength(1)
  @MaxLength(60)
  id: string;

  @IsString()
  @MinLength(1)
  @MaxLength(2_500_000)
  url: string;

  @IsString()
  @MinLength(1)
  @MaxLength(80)
  label: string;

  @IsOptional()
  @IsBoolean()
  isCover?: boolean;
}

export class UpdatePropertySettingsDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(140)
  propertyName?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  totalFloors?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(2000)
  totalRooms?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(10000)
  totalBeds?: number;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(40)
  @IsString({ each: true })
  facilities?: string[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => PgRuleDto)
  rules?: PgRuleDto[];

  @IsOptional()
  @IsString()
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/, {
    message: 'Check-in time must be HH:MM (24-hour format)',
  })
  checkInTime?: string;

  @IsOptional()
  @IsString()
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/, {
    message: 'Check-out time must be HH:MM (24-hour format)',
  })
  checkOutTime?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  @Type(() => PgImageDto)
  images?: PgImageDto[];
}

export class UpdateAdminProfileDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name?: string;

  @IsOptional()
  @IsEmail({}, { message: 'Enter a valid email address' })
  email?: string;

  @IsOptional()
  @IsString()
  @Matches(/^\d{10}$/, { message: 'Mobile number must be 10 digits' })
  phone?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  designation?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2_500_000)
  avatarUrl?: string | null;
}

export class AdminChangePasswordDto {
  @IsString()
  @MinLength(1, { message: 'Current password is required' })
  currentPassword: string;

  @IsString()
  @MinLength(8, { message: 'New password must be at least 8 characters' })
  @MaxLength(128)
  newPassword: string;
}

export class UpdateNotificationSettingsDto {
  @IsOptional()
  @IsBoolean()
  paymentDueReminders?: boolean;

  @IsOptional()
  @IsBoolean()
  overduePaymentAlerts?: boolean;

  @IsOptional()
  @IsBoolean()
  successfulPaymentNotifications?: boolean;

  @IsOptional()
  @IsBoolean()
  newStudentRegistrationAlerts?: boolean;

  @IsOptional()
  @IsBoolean()
  studentLeaveRequestNotifications?: boolean;

  @IsOptional()
  @IsBoolean()
  generalAnnouncements?: boolean;

  @IsOptional()
  @IsBoolean()
  emailNotifications?: boolean;

  @IsOptional()
  @IsBoolean()
  whatsappNotifications?: boolean;

  @IsOptional()
  @IsBoolean()
  inAppNotifications?: boolean;
}

export class CreateStaffDto {
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name: string;

  @IsEmail({}, { message: 'Enter a valid email address' })
  email: string;

  @IsString()
  @Matches(/^\d{10}$/, { message: 'Phone number must be 10 digits' })
  phone: string;

  @IsEnum(StaffRole)
  role: StaffRole;

  @IsOptional()
  @IsEnum(StaffStatus)
  status?: StaffStatus;

  @IsOptional()
  @IsArray()
  @IsEnum(StaffPermission, { each: true })
  permissions?: StaffPermission[];
}

export class UpdateStaffDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name?: string;

  @IsOptional()
  @IsEmail({}, { message: 'Enter a valid email address' })
  email?: string;

  @IsOptional()
  @IsString()
  @Matches(/^\d{10}$/, { message: 'Phone number must be 10 digits' })
  phone?: string;

  @IsOptional()
  @IsEnum(StaffRole)
  role?: StaffRole;

  @IsOptional()
  @IsEnum(StaffStatus)
  status?: StaffStatus;

  @IsOptional()
  @IsArray()
  @IsEnum(StaffPermission, { each: true })
  permissions?: StaffPermission[];
}

export class UpdateAppearanceSettingsDto {
  @IsOptional()
  @IsEnum(ThemePreference)
  theme?: ThemePreference;

  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(60)
  language?: string;

  @IsOptional()
  @IsEnum(DensityPreference)
  density?: DensityPreference;

  @IsOptional()
  @IsBoolean()
  showQuickStatsBanner?: boolean;

  @IsOptional()
  @IsBoolean()
  reducedMotion?: boolean;

  @IsOptional()
  @IsBoolean()
  showSidebarLabels?: boolean;

  @IsOptional()
  @IsBoolean()
  highContrastBorders?: boolean;
}

export class CreateSupportTicketDto {
  @IsString()
  @MinLength(4)
  @MaxLength(160)
  subject: string;

  @IsString()
  @MinLength(10)
  @MaxLength(3000)
  description: string;

  @IsString()
  @MinLength(2)
  @MaxLength(80)
  category: string;

  @IsOptional()
  @IsEnum(SupportPriority)
  priority?: SupportPriority;
}

export class UpdateSupportTicketStatusDto {
  @IsEnum(SupportStatus)
  status: SupportStatus;
}

export class AdminPaymentSettingsDto {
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
  paymentDueDate?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  latePaymentFee?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(30)
  gracePeriodDays?: number;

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
  autoInvoiceGeneration?: boolean;

  @IsOptional()
  @IsBoolean()
  autoPaymentReminder?: boolean;

  @IsOptional()
  @IsBoolean()
  lateFeeEnabled?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  invoicePrefix?: string;

  @IsOptional()
  @IsString()
  @MaxLength(10)
  currency?: string;
}
