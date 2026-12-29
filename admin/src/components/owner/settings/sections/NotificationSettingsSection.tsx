"use client";

import React from "react";
import {
  AlertTriangle,
  Bell,
  CalendarClock,
  CheckCircle2,
  Mail,
  Megaphone,
  MessageCircle,
  Save,
  Smartphone,
  UserPlus,
  Users,
  Wallet,
} from "lucide-react";
import type { NotificationSettingsData } from "../types";
import {
  BrandBadge,
  BrandButton,
  SettingsCard,
  ToggleRow,
  useSettingsTheme,
  useSettingsToast,
} from "../ui";

export default function NotificationSettingsSection({
  data,
  onChange,
  onSave,
  saving,
}: {
  data: NotificationSettingsData;
  onChange: (next: NotificationSettingsData) => void;
  onSave: () => void;
  saving: boolean;
}) {
  const { isDark } = useSettingsTheme();
  const { showToast } = useSettingsToast();

  const totalEnabled = Object.values(data).filter(Boolean).length;
  const totalCount = Object.keys(data).length;

  const setAll = (enabled: boolean) => {
    onChange({
      paymentDueReminders: enabled,
      overduePaymentAlerts: enabled,
      successfulPaymentNotifications: enabled,
      newStudentRegistrationAlerts: enabled,
      studentLeaveRequestNotifications: enabled,
      generalAnnouncements: enabled,
      emailNotifications: enabled,
      whatsappNotifications: enabled,
      inAppNotifications: enabled || true, // Keep in-app on when pausing optional alerts
    });
    showToast(
      "info",
      enabled ? "All notifications enabled" : "Optional alerts paused",
      enabled
        ? "Every alert category and delivery channel is now active."
        : "Only in-app alerts remain active so you never miss critical items."
    );
  };

  return (
    <div className="space-y-5">
      {/* Summary Action Strip */}
      <div
        className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl border ${
          isDark
            ? "bg-[#112033] border-[#223854]"
            : "bg-white border-[#E1EAF4] shadow-[0_1px_2px_rgba(16,42,86,0.03)]"
        }`}
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#0F8B83]/10 text-[#0F8B83] flex items-center justify-center shrink-0">
            <Bell className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-bold tracking-tight">
              {totalEnabled} of {totalCount} preferences active
            </p>
            <p
              className={`text-xs ${
                isDark ? "text-[#8FA8C6]" : "text-[#7186A5]"
              }`}
            >
              Choose which updates matter most and where you want to receive them.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <BrandButton variant="outline" size="sm" onClick={() => setAll(false)}>
            Pause Optional
          </BrandButton>
          <BrandButton variant="secondary" size="sm" onClick={() => setAll(true)}>
            Enable All
          </BrandButton>
        </div>
      </div>

      {/* Category 1: Payment Alerts */}
      <SettingsCard
        title="Payment Alerts"
        description="Stay informed about upcoming rent cycles, overdue balances, and successful collections."
        icon={Wallet}
        badge={
          <BrandBadge tone="maroon">
            {
              [
                data.paymentDueReminders,
                data.overduePaymentAlerts,
                data.successfulPaymentNotifications,
              ].filter(Boolean).length
            }
            /3 enabled
          </BrandBadge>
        }
      >
        <div className="space-y-3">
          <ToggleRow
            icon={CalendarClock}
            title="Payment Due Reminders"
            description="Alerts triggered before students' scheduled monthly rent due dates."
            checked={data.paymentDueReminders}
            onChange={(val) => onChange({ ...data, paymentDueReminders: val })}
          />
          <ToggleRow
            icon={AlertTriangle}
            title="Overdue Payment Alerts"
            description="Immediate notifications when rent remains unpaid past the grace period."
            badge={<BrandBadge tone="warning">Recommended</BrandBadge>}
            checked={data.overduePaymentAlerts}
            onChange={(val) => onChange({ ...data, overduePaymentAlerts: val })}
          />
          <ToggleRow
            icon={CheckCircle2}
            title="Successful Payment Notifications"
            description="Confirmation alerts whenever a student completes a rent or deposit payment."
            checked={data.successfulPaymentNotifications}
            onChange={(val) =>
              onChange({ ...data, successfulPaymentNotifications: val })
            }
          />
        </div>
      </SettingsCard>

      {/* Category 2: Resident & Property Operations */}
      <SettingsCard
        title="Resident & Operations Alerts"
        description="Track new student onboarding, leave requests, and PG-wide notices."
        icon={Users}
        badge={
          <BrandBadge tone="beige">
            {
              [
                data.newStudentRegistrationAlerts,
                data.studentLeaveRequestNotifications,
                data.generalAnnouncements,
              ].filter(Boolean).length
            }
            /3 enabled
          </BrandBadge>
        }
      >
        <div className="space-y-3">
          <ToggleRow
            icon={UserPlus}
            title="New Student Registration Alerts"
            description="Get notified when a new resident profile or bed booking request is created."
            checked={data.newStudentRegistrationAlerts}
            onChange={(val) =>
              onChange({ ...data, newStudentRegistrationAlerts: val })
            }
          />
          <ToggleRow
            icon={CalendarClock}
            title="Student Leave Request Notifications"
            description="Receive alerts when residents submit temporary leave or vacating notices."
            checked={data.studentLeaveRequestNotifications}
            onChange={(val) =>
              onChange({ ...data, studentLeaveRequestNotifications: val })
            }
          />
          <ToggleRow
            icon={Megaphone}
            title="General Announcements"
            description="Broadcast updates for maintenance schedules, meal menu changes, or PG events."
            checked={data.generalAnnouncements}
            onChange={(val) => onChange({ ...data, generalAnnouncements: val })}
          />
        </div>
      </SettingsCard>

      {/* Category 3: Delivery Channels */}
      <SettingsCard
        title="Delivery Channels"
        description="Select which channels should deliver your enabled PG Mitra notifications."
        icon={MessageCircle}
        badge={
          <BrandBadge tone="blue">
            {
              [
                data.emailNotifications,
                data.whatsappNotifications,
                data.inAppNotifications,
              ].filter(Boolean).length
            }
            /3 active
          </BrandBadge>
        }
        footer={
          <>
            <p
              className={`text-xs ${
                isDark ? "text-[#6F8AAD]" : "text-[#7186A5]"
              }`}
            >
              Changes affect your personal notification preview immediately.
            </p>
            <BrandButton onClick={onSave} loading={saving}>
              <Save className="w-3.5 h-3.5" />
              Save Notification Preferences
            </BrandButton>
          </>
        }
      >
        <div className="space-y-3">
          <ToggleRow
            icon={Mail}
            title="Email Notifications"
            description="Send daily digests, payment receipts, and important account updates to your inbox."
            checked={data.emailNotifications}
            onChange={(val) => onChange({ ...data, emailNotifications: val })}
          />
          <ToggleRow
            icon={MessageCircle}
            title="WhatsApp Notifications"
            description="Deliver instant rent confirmations and urgent operational alerts via WhatsApp."
            badge={<BrandBadge tone="success">Fastest</BrandBadge>}
            checked={data.whatsappNotifications}
            onChange={(val) => onChange({ ...data, whatsappNotifications: val })}
          />
          <ToggleRow
            icon={Smartphone}
            title="In-App Notifications"
            description="Show real-time bell notifications inside your PG Mitra Admin Dashboard."
            checked={data.inAppNotifications}
            onChange={(val) => onChange({ ...data, inAppNotifications: val })}
          />
        </div>
      </SettingsCard>
    </div>
  );
}
