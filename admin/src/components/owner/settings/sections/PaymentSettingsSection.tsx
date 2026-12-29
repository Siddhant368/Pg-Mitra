"use client";

import React, { useState } from "react";
import {
  AlertCircle,
  Banknote,
  BellRing,
  CalendarDays,
  Clock,
  CreditCard,
  FileText,
  IndianRupee,
  Info,
  ReceiptText,
  Save,
  Smartphone,
} from "lucide-react";
import type { PaymentSettingsData } from "../types";
import {
  BrandBadge,
  BrandButton,
  FieldGroup,
  SelectInput,
  SettingsCard,
  TextInput,
  ToggleRow,
  useSettingsTheme,
  useSettingsToast,
} from "../ui";

function formatOrdinal(day: number) {
  const s = ["th", "st", "nd", "rd"];
  const v = day % 100;
  return `${day}${s[(v - 20) % 10] || s[v] || s[0]}`;
}

export default function PaymentSettingsSection({
  data,
  onChange,
  onSave,
  saving,
}: {
  data: PaymentSettingsData;
  onChange: (next: PaymentSettingsData) => void;
  onSave: () => void;
  saving: boolean;
}) {
  const { isDark } = useSettingsTheme();
  const { showToast } = useSettingsToast();
  const [errors, setErrors] = useState<Record<string, string>>({});

  const enabledMethodCount = [
    data.enableOnlinePayments,
    data.enableCashPayments,
    data.enableUpiPayments,
  ].filter(Boolean).length;

  const handleToggleMethod = (
    key: "enableOnlinePayments" | "enableCashPayments" | "enableUpiPayments",
    nextVal: boolean
  ) => {
    if (!nextVal && enabledMethodCount === 1) {
      showToast(
        "warning",
        "Keep at least one method active",
        "Students need at least one enabled payment option for rent collection."
      );
      return;
    }
    onChange({ ...data, [key]: nextVal });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (data.defaultMonthlyRent < 500) {
      next.defaultMonthlyRent = "Default monthly rent must be at least ₹500.";
    }
    if (data.latePaymentFee < 0) {
      next.latePaymentFee = "Late fee cannot be negative.";
    }
    if (data.gracePeriodDays < 0 || data.gracePeriodDays > 20) {
      next.gracePeriodDays = "Grace period must be between 0 and 20 days.";
    }
    setErrors(next);
    if (Object.keys(next).length > 0) {
      showToast("error", "Check rent configuration", "Please fix the highlighted values.");
      return;
    }
    onSave();
  };

  const feeTriggerDay = Math.min(28, data.paymentDueDate + data.gracePeriodDays);

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      {/* Scope Clarity Notice */}
      <div
        className={`flex items-start gap-3 p-4 rounded-2xl border ${
          isDark
            ? "bg-[#93C5FD]/10 border-[#93C5FD]/25 text-[#BFDBFE]"
            : "bg-[#EFF6FF] border-[#BFDBFE] text-[#1E40AF]"
        }`}
      >
        <Info className="w-4.5 h-4.5 shrink-0 mt-0.5" />
        <p className="text-xs leading-relaxed">
          <span className="font-bold">Student Rent Configuration:</span> These preferences control monthly rent defaults, due schedules, and collection options for your PG residents — not platform billing or gateway administration.
        </p>
      </div>

      {/* Rent Defaults + Live Summary Preview */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <SettingsCard
          className="xl:col-span-2"
          title="Rent & Due Schedule"
          description="Set your standard monthly rent terms, grace window, and late payment fee policy."
          icon={IndianRupee}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <FieldGroup
              label="Default Monthly Rent (₹)"
              htmlFor="default-rent"
              required
              error={errors.defaultMonthlyRent}
              helper="Pre-filled when generating bills for new students."
            >
              <TextInput
                id="default-rent"
                type="number"
                min={500}
                step={100}
                icon={IndianRupee}
                value={data.defaultMonthlyRent}
                error={Boolean(errors.defaultMonthlyRent)}
                onChange={(e) => {
                  onChange({
                    ...data,
                    defaultMonthlyRent: Math.max(0, Number(e.target.value) || 0),
                  });
                  setErrors((p) => ({ ...p, defaultMonthlyRent: "" }));
                }}
              />
            </FieldGroup>

            <FieldGroup
              label="Payment Due Date"
              htmlFor="due-date"
              required
              helper="Recurring day of every month."
            >
              <SelectInput
                id="due-date"
                value={data.paymentDueDate}
                onChange={(e) =>
                  onChange({ ...data, paymentDueDate: Number(e.target.value) })
                }
              >
                {Array.from({ length: 28 }, (_, i) => i + 1).map((day) => (
                  <option key={day} value={day}>
                    {formatOrdinal(day)} of every month
                  </option>
                ))}
              </SelectInput>
            </FieldGroup>

            <FieldGroup
              label="Late Payment Fee (₹)"
              htmlFor="late-fee"
              error={errors.latePaymentFee}
              helper="Flat penalty applied after the grace period ends."
            >
              <TextInput
                id="late-fee"
                type="number"
                min={0}
                step={50}
                icon={AlertCircle}
                value={data.latePaymentFee}
                error={Boolean(errors.latePaymentFee)}
                onChange={(e) => {
                  onChange({
                    ...data,
                    latePaymentFee: Math.max(0, Number(e.target.value) || 0),
                  });
                  setErrors((p) => ({ ...p, latePaymentFee: "" }));
                }}
              />
            </FieldGroup>

            <FieldGroup
              label="Grace Period (Days)"
              htmlFor="grace-days"
              error={errors.gracePeriodDays}
              helper={`Late fee applies after the ${formatOrdinal(feeTriggerDay)} of the month.`}
            >
              <TextInput
                id="grace-days"
                type="number"
                min={0}
                max={20}
                icon={Clock}
                value={data.gracePeriodDays}
                error={Boolean(errors.gracePeriodDays)}
                onChange={(e) => {
                  onChange({
                    ...data,
                    gracePeriodDays: Math.max(0, Number(e.target.value) || 0),
                  });
                  setErrors((p) => ({ ...p, gracePeriodDays: "" }));
                }}
              />
            </FieldGroup>
          </div>
        </SettingsCard>

        {/* Receipt-Style Policy Preview Card */}
        <SettingsCard
          title="Rent Policy Summary"
          description="Live preview of terms shown on student invoices."
          icon={ReceiptText}
          className={
            isDark
              ? "bg-[#152740]"
              : "bg-gradient-to-b from-[#F8FAFD] to-white"
          }
        >
          <div className="space-y-3.5 text-[13px]">
            <div className="flex items-baseline justify-between pb-3 border-b border-dashed border-[#CBD9EA]/80">
              <span className={isDark ? "text-[#BDD0E6]" : "text-[#7186A5]"}>
                Base Rent
              </span>
              <span className="text-xl font-extrabold text-[#0F8B83] tabular-nums">
                ₹{data.defaultMonthlyRent.toLocaleString("en-IN")}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className={isDark ? "text-[#BDD0E6]" : "text-[#7186A5]"}>
                Due Every Month
              </span>
              <span className="font-bold flex items-center gap-1">
                <CalendarDays className="w-3.5 h-3.5 text-[#0F8B83]" />
                {formatOrdinal(data.paymentDueDate)}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className={isDark ? "text-[#BDD0E6]" : "text-[#7186A5]"}>
                Grace Period
              </span>
              <span className="font-bold tabular-nums">
                {data.gracePeriodDays} day{data.gracePeriodDays === 1 ? "" : "s"}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className={isDark ? "text-[#BDD0E6]" : "text-[#7186A5]"}>
                Late Fee
              </span>
              <span className="font-bold tabular-nums">
                {data.latePaymentFee > 0
                  ? `₹${data.latePaymentFee.toLocaleString("en-IN")}`
                  : "Waived"}
              </span>
            </div>

            <div className="pt-3 border-t border-dashed border-[#CBD9EA]/80 space-y-2">
              <span
                className={`block text-[11px] font-semibold uppercase tracking-wider ${
                  isDark ? "text-[#6F8AAD]" : "text-[#7186A5]"
                }`}
              >
                Accepted Modes
              </span>
              <div className="flex flex-wrap gap-1.5">
                {data.enableUpiPayments && <BrandBadge tone="maroon">UPI</BrandBadge>}
                {data.enableOnlinePayments && <BrandBadge tone="blue">Online</BrandBadge>}
                {data.enableCashPayments && <BrandBadge tone="beige">Cash</BrandBadge>}
              </div>
            </div>
          </div>
        </SettingsCard>
      </div>

      {/* Accepted Payment Methods */}
      <SettingsCard
        title="Collection Methods"
        description="Choose how students can pay their monthly PG rent and deposits."
        icon={CreditCard}
        badge={
          <BrandBadge tone="beige">{enabledMethodCount} of 3 active</BrandBadge>
        }
      >
        <div className="space-y-3">
          <ToggleRow
            icon={CreditCard}
            title="Enable Online Payments"
            description="Allow students to pay rent via cards, net banking, or online checkout links."
            checked={data.enableOnlinePayments}
            onChange={(val) => handleToggleMethod("enableOnlinePayments", val)}
          />
          <ToggleRow
            icon={Banknote}
            title="Enable Cash Payments"
            description="Allow front-desk staff to collect cash rent and issue digital receipts."
            checked={data.enableCashPayments}
            onChange={(val) => handleToggleMethod("enableCashPayments", val)}
          />
          <ToggleRow
            icon={Smartphone}
            title="Enable UPI Payments"
            description="Accept instant rent transfers through GPay, PhonePe, Paytm, or BHIM UPI."
            badge={<BrandBadge tone="blue">Most Popular</BrandBadge>}
            checked={data.enableUpiPayments}
            onChange={(val) => handleToggleMethod("enableUpiPayments", val)}
          />
        </div>
      </SettingsCard>

      {/* Billing Automation */}
      <SettingsCard
        title="Automated Rent Workflows"
        description="Reduce manual follow-ups with scheduled invoices and gentle payment nudges."
        icon={FileText}
        footer={
          <>
            <p
              className={`text-xs ${
                isDark ? "text-[#6F8AAD]" : "text-[#7186A5]"
              }`}
            >
              Applies to upcoming rent cycles once live billing is connected.
            </p>
            <BrandButton type="submit" loading={saving}>
              <Save className="w-3.5 h-3.5" />
              Save Payment Settings
            </BrandButton>
          </>
        }
      >
        <div className="space-y-3">
          <ToggleRow
            icon={FileText}
            title="Automatic Monthly Rent Invoice Generation"
            description="Automatically draft monthly rent invoices for active residents ahead of the due date."
            checked={data.autoInvoiceGeneration}
            onChange={(val) =>
              onChange({ ...data, autoInvoiceGeneration: val })
            }
          />
          <ToggleRow
            icon={BellRing}
            title="Automatic Payment Reminder"
            description="Notify students before their due date and again when the grace period is closing."
            checked={data.autoPaymentReminder}
            onChange={(val) => onChange({ ...data, autoPaymentReminder: val })}
          />
        </div>
      </SettingsCard>
    </form>
  );
}
