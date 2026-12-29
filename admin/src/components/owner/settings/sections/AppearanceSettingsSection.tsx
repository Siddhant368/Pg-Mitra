"use client";

import React from "react";
import {
  Check,
  Globe,
  LayoutDashboard,
  Monitor,
  Moon,
  Palette,
  Save,
  Sparkles,
  Sun,
} from "lucide-react";
import { LANGUAGE_OPTIONS } from "../mockData";
import type { AppearanceSettingsData, ThemePreference } from "../types";
import {
  BrandBadge,
  BrandButton,
  FieldGroup,
  SelectInput,
  SettingsCard,
  ToggleRow,
  useSettingsTheme,
  useSettingsToast,
} from "../ui";

const THEME_OPTIONS: {
  id: ThemePreference;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    id: "light",
    label: "Light Theme",
    description: "Clean Ice & Teal PG Mitra palette",
    icon: Sun,
  },
  {
    id: "dark",
    label: "Dark Theme",
    description: "Deep navy-slate surfaces for low-light focus",
    icon: Moon,
  },
  {
    id: "system",
    label: "System Default",
    description: "Automatically matches your OS appearance",
    icon: Monitor,
  },
];

export default function AppearanceSettingsSection({
  data,
  pgName,
  onChange,
  onSave,
  saving,
}: {
  data: AppearanceSettingsData;
  pgName: string;
  onChange: (next: AppearanceSettingsData) => void;
  onSave: () => void;
  saving: boolean;
}) {
  const { isDark } = useSettingsTheme();
  const { showToast } = useSettingsToast();

  const activeLang =
    LANGUAGE_OPTIONS.find((l) => l.value === data.language) ||
    LANGUAGE_OPTIONS[0];

  const handleThemeSelect = (theme: ThemePreference) => {
    onChange({ ...data, theme });
    showToast(
      "info",
      `${theme === "system" ? "System" : theme === "dark" ? "Dark" : "Light"} theme applied`,
      "Previewing live across the Settings workspace."
    );
  };

  return (
    <div className="space-y-5">
      {/* Theme Selection Cards */}
      <SettingsCard
        title="Theme Mode"
        description="Choose how the Settings interface looks. Changes preview instantly without altering other dashboard pages."
        icon={Palette}
        badge={
          <BrandBadge tone="maroon">
            Active: {isDark ? "Dark" : "Light"}
          </BrandBadge>
        }
      >
        <div
          className="grid grid-cols-1 md:grid-cols-3 gap-4"
          role="radiogroup"
          aria-label="Theme mode"
        >
          {THEME_OPTIONS.map((option) => {
            const selected = data.theme === option.id;
            const Icon = option.icon;
            return (
              <button
                key={option.id}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => handleThemeSelect(option.id)}
                className={`group text-left rounded-2xl border p-3.5 transition-all cursor-pointer ${
                  selected
                    ? isDark
                      ? "bg-[#0F8B83]/18 border-[#34D399] ring-2 ring-[#0F8B83]/40"
                      : "bg-[#E8F7F5] border-[#0F8B83] ring-2 ring-[#0F8B83]/15"
                    : isDark
                    ? "bg-[#0E1A2B] border-[#223854] hover:border-[#3D5C82]"
                    : "bg-[#F8FAFD] border-[#E1EAF4] hover:border-[#0F8B83]/45"
                }`}
              >
                {/* Miniature UI Preview Swatch */}
                <div className="rounded-xl overflow-hidden border border-black/10 mb-3 h-22 flex">
                  {option.id === "light" && (
                    <div className="w-full h-full bg-[#F5F8FC] p-2 flex gap-1.5">
                      <div className="w-8 rounded-md bg-[#0F8B83] h-full" />
                      <div className="flex-1 flex flex-col gap-1.5">
                        <div className="h-4 rounded bg-white border border-[#CDECE7]" />
                        <div className="flex-1 rounded bg-white border border-[#E1EAF4] p-1.5 space-y-1">
                          <div className="h-1.5 w-2/3 rounded bg-[#0F8B83]/70" />
                          <div className="h-1.5 w-1/2 rounded bg-[#93C5FD]" />
                        </div>
                      </div>
                    </div>
                  )}
                  {option.id === "dark" && (
                    <div className="w-full h-full bg-[#0B1523] p-2 flex gap-1.5">
                      <div className="w-8 rounded-md bg-[#0F8B83] h-full" />
                      <div className="flex-1 flex flex-col gap-1.5">
                        <div className="h-4 rounded bg-[#152740] border border-[#243C59]" />
                        <div className="flex-1 rounded bg-[#152740] border border-[#243C59] p-1.5 space-y-1">
                          <div className="h-1.5 w-2/3 rounded bg-[#CDECE7]" />
                          <div className="h-1.5 w-1/2 rounded bg-[#93C5FD]/70" />
                        </div>
                      </div>
                    </div>
                  )}
                  {option.id === "system" && (
                    <div className="w-full h-full flex">
                      <div className="w-1/2 h-full bg-[#F5F8FC] p-2 flex flex-col gap-1.5">
                        <div className="h-3.5 rounded bg-white border border-[#CDECE7]" />
                        <div className="flex-1 rounded bg-white p-1 space-y-1">
                          <div className="h-1.5 w-3/4 rounded bg-[#0F8B83]" />
                          <div className="h-1.5 w-1/2 rounded bg-[#93C5FD]" />
                        </div>
                      </div>
                      <div className="w-1/2 h-full bg-[#0B1523] p-2 flex flex-col gap-1.5">
                        <div className="h-3.5 rounded bg-[#152740] border border-[#243C59]" />
                        <div className="flex-1 rounded bg-[#152740] p-1 space-y-1">
                          <div className="h-1.5 w-3/4 rounded bg-[#CDECE7]" />
                          <div className="h-1.5 w-1/2 rounded bg-[#93C5FD]/70" />
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        selected ? "text-[#0F8B83]" : isDark ? "text-[#8FA8C6]" : "text-[#7186A5]"
                      }`}
                    />
                    <span className="text-[13.5px] font-bold truncate">
                      {option.label}
                    </span>
                  </div>
                  {selected && (
                    <span className="w-5 h-5 rounded-full bg-[#0F8B83] text-white flex items-center justify-center shrink-0">
                      <Check className="w-3 h-3 stroke-[3]" />
                    </span>
                  )}
                </div>
                <p
                  className={`text-[11.5px] mt-1 leading-snug ${
                    isDark ? "text-[#8FA8C6]" : "text-[#7186A5]"
                  }`}
                >
                  {option.description}
                </p>
              </button>
            );
          })}
        </div>
      </SettingsCard>

      {/* Language & Display Preferences */}
      <SettingsCard
        title="Language & Display Preferences"
        description="Customize your regional language and layout density for daily management."
        icon={Globe}
        footer={
          <>
            <p
              className={`text-xs ${
                isDark ? "text-[#6F8AAD]" : "text-[#7186A5]"
              }`}
            >
              Preferences apply immediately to the live preview below.
            </p>
            <BrandButton onClick={onSave} loading={saving}>
              <Save className="w-3.5 h-3.5" />
              Save Appearance
            </BrandButton>
          </>
        }
      >
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <FieldGroup
              label="Language Selection"
              htmlFor="app-language"
              helper="Used for greeting labels and regional formatting (UI preview)."
            >
              <SelectInput
                id="app-language"
                value={data.language}
                onChange={(e) => onChange({ ...data, language: e.target.value })}
              >
                {LANGUAGE_OPTIONS.map((lang) => (
                  <option key={lang.value} value={lang.value}>
                    {lang.label}
                  </option>
                ))}
              </SelectInput>
            </FieldGroup>

            <FieldGroup
              label="Layout Density"
              helper="Switch between spacious cards and compact tables."
            >
              <div className="grid grid-cols-2 gap-2">
                {(["comfortable", "compact"] as const).map((mode) => {
                  const active = data.density === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => onChange({ ...data, density: mode })}
                      className={`h-11 rounded-xl border text-[13px] font-semibold capitalize transition-all cursor-pointer ${
                        active
                          ? "bg-[#0F8B83] text-[#FFFFFF] border-[#08756E]"
                          : isDark
                          ? "bg-[#0E1A2B] text-[#C4D5E8] border-[#243C59]"
                          : "bg-[#F8FAFD] text-[#1E3A6E] border-[#E1EAF4] hover:border-[#0F8B83]/45"
                      }`}
                    >
                      {mode}
                    </button>
                  );
                })}
              </div>
            </FieldGroup>
          </div>

          <div className="space-y-3">
            <ToggleRow
              icon={Sparkles}
              title="Show Quick Stats Banner"
              description="Display property occupancy and rent snapshot cards at the top of dashboard views."
              checked={data.showQuickStatsBanner}
              onChange={(val) =>
                onChange({ ...data, showQuickStatsBanner: val })
              }
            />
            <ToggleRow
              icon={LayoutDashboard}
              title="High-Contrast Card Borders"
              description="Strengthen card and input borders for sharper visual separation."
              checked={data.highContrastBorders}
              onChange={(val) =>
                onChange({ ...data, highContrastBorders: val })
              }
            />
            <ToggleRow
              icon={Monitor}
              title="Reduce Motion & Transitions"
              description="Minimize slide and scale animations across controls and panels."
              checked={data.reducedMotion}
              onChange={(val) => onChange({ ...data, reducedMotion: val })}
            />
          </div>
        </div>
      </SettingsCard>

      {/* Live Visual Preview */}
      <SettingsCard
        title="Live Dashboard Preview"
        description="Real-time snapshot reflecting your selected theme, language, density, and borders."
        icon={LayoutDashboard}
        badge={<BrandBadge tone="blue">Live Preview</BrandBadge>}
      >
        <div
          className={`rounded-2xl border overflow-hidden transition-all ${
            data.highContrastBorders
              ? isDark
                ? "border-[#3D5C82]"
                : "border-[#AEC5DE]"
              : isDark
              ? "border-[#243C59]"
              : "border-[#E1EAF4]"
          } ${isDark ? "bg-[#0B1523]" : "bg-[#F5F8FC]"}`}
        >
          <div className="flex flex-col sm:flex-row">
            {/* Mini Sidebar */}
            <div className="sm:w-44 bg-gradient-to-b from-[#04241E] via-[#063A32] to-[#084C42] text-[#F5F8FC] p-4 flex sm:flex-col justify-between gap-3">
              <div>
                <p className="text-sm font-extrabold tracking-tight">PG Mitra</p>
                <p className="text-[10px] text-[#CDECE7] mt-0.5 truncate">
                  {pgName || "My Residency"}
                </p>
              </div>
              <div className="flex sm:flex-col gap-1.5 text-[11px] font-semibold">
                <span className="px-2.5 py-1.5 rounded-lg bg-white/15">Overview</span>
                <span className="px-2.5 py-1.5 rounded-lg text-[#F5F8FC]/75 hidden sm:inline">
                  Students
                </span>
                <span className="px-2.5 py-1.5 rounded-lg text-[#F5F8FC]/75 hidden sm:inline">
                  Payments
                </span>
              </div>
            </div>

            {/* Mini Content */}
            <div
              className={`flex-1 space-y-3 ${
                data.density === "compact" ? "p-3.5" : "p-5"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold text-[#0F8B83]">
                    {activeLang.greeting}
                  </p>
                  <p
                    className={`text-sm font-extrabold ${
                      isDark ? "text-[#FFFFFF]" : "text-[#102A56]"
                    }`}
                  >
                    {pgName || "PG Mitra Residency"}
                  </p>
                </div>
                <BrandBadge tone="beige">{data.density}</BrandBadge>
              </div>

              {data.showQuickStatsBanner && (
                <div className="grid grid-cols-3 gap-2.5">
                  {[
                    { label: "Occupancy", value: "92%" },
                    { label: "Collected", value: "₹2.4L" },
                    { label: "Pending", value: "4 Beds" },
                  ].map((s) => (
                    <div
                      key={s.label}
                      className={`rounded-xl border ${
                        data.density === "compact" ? "p-2" : "p-3"
                      } ${
                        isDark
                          ? "bg-[#14243A] border-[#243C59]"
                          : "bg-white border-[#E1EAF4]"
                      }`}
                    >
                      <p
                        className={`text-[10px] font-semibold ${
                          isDark ? "text-[#8FA8C6]" : "text-[#7186A5]"
                        }`}
                      >
                        {s.label}
                      </p>
                      <p className="text-sm font-extrabold mt-0.5 tabular-nums">
                        {s.value}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              <div
                className={`rounded-xl border p-3 flex items-center justify-between gap-2 ${
                  isDark
                    ? "bg-[#14243A] border-[#243C59]"
                    : "bg-white border-[#E1EAF4]"
                }`}
              >
                <span className="text-xs font-medium">
                  Next rent reminder scheduled for the 5th
                </span>
                <BrandBadge tone="blue">Ready</BrandBadge>
              </div>
            </div>
          </div>
        </div>
      </SettingsCard>
    </div>
  );
}
