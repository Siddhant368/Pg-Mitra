export type SettingsTabId =
  | "general"
  | "pg-info"
  | "profile"
  | "payments"
  | "notifications"
  | "staff"
  | "security"
  | "appearance"
  | "help";

export type PgType = "Boys" | "Girls" | "Co-living";

export interface GeneralSettingsData {
  pgName: string;
  pgType: PgType;
  contactNumber: string;
  emailAddress: string;
  address: string;
  city: string;
  state: string;
  pinCode: string;
  description: string;
  logoUrl: string | null;
}

export interface PropertyImageItem {
  id: string;
  url: string;
  label: string;
  isCover?: boolean;
}

export interface PgRuleItem {
  id: string;
  text: string;
  mandatory: boolean;
}

export interface PgInformationData {
  propertyName: string;
  totalFloors: number;
  totalRooms: number;
  totalBeds: number;
  facilities: string[];
  rules: PgRuleItem[];
  checkInTime: string;
  checkOutTime: string;
  images: PropertyImageItem[];
}

export interface ProfileSettingsData {
  fullName: string;
  email: string;
  mobileNumber: string;
  designation: string;
  avatarUrl: string | null;
}

export interface PaymentSettingsData {
  defaultMonthlyRent: number;
  paymentDueDate: number;
  latePaymentFee: number;
  gracePeriodDays: number;
  enableOnlinePayments: boolean;
  enableCashPayments: boolean;
  enableUpiPayments: boolean;
  autoInvoiceGeneration: boolean;
  autoPaymentReminder: boolean;
}

export interface NotificationSettingsData {
  paymentDueReminders: boolean;
  overduePaymentAlerts: boolean;
  successfulPaymentNotifications: boolean;
  newStudentRegistrationAlerts: boolean;
  studentLeaveRequestNotifications: boolean;
  generalAnnouncements: boolean;
  emailNotifications: boolean;
  whatsappNotifications: boolean;
  inAppNotifications: boolean;
}

export type StaffRole = "Property Manager" | "Warden" | "Accountant" | "Front Desk";
export type StaffStatus = "Active" | "Invited" | "Inactive";

export type PermissionKey =
  | "view_students"
  | "manage_students"
  | "view_payments"
  | "update_payment_status"
  | "manage_rooms"
  | "manage_notifications";

export interface StaffMember {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: StaffRole;
  status: StaffStatus;
  permissions: Record<PermissionKey, boolean>;
  joinedAt: string;
}

export interface LoginActivityItem {
  id: string;
  device: string;
  browser: string;
  location: string;
  ip: string;
  time: string;
  status: "Success" | "New Device" | "Blocked";
}

export interface ActiveSessionItem {
  id: string;
  device: string;
  deviceType: "desktop" | "mobile" | "tablet";
  browser: string;
  location: string;
  lastActive: string;
  isCurrent: boolean;
}

export type ThemePreference = "light" | "dark" | "system";
export type DensityPreference = "comfortable" | "compact";

export interface AppearanceSettingsData {
  theme: ThemePreference;
  language: string;
  density: DensityPreference;
  showQuickStatsBanner: boolean;
  reducedMotion: boolean;
  showSidebarLabels: boolean;
  highContrastBorders: boolean;
}

export interface AllSettingsState {
  general: GeneralSettingsData;
  pgInfo: PgInformationData;
  profile: ProfileSettingsData;
  payments: PaymentSettingsData;
  notifications: NotificationSettingsData;
  appearance: AppearanceSettingsData;
}
