import { fetchApi, setAuthSession } from "@/lib/api";
import type {
  ActiveSessionItem,
  AppearanceSettingsData,
  GeneralSettingsData,
  LoginActivityItem,
  NotificationSettingsData,
  PaymentSettingsData,
  PermissionKey,
  PgInformationData,
  PgType,
  ProfileSettingsData,
  StaffMember,
  StaffRole,
  StaffStatus,
} from "./types";

export interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
}

export function toBackendPgType(type: PgType): "BOYS" | "GIRLS" | "COLIVING" {
  if (type === "Boys") return "BOYS";
  if (type === "Girls") return "GIRLS";
  return "COLIVING";
}

export function fromBackendPgType(type?: string): PgType {
  if (type === "BOYS" || type === "Boys") return "Boys";
  if (type === "GIRLS" || type === "Girls") return "Girls";
  return "Co-living";
}

export function permissionsMapToArray(
  perms: Record<PermissionKey, boolean>
): PermissionKey[] {
  return (Object.keys(perms) as PermissionKey[]).filter((k) => perms[k]);
}

export interface SupportTicketRecord {
  id: string;
  subject: string;
  description: string;
  category: string;
  priority: "Low" | "Medium" | "High";
  status: "Open" | "In Progress" | "Resolved" | "Closed";
  createdAt?: string;
  updatedAt?: string;
}

export interface SecurityOverviewResponse {
  twoFactor: {
    enabled: boolean;
    infrastructureReady: boolean;
    note: string;
  };
  activeSessionsCount: number;
  recentLoginActivity: {
    id: string;
    device: string;
    browser: string;
    location: string;
    ip: string;
    status: string;
    createdAt?: string;
  }[];
}

export interface AggregatedSettingsPayload {
  hasPg: boolean;
  pgId?: string;
  general: {
    pgName: string;
    pgType: string;
    contactNumber: string;
    emailAddress: string;
    address: string;
    city: string;
    state: string;
    pinCode: string;
    description: string;
    logoUrl: string | null;
  } | null;
  property: {
    propertyName: string;
    totalFloors: number;
    totalRooms: number;
    totalBeds: number;
    liveRoomsCount?: number;
    liveBedsCount?: number;
    facilities: string[];
    rules: PgInformationData["rules"];
    checkInTime: string;
    checkOutTime: string;
    images: PgInformationData["images"];
  } | null;
  payment: PaymentSettingsData | null;
  notifications: NotificationSettingsData | null;
  appearance: AppearanceSettingsData;
  profile: {
    id: string;
    name: string;
    email: string;
    phone: string;
    designation: string;
    avatarUrl: string | null;
    role: string;
    twoFactorEnabled?: boolean;
  };
  lastSavedAt?: string | null;
}

