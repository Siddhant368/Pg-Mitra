"use client";

import React, { useState } from "react";
import { RotateCcw, Save } from "lucide-react";
import {
  INITIAL_SETTINGS,
  MONTH_OPTIONS,
  PaymentSettings,
} from "../paymentData";
import { FlatCard, PrimaryButton, SecondaryButton } from "../ui";

interface SettingsViewProps {
  settings: PaymentSettings;
  onSave: (next: PaymentSettings) => void;
  onRequestReset: (resetFn: () => void) => void;
}

export default function SettingsView({
  settings,
  onSave,
  onRequestReset,
}: SettingsViewProps) {
  const [draft, setDraft] = useState<PaymentSettings>(settings);

  const invoicePreview = `${draft.invoicePrefix || "PGM-BILL"}-${draft.defaultBillingMonth.replace("-", "")}-0019`;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ...draft,
      invoicePrefix: (draft.invoicePrefix.trim() || "PGM-BILL").toUpperCase(),
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#102A56] tracking-tight">
            Payment Settings
          </h1>
          <p className="text-xs sm:text-sm text-[#7186A5] mt-0.5">
            Configure billing defaults, reminders, late fees &amp; invoice prefix stored in your database.
          </p>
        </div>
        <div className="inline-flex items-center px-3 py-1 rounded-full bg-[#E8F7F5] border border-[#0F8B83]/25 text-[11px] font-semibold text-[#0F8B83]">
          Synced with MongoDB
        </div>
      </div>

      {/* Billing Defaults */}
      <FlatCard className="p-5 sm:p-6 space-y-4">
        <div className="border-b border-[#E1EAF4]/70 pb-3">
          <h2 className="text-sm font-bold text-[#102A56]">
            Billing Defaults
          </h2>
          <p className="text-xs text-[#7186A5]">
            Applied automatically when opening the Generate Bill modal.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#102A56] mb-1">
              Default Monthly Due Day
            </label>
            <input
              type="number"
              min={1}
              max={28}
              value={draft.defaultDueDay}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  defaultDueDay: Math.min(
                    28,
                    Math.max(1, Number(e.target.value) || 1)
                  ),
                })
              }
              className="w-full h-10 px-3 rounded-xl border border-[#E1EAF4] bg-white text-sm font-semibold text-[#102A56] outline-none focus:border-[#0F8B83]"
            />
            <p className="text-[10px] text-[#7186A5] mt-1">Day 1–28 of month</p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#102A56] mb-1">
              Default Billing Month
            </label>
            <select
              value={draft.defaultBillingMonth}
              onChange={(e) =>
                setDraft({ ...draft, defaultBillingMonth: e.target.value })
              }
              className="w-full h-10 px-3 rounded-xl border border-[#E1EAF4] bg-white text-sm font-semibold text-[#102A56] outline-none focus:border-[#0F8B83]"
            >
              {MONTH_OPTIONS.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#102A56] mb-1">
              Default Currency
            </label>
            <input
              type="text"
              value="INR (₹) — Indian Rupee"
              readOnly
              className="w-full h-10 px-3 rounded-xl border border-[#E1EAF4] bg-[#F5F8FC]/70 text-sm font-semibold text-[#7186A5] cursor-not-allowed"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#102A56] mb-1">
            Invoice / Bill Prefix
          </label>
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <input
              type="text"
              maxLength={16}
              value={draft.invoicePrefix}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  invoicePrefix: e.target.value.toUpperCase(),
                })
              }
              className="sm:w-60 h-10 px-3 rounded-xl border border-[#E1EAF4] bg-white text-sm font-mono font-bold text-[#102A56] outline-none focus:border-[#0F8B83]"
            />
            <span className="text-xs text-[#7186A5]">
              Preview:{" "}
              <code className="px-2 py-1 rounded bg-[#F5F8FC] border border-[#E1EAF4] font-mono font-bold text-[#0F8B83]">
                {invoicePreview}
              </code>
            </span>
          </div>
        </div>
      </FlatCard>

      {/* Automation & Reminders */}
      <FlatCard className="p-5 sm:p-6 space-y-4">
        <div className="border-b border-[#E1EAF4]/70 pb-3">
          <h2 className="text-sm font-bold text-[#102A56]">
            Automation &amp; Reminders
          </h2>
          <p className="text-xs text-[#7186A5]">
            Manage bill generation and resident reminder preferences.
          </p>
        </div>

        <label className="flex items-start justify-between gap-4 p-3.5 rounded-xl bg-[#F5F8FC]/45 border border-[#E1EAF4]/70 cursor-pointer">
          <div>
            <p className="text-xs sm:text-sm font-bold text-[#102A56]">
              Automatic Monthly Bill Generation
            </p>
            <p className="text-[11px] text-[#7186A5] mt-0.5">
              Automatically prepare rent invoices for active residents on the{" "}
              {draft.autoGenerateDay}st of every month.
            </p>
          </div>
          <input
            type="checkbox"
            checked={draft.autoGenerateBills}
            onChange={(e) =>
              setDraft({ ...draft, autoGenerateBills: e.target.checked })
            }
            className="mt-1 h-4 w-4 accent-[#0F8B83] cursor-pointer"
          />
        </label>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-3.5 rounded-xl bg-[#F5F8FC]/45 border border-[#E1EAF4]/70">
          <label className="flex items-start gap-3 cursor-pointer flex-1">
            <input
              type="checkbox"
              checked={draft.sendReminders}
              onChange={(e) =>
                setDraft({ ...draft, sendReminders: e.target.checked })
              }
              className="mt-1 h-4 w-4 accent-[#0F8B83] cursor-pointer"
            />
            <div>
              <p className="text-xs sm:text-sm font-bold text-[#102A56]">
                Payment Due Reminders
              </p>
              <p className="text-[11px] text-[#7186A5] mt-0.5">
                Remind residents ahead of their scheduled rent due date.
              </p>
            </div>
          </label>
          <div className="flex items-center gap-2 shrink-0 text-xs">
            <span className="text-[#7186A5]">Send</span>
            <input
              type="number"
              min={1}
              max={15}
              disabled={!draft.sendReminders}
              value={draft.reminderDaysBefore}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  reminderDaysBefore: Math.max(1, Number(e.target.value) || 1),
                })
              }
              className="w-16 h-9 px-2 rounded-lg border border-[#E1EAF4] bg-white text-center font-bold text-[#102A56] disabled:opacity-50"
            />
            <span className="text-[#7186A5]">days before</span>
          </div>
        </div>
      </FlatCard>

      {/* Late Fee Configuration */}
      <FlatCard className="p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-[#E1EAF4]/70 pb-3">
          <div>
            <h2 className="text-sm font-bold text-[#102A56]">
              Late Fee Configuration
            </h2>
            <p className="text-xs text-[#7186A5]">
              Optional penalty settings after the grace period ends.
            </p>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#102A56] cursor-pointer">
            <input
              type="checkbox"
              checked={draft.lateFeeEnabled}
              onChange={(e) =>
                setDraft({ ...draft, lateFeeEnabled: e.target.checked })
              }
              className="h-4 w-4 accent-[#0F8B83]"
            />
            Enable
          </label>
        </div>

        <div
          className={`grid grid-cols-1 sm:grid-cols-3 gap-4 transition-opacity ${
            draft.lateFeeEnabled ? "opacity-100" : "opacity-50 pointer-events-none"
          }`}
        >
          <div>
            <label className="block text-xs font-semibold text-[#102A56] mb-1">
              Fee Type
            </label>
            <select
              value={draft.lateFeeType}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  lateFeeType: e.target.value as "FIXED" | "PERCENTAGE",
                })
              }
              className="w-full h-10 px-3 rounded-xl border border-[#E1EAF4] bg-white text-sm font-semibold text-[#102A56] outline-none focus:border-[#0F8B83]"
            >
              <option value="FIXED">Fixed Amount (₹)</option>
              <option value="PERCENTAGE">Percentage (%)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#102A56] mb-1">
              Fee Value ({draft.lateFeeType === "FIXED" ? "₹" : "%"})
            </label>
            <input
              type="number"
              min={0}
              value={draft.lateFeeValue}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  lateFeeValue: Math.max(0, Number(e.target.value) || 0),
                })
              }
              className="w-full h-10 px-3 rounded-xl border border-[#E1EAF4] bg-white text-sm font-semibold text-[#102A56] outline-none focus:border-[#0F8B83]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#102A56] mb-1">
              Grace Period (days)
            </label>
            <input
              type="number"
              min={0}
              max={15}
              value={draft.gracePeriodDays}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  gracePeriodDays: Math.max(0, Number(e.target.value) || 0),
                })
              }
              className="w-full h-10 px-3 rounded-xl border border-[#E1EAF4] bg-white text-sm font-semibold text-[#102A56] outline-none focus:border-[#0F8B83]"
            />
          </div>
        </div>
      </FlatCard>

      {/* Actions */}
      <div className="flex flex-col-reverse sm:flex-row justify-end gap-2.5 pt-1">
        <SecondaryButton
          onClick={() =>
            onRequestReset(() => {
              setDraft(INITIAL_SETTINGS);
              onSave(INITIAL_SETTINGS);
            })
          }
        >
          <RotateCcw className="w-4 h-4" />
          Reset Defaults
        </SecondaryButton>
        <PrimaryButton type="submit">
          <Save className="w-4 h-4" />
          Save Settings
        </PrimaryButton>
      </div>
    </form>
  );
}