export const settingsApi = {
  async getAll(): Promise<ApiEnvelope<AggregatedSettingsPayload>> {
    return fetchApi("/admin/settings");
  },

  async updateGeneral(
    data: GeneralSettingsData
  ): Promise<ApiEnvelope<AggregatedSettingsPayload["general"]>> {
    return fetchApi("/admin/settings/general", {
      method: "PATCH",
      body: JSON.stringify({
        pgName: data.pgName.trim(),
        pgType: toBackendPgType(data.pgType),
        contactNumber: data.contactNumber.trim(),
        emailAddress: data.emailAddress.trim(),
        address: data.address.trim(),
        city: data.city.trim(),
        state: data.state.trim(),
        pinCode: data.pinCode.trim(),
        description: data.description.trim(),
        logoUrl: data.logoUrl ?? "",
      }),
    });
  },

  async updateProperty(
    data: PgInformationData
  ): Promise<ApiEnvelope<AggregatedSettingsPayload["property"]>> {
    return fetchApi("/admin/settings/property", {
      method: "PATCH",
      body: JSON.stringify({
        propertyName: data.propertyName.trim(),
        totalFloors: Number(data.totalFloors),
        totalRooms: Number(data.totalRooms),
        totalBeds: Number(data.totalBeds),
        facilities: data.facilities,
        rules: data.rules,
        checkInTime: data.checkInTime,
        checkOutTime: data.checkOutTime,
        images: data.images,
      }),
    });
  },

  async updatePayment(
    data: PaymentSettingsData
  ): Promise<ApiEnvelope<PaymentSettingsData>> {
    return fetchApi("/admin/settings/payment", {
      method: "PATCH",
      body: JSON.stringify({
        defaultMonthlyRent: Number(data.defaultMonthlyRent),
        paymentDueDate: Number(data.paymentDueDate),
        latePaymentFee: Number(data.latePaymentFee),
        gracePeriodDays: Number(data.gracePeriodDays),
        enableOnlinePayments: data.enableOnlinePayments,
        enableCashPayments: data.enableCashPayments,
        enableUpiPayments: data.enableUpiPayments,
        autoInvoiceGeneration: data.autoInvoiceGeneration,
        autoPaymentReminder: data.autoPaymentReminder,
      }),
    });
  },

  async updateNotifications(
    data: NotificationSettingsData
  ): Promise<ApiEnvelope<NotificationSettingsData>> {
    return fetchApi("/admin/settings/notifications", {
      method: "PATCH",
      body: JSON.stringify({
        paymentDueReminders: data.paymentDueReminders,
        overduePaymentAlerts: data.overduePaymentAlerts,
        successfulPaymentNotifications: data.successfulPaymentNotifications,
        newStudentRegistrationAlerts: data.newStudentRegistrationAlerts,
        studentLeaveRequestNotifications: data.studentLeaveRequestNotifications,
        generalAnnouncements: data.generalAnnouncements,
        emailNotifications: data.emailNotifications,
        whatsappNotifications: data.whatsappNotifications,
        inAppNotifications: data.inAppNotifications,
      }),
    });
  },

  async updateAppearance(
    data: AppearanceSettingsData
  ): Promise<ApiEnvelope<AppearanceSettingsData>> {
    return fetchApi("/admin/settings/appearance", {
      method: "PATCH",
      body: JSON.stringify(data),
    });
  },

  async updateProfile(
    data: ProfileSettingsData
  ): Promise<ApiEnvelope<AggregatedSettingsPayload["profile"]>> {
    return fetchApi("/admin/profile", {
      method: "PATCH",
      body: JSON.stringify({
        name: data.fullName.trim(),
        email: data.email.trim(),
        phone: data.mobileNumber.trim(),
        designation: data.designation.trim(),
        avatarUrl: data.avatarUrl ?? "",
      }),
    });
  },

  async changePassword(payload: {
    currentPassword: string;
    newPassword: string;
  }): Promise<ApiEnvelope<{ token?: string }>> {
    const res = await fetchApi("/admin/profile/password", {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
    if (res?.data?.token) {
      setAuthSession(res.data.token);
    }
    return res;
  },

  async listStaff(params?: {
    search?: string;
    role?: string;
  }): Promise<ApiEnvelope<StaffMember[]>> {
    const qs = new URLSearchParams();
    if (params?.search) qs.set("search", params.search);
    if (params?.role && params.role !== "All") qs.set("role", params.role);
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return fetchApi(`/admin/settings/staff${suffix}`);
  },

  async createStaff(payload: {
    name: string;
    email: string;
    phone: string;
    role: StaffRole;
    status: StaffStatus;
  }): Promise<ApiEnvelope<StaffMember>> {
    return fetchApi("/admin/settings/staff", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  async updateStaff(
    id: string,
    payload: Partial<{
      name: string;
      email: string;
      phone: string;
      role: StaffRole;
      status: StaffStatus;
      permissions: PermissionKey[];
    }>
  ): Promise<ApiEnvelope<StaffMember>> {
    return fetchApi(`/admin/settings/staff/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },

  async deleteStaff(id: string): Promise<ApiEnvelope<{ deletedId: string }>> {
    return fetchApi(`/admin/settings/staff/${id}`, { method: "DELETE" });
  },

  async getSecurity(): Promise<ApiEnvelope<SecurityOverviewResponse>> {
    return fetchApi("/admin/settings/security");
  },

  async listSessions(): Promise<
    ApiEnvelope<
      (Omit<ActiveSessionItem, "lastActive"> & { lastActiveAt?: string })[]
    >
  > {
    return fetchApi("/admin/settings/security/sessions");
  },

  async revokeSession(sessionId: string): Promise<ApiEnvelope<{ sessionId: string }>> {
    return fetchApi(`/admin/settings/security/sessions/${sessionId}`, {
      method: "DELETE",
    });
  },

  async logoutAllDevices(): Promise<
    ApiEnvelope<{ revokedCount: number; token?: string }>
  > {
    const res = await fetchApi("/admin/settings/security/sessions", {
      method: "DELETE",
    });
    if (res?.data?.token) {
      setAuthSession(res.data.token);
    }
    return res;
  },

  async listSupportTickets(): Promise<ApiEnvelope<SupportTicketRecord[]>> {
    return fetchApi("/admin/settings/support");
  },

  async createSupportTicket(payload: {
    subject: string;
    description: string;
    category: string;
    priority: "Low" | "Medium" | "High";
  }): Promise<ApiEnvelope<SupportTicketRecord>> {
    return fetchApi("/admin/settings/support", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
};

export function mapActivityStatus(
  status: string
): LoginActivityItem["status"] {
  if (status === "Success") return "Success";
  if (status === "Failed") return "Blocked";
  return "New Device";
}

export function getApiErrorMessage(
  err: unknown,
  fallback = "Something went wrong. Please try again."
): string {
  if (err instanceof Error && err.message) return err.message;
  if (
    typeof err === "object" &&
    err !== null &&
    "message" in err &&
    typeof (err as { message?: unknown }).message === "string"
  ) {
    return (err as { message: string }).message;
  }
  return fallback;
}
