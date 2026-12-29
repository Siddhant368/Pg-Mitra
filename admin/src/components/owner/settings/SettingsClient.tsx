"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  AlertCircle,
  Bell,
  Building2,
  CheckCircle2,
  ChevronRight,
  Clock,
  CreditCard,
  LifeBuoy,
  Loader2,
  Lock,
  Palette,
  Plus,
  RefreshCw,
  Save,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  UserCircle2,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { INITIAL_SETTINGS_STATE } from "./mockData";
import { fromBackendPgType, getApiErrorMessage, settingsApi } from "./settingsApi";
import type { AllSettingsState, SettingsTabId } from "./types";
import {
  BrandBadge,
  BrandButton,
  SettingsThemeProvider,
  SettingsToastProvider,
  useSettingsToast,
} from "./ui";
import GeneralSettingsSection from "./sections/GeneralSettingsSection";
import PgInformationSection from "./sections/PgInformationSection";
import ProfileSettingsSection from "./sections/ProfileSettingsSection";
import PaymentSettingsSection from "./sections/PaymentSettingsSection";
import NotificationSettingsSection from "./sections/NotificationSettingsSection";
import StaffPermissionsSection from "./sections/StaffPermissionsSection";
import SecurityPrivacySection from "./sections/SecurityPrivacySection";
import AppearanceSettingsSection from "./sections/AppearanceSettingsSection";
import HelpSupportSection from "./sections/HelpSupportSection";

interface NavItem {
  id: SettingsTabId;
  label: string;
  shortDesc: string;
  icon: React.ComponentType<{ className?: string }>;
  requiresPg?: boolean;
}

const SETTINGS_NAV: NavItem[] = [
  { id: "general", label: "General Settings", shortDesc: "Brand, type & address", icon: SlidersHorizontal, requiresPg: true },
  { id: "pg-info", label: "PG Information", shortDesc: "Capacity, rules & photos", icon: Building2, requiresPg: true },
  { id: "profile", label: "Profile Settings", shortDesc: "Admin photo & contact", icon: UserCircle2 },
  { id: "payments", label: "Payment Settings", shortDesc: "Rent, dues & methods", icon: CreditCard, requiresPg: true },
  { id: "notifications", label: "Notification Settings", shortDesc: "Alerts & channels", icon: Bell, requiresPg: true },
  { id: "staff", label: "Staff & Permissions", shortDesc: "Roles & access control", icon: ShieldCheck, requiresPg: true },
  { id: "security", label: "Security & Privacy", shortDesc: "Password, 2FA & sessions", icon: Lock },
  { id: "appearance", label: "Appearance", shortDesc: "Theme, language & layout", icon: Palette },
  { id: "help", label: "Help & Support", shortDesc: "Guides, FAQs & policies", icon: LifeBuoy },
];

function formatSavedTime(date: Date | null): string {
  if (!date || Number.isNaN(date.getTime())) return "Not saved yet";
  return date.toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

function subscribeColorScheme(callback: () => void) {
  if (typeof window === "undefined" || !window.matchMedia) return () => {};
  const mq = window.matchMedia("(prefers-color-scheme: dark)");
  mq.addEventListener("change", callback);
  return () => mq.removeEventListener("change", callback);
}

function getColorSchemeSnapshot(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

function getColorSchemeServerSnapshot(): boolean {
  return false;
}

function SettingsWorkspaceInner({
  settings,
  setSettings,
  savedState,
  setSavedState,
  hasPg,
  loadingInitial,
  loadError,
  onReload,
  lastSavedAt,
  setLastSavedAt,
  isDark,
}: {
  settings: AllSettingsState;
  setSettings: React.Dispatch<React.SetStateAction<AllSettingsState>>;
  savedState: AllSettingsState;
  setSavedState: React.Dispatch<React.SetStateAction<AllSettingsState>>;
  hasPg: boolean;
  loadingInitial: boolean;
  loadError: string | null;
  onReload: () => Promise<void>;
  lastSavedAt: Date | null;
  setLastSavedAt: React.Dispatch<React.SetStateAction<Date | null>>;
  isDark: boolean;
}) {
  const { user, setUser } = useAuth();
  const { showToast } = useSettingsToast();

  const [activeTab, setActiveTab] = useState<SettingsTabId>("general");
  const [saving, setSaving] = useState(false);
  const contentTopRef = useRef<HTMLDivElement>(null);

  const isDirty = useMemo(
    () => JSON.stringify(settings) !== JSON.stringify(savedState),
    [settings, savedState]
  );

  const activeMeta = useMemo(
    () => SETTINGS_NAV.find((item) => item.id === activeTab) || SETTINGS_NAV[0],
    [activeTab]
  );

  const accountRoleLabel =
    user?.role === "SUPER_ADMIN" ? "Super Admin" : "PG Admin";

  const handleTabChange = (tab: SettingsTabId) => {
    setActiveTab(tab);
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      contentTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const saveSection = async (tab: SettingsTabId) => {
    if (saving) return;
    if (["staff", "security", "help"].includes(tab)) {
      showToast(
        "info",
        "Manage directly in this section",
        `Use the action buttons inside ${activeMeta.label} to save changes.`
      );
      return;
    }

    if (activeMeta.requiresPg && !hasPg) {
      showToast(
        "warning",
        "Add a PG property first",
        "Create your PG before saving property-specific settings."
      );
      return;
    }

    setSaving(true);
    try {
      if (tab === "general") {
        const res = await settingsApi.updateGeneral(settings.general);
        if (res.data) {
          const nextGen = {
            ...settings.general,
            pgName: res.data.pgName,
            pgType: fromBackendPgType(res.data.pgType),
            contactNumber: res.data.contactNumber,
            emailAddress: res.data.emailAddress,
            address: res.data.address,
            city: res.data.city,
            state: res.data.state,
            pinCode: res.data.pinCode,
            description: res.data.description,
            logoUrl: res.data.logoUrl ?? null,
          };
          setSettings((p) => ({ ...p, general: nextGen }));
          setSavedState((p) => ({ ...p, general: nextGen }));
        }
        showToast("success", "General settings saved", res.message);
      } else if (tab === "pg-info") {
        const res = await settingsApi.updateProperty(settings.pgInfo);
        if (res.data) {
          const nextProp = {
            propertyName: res.data.propertyName,
            totalFloors: res.data.totalFloors,
            totalRooms: res.data.totalRooms,
            totalBeds: res.data.totalBeds,
            facilities: res.data.facilities || [],
            rules: res.data.rules || [],
            checkInTime: res.data.checkInTime || "10:00",
            checkOutTime: res.data.checkOutTime || "11:00",
            images: res.data.images || [],
          };
          setSettings((p) => ({ ...p, pgInfo: nextProp }));
          setSavedState((p) => ({ ...p, pgInfo: nextProp }));
        }
        showToast("success", "PG information saved", res.message);
      } else if (tab === "profile") {
        const res = await settingsApi.updateProfile(settings.profile);
        if (res.data) {
          const nextProfile = {
            fullName: res.data.name,
            email: res.data.email,
            mobileNumber: res.data.phone || "",
            designation: res.data.designation || "PG Owner & Administrator",
            avatarUrl: res.data.avatarUrl ?? null,
          };
          setSettings((p) => ({ ...p, profile: nextProfile }));
          setSavedState((p) => ({ ...p, profile: nextProfile }));
          if (user) {
            setUser({ ...user, name: res.data.name, email: res.data.email });
          }
        }
        showToast("success", "Profile updated", res.message);
      } else if (tab === "payments") {
        const res = await settingsApi.updatePayment(settings.payments);
        if (res.data) {
          setSettings((p) => ({ ...p, payments: res.data }));
          setSavedState((p) => ({ ...p, payments: res.data }));
        }
        showToast("success", "Payment settings saved", res.message);
      } else if (tab === "notifications") {
        const res = await settingsApi.updateNotifications(settings.notifications);
        if (res.data) {
          const nextNotif = {
            paymentDueReminders: res.data.paymentDueReminders,
            overduePaymentAlerts: res.data.overduePaymentAlerts,
            successfulPaymentNotifications: res.data.successfulPaymentNotifications,
            newStudentRegistrationAlerts: res.data.newStudentRegistrationAlerts,
            studentLeaveRequestNotifications: res.data.studentLeaveRequestNotifications,
            generalAnnouncements: res.data.generalAnnouncements,
            emailNotifications: res.data.emailNotifications,
            whatsappNotifications: res.data.whatsappNotifications,
            inAppNotifications: res.data.inAppNotifications,
          };
          setSettings((p) => ({ ...p, notifications: nextNotif }));
          setSavedState((p) => ({ ...p, notifications: nextNotif }));
        }
        showToast("success", "Notification preferences saved", res.message);
      } else if (tab === "appearance") {
        const res = await settingsApi.updateAppearance(settings.appearance);
        if (res.data) {
          const nextApp = {
            theme: res.data.theme,
            language: res.data.language,
            density: res.data.density,
            showQuickStatsBanner: res.data.showQuickStatsBanner,
            reducedMotion: res.data.reducedMotion,
            showSidebarLabels: res.data.showSidebarLabels,
            highContrastBorders: res.data.highContrastBorders,
          };
          setSettings((p) => ({ ...p, appearance: nextApp }));
          setSavedState((p) => ({ ...p, appearance: nextApp }));
        }
        showToast("success", "Appearance preferences saved", res.message);
      }
      setLastSavedAt(new Date());
    } catch (err: unknown) {
      showToast(
        "error",
        "Unable to save settings",
        getApiErrorMessage(err, "Please check your inputs and try again.")
      );
    } finally {
      setSaving(false);
    }
  };

  const handleResetGeneral = () => {
    setSettings((prev) => ({ ...prev, general: { ...savedState.general } }));
    showToast("info", "General Settings reverted", "Restored last saved values.");
  };

  return (
    <div
      className={`min-h-full w-full transition-colors duration-250 overflow-x-clip ${
        isDark ? "bg-[#0B1523] text-[#F5F8FC]" : "bg-[#F5F8FC] text-[#102A56]"
      }`}
    >
      <div
        aria-hidden="true"
        className="h-1 w-full bg-gradient-to-r from-[#063A32] via-[#0F8B83] to-[#34D399]"
      />

      <div className="max-w-[1340px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7 space-y-6">
        {/* Page Header — Photo-Backed Emerald-Teal SaaS Banner */}
        <header className="relative overflow-hidden rounded-2xl border border-[#08756E]/35 bg-gradient-to-r from-[#04241E] via-[#063A32] to-[#084C42] text-white p-5 sm:p-6 shadow-[0_14px_38px_-14px_rgba(4,36,30,0.45)]">
          <Image
            src="/images/pgs-hero.jpg"
            alt="PG Mitra residency backdrop"
            fill
            sizes="(max-width: 1340px) 100vw, 1340px"
            priority
            className="object-cover object-[70%_48%] opacity-35 pointer-events-none select-none"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#04241E]/95 via-[#063A32]/84 to-[#084C42]/50 pointer-events-none"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 right-16 w-64 h-64 rounded-full bg-[#34D399]/18 blur-3xl"
          />

          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-2 min-w-0">
              <nav aria-label="Settings breadcrumb" className="flex items-center gap-1.5 text-xs font-medium">
                <Link
                  href="/owner/dashboard"
                  className="text-[#CBE7DF] transition-colors hover:text-[#34D399]"
                >
                  Dashboard
                </Link>
                <ChevronRight className="w-3.5 h-3.5 text-[#7EB9AC]" />
                <span className="font-bold text-[#34D399]">Settings</span>
              </nav>

              <div className="flex items-start sm:items-center gap-3.5">
                <div className="w-11 h-11 rounded-2xl bg-white/14 backdrop-blur-xs border border-white/20 text-[#34D399] flex items-center justify-center shrink-0 shadow-lg shadow-black/20">
                  <Settings className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center flex-wrap gap-2">
                    <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight leading-tight text-white">
                      Settings
                    </h1>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#34D399]/18 text-[#A7F3D0] border border-[#34D399]/35 whitespace-nowrap">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#34D399]" />
                      Connected to MongoDB
                    </span>
                  </div>
                  <p className="text-xs sm:text-[13.5px] mt-0.5 leading-relaxed text-[#D7F0E9]">
                    Manage your PG, account and application preferences.
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-3 shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-white/12">
              <div
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-medium backdrop-blur-xs ${
                  isDirty
                    ? "bg-amber-400/20 border-amber-300/40 text-amber-100"
                    : "bg-white/10 border-white/16 text-[#E8F7F3]"
                }`}
              >
                {isDirty ? (
                  <>
                    <span className="w-2 h-2 rounded-full bg-amber-300 animate-pulse" />
                    <span>Unsaved changes</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#34D399] shrink-0" />
                    <Clock className="w-3.5 h-3.5 shrink-0 opacity-75" />
                    <span className="tabular-nums">
                      Last saved: {formatSavedTime(lastSavedAt)}
                    </span>
                  </>
                )}
              </div>

              <button
                type="button"
                onClick={() => saveSection(activeTab)}
                disabled={loadingInitial || saving}
                className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 px-4.5 rounded-xl bg-white hover:bg-[#E8F7F5] text-[#063A32] font-bold text-[13px] shadow-lg shadow-black/20 transition-all cursor-pointer active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed whitespace-nowrap"
              >
                {saving ? (
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                ) : (
                  <Save className="w-4 h-4 shrink-0" />
                )}
                <span>Save Changes</span>
              </button>
            </div>
          </div>
        </header>

        {/* API Load Error Banner */}
        {loadError && (
          <div className="rounded-2xl border border-rose-200 bg-[#FEF2F2] text-rose-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 text-xs">
              <AlertCircle className="w-4.5 h-4.5 shrink-0 mt-0.5 text-rose-600" />
              <div>
                <p className="font-bold">Could not load settings from server</p>
                <p className="mt-0.5 opacity-90">{loadError}</p>
              </div>
            </div>
            <BrandButton variant="outline" size="sm" onClick={onReload}>
              <RefreshCw className="w-3.5 h-3.5" />
              Retry
            </BrandButton>
          </div>
        )}

        {/* No-PG Onboarding Banner */}
        {!loadingInitial && !loadError && !hasPg && (
          <div className="rounded-2xl border border-[#A7E2DC] bg-[#E8F7F5] text-[#063A32] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 text-xs">
              <Building2 className="w-4.5 h-4.5 shrink-0 mt-0.5 text-[#0F8B83]" />
              <div>
                <p className="font-bold">No PG property registered yet</p>
                <p className="mt-0.5">
                  Profile, Appearance, Security, and Support work immediately. Add your first PG to unlock property, rent, notification, and staff settings.
                </p>
              </div>
            </div>
            <Link
              href="/owner/pgs/add"
              className="inline-flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-lg bg-[#0F8B83] hover:bg-[#08756E] text-white text-xs font-semibold shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Your PG
            </Link>
          </div>
        )}

        {/* Mobile / Tablet Horizontal Scrollable Navigation */}
        <div className="lg:hidden -mx-4 px-4 sm:-mx-6 sm:px-6 overflow-x-auto no-scrollbar">
          <div role="tablist" aria-label="Settings sections" className="flex items-center gap-2 pb-1 w-max">
            {SETTINGS_NAV.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleTabChange(item.id)}
                  className={`inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl border text-xs font-semibold whitespace-nowrap transition-all cursor-pointer shrink-0 active:scale-[0.98] ${
                    active
                      ? "bg-[#0F8B83] text-[#FFFFFF] border-[#08756E] shadow-[0_6px_16px_-6px_rgba(15,139,131,0.5)]"
                      : isDark
                      ? "bg-[#112033] text-[#C4D5E8] border-[#223854]"
                      : "bg-white text-[#334E73] border-[#E1EAF4] hover:border-[#0F8B83]/40"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Two-Column Settings Layout */}
        <div className="flex flex-col lg:flex-row items-start gap-6">
          <aside aria-label="Settings navigation" className="hidden lg:block w-[272px] shrink-0 lg:sticky lg:top-5 space-y-4">
            <nav
              role="tablist"
              aria-orientation="vertical"
              className={`rounded-2xl border p-2.5 space-y-1 ${
                isDark
                  ? "bg-[#112033] border-[#223854] shadow-[0_10px_28px_rgba(0,0,0,0.28)]"
                  : "bg-white border-[#E1EAF4] shadow-[0_1px_2px_rgba(16,42,86,0.03),0_10px_28px_-14px_rgba(15,139,131,0.09)]"
              }`}
            >
              {SETTINGS_NAV.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => handleTabChange(item.id)}
                    className={`relative w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-all cursor-pointer group ${
                      active
                        ? "bg-[#0F8B83] text-[#FFFFFF] shadow-[0_6px_16px_-6px_rgba(15,139,131,0.55)]"
                        : isDark
                        ? "text-[#E2ECF7] hover:bg-white/[0.06]"
                        : "text-[#102A56] hover:bg-[#F5F8FC]"
                    }`}
                  >
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                        active
                          ? "bg-white/16 text-[#FFFFFF]"
                          : isDark
                          ? "bg-white/[0.06] text-[#8FA8C6] group-hover:text-[#CDECE7]"
                          : "bg-[#E8F7F5] border border-[#A7E2DC] text-[#0F8B83]"
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-bold leading-tight truncate">{item.label}</p>
                      <p className={`text-[10.5px] mt-0.5 truncate ${active ? "text-[#CDECE7]" : isDark ? "text-[#6F8AAD]" : "text-[#7186A5]"}`}>
                        {item.shortDesc}
                      </p>
                    </div>
                    <ChevronRight className={`w-3.5 h-3.5 shrink-0 transition-transform ${active ? "text-[#CDECE7] translate-x-0.5" : "opacity-0 group-hover:opacity-60"}`} />
                  </button>
                );
              })}
            </nav>

            <div className={`rounded-2xl border overflow-hidden ${isDark ? "bg-[#112033] border-[#223854]" : "bg-white border-[#E1EAF4] shadow-[0_6px_22px_-12px_rgba(16,42,86,0.18)]"}`}>
              <div className="relative h-28 w-full overflow-hidden">
                <Image
                  src="/images/pg-exterior-1.jpg"
                  alt={settings.general.pgName || "Active PG property"}
                  fill
                  sizes="272px"
                  className="object-cover"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#04241E]/85 via-[#04241E]/30 to-transparent"
                />
                <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#04241E]/70 backdrop-blur-xs border border-[#34D399]/35 text-[9.5px] font-bold uppercase tracking-wider text-[#A7F3D0]">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#34D399]" />
                    Active Property
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-white/85 text-[#063A32] text-[10px] font-bold">
                    v2.4.0
                  </span>
                </div>
                <p className="absolute bottom-2.5 left-3 right-3 text-[13.5px] font-extrabold text-white truncate drop-shadow-xs">
                  {hasPg ? settings.general.pgName || "My PG" : "No PG yet"}
                </p>
              </div>
              <div className="p-3 flex items-center justify-between gap-2">
                <p className={`text-[11.5px] truncate ${isDark ? "text-[#8FA8C6]" : "text-[#7186A5]"}`}>
                  {hasPg
                    ? `${settings.general.pgType} · ${settings.general.city}, ${settings.general.state}`
                    : "Create a PG to get started"}
                </p>
                {hasPg && (
                  <BrandBadge tone="beige">{settings.general.pgType}</BrandBadge>
                )}
              </div>
            </div>
          </aside>

          <div ref={contentTopRef} role="tabpanel" aria-label={activeMeta.label} className="flex-1 min-w-0 w-full space-y-5 scroll-mt-6">
            <div className="flex items-center justify-between gap-3 px-1">
              <div className="flex items-center gap-2.5 min-w-0">
                <activeMeta.icon className="w-4.5 h-4.5 text-[#0F8B83] shrink-0" />
                <h2 className="text-base sm:text-lg font-extrabold tracking-tight truncate">
                  {activeMeta.label}
                </h2>
              </div>
              <span className={`text-[11.5px] font-medium hidden sm:inline ${isDark ? "text-[#8FA8C6]" : "text-[#7186A5]"}`}>
                {activeMeta.shortDesc}
              </span>
            </div>

            {loadingInitial ? (
              <div
                className={`rounded-2xl border p-14 flex flex-col items-center justify-center gap-3 ${
                  isDark ? "bg-[#112033] border-[#223854]" : "bg-white border-[#E1EAF4]"
                }`}
              >
                <Loader2 className="w-7 h-7 animate-spin text-[#0F8B83]" />
                <p className={`text-xs font-semibold ${isDark ? "text-[#BDD0E6]" : "text-[#7186A5]"}`}>
                  Loading your PG settings...
                </p>
              </div>
            ) : (
              <div key={activeTab} className="animate-in fade-in duration-200">
                {activeTab === "general" && (
                  hasPg ? (
                    <GeneralSettingsSection
                      data={settings.general}
                      onChange={(general) => setSettings((prev) => ({ ...prev, general }))}
                      onSave={() => saveSection("general")}
                      onReset={handleResetGeneral}
                      saving={saving}
                      isDirty={isDirty}
                    />
                  ) : (
                    <div className={`rounded-2xl border p-10 text-center space-y-3 ${isDark ? "bg-[#112033] border-[#223854]" : "bg-white border-[#E1EAF4]"}`}>
                      <Building2 className="w-8 h-8 mx-auto text-[#0F8B83]" />
                      <p className="text-sm font-bold">Create your first PG to edit General Settings</p>
                      <Link href="/owner/pgs/add" className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl bg-[#0F8B83] text-white text-xs font-semibold">
                        <Plus className="w-4 h-4" />
                        Add New PG
                      </Link>
                    </div>
                  )
                )}

                {activeTab === "pg-info" && (
                  hasPg ? (
                    <PgInformationSection
                      data={settings.pgInfo}
                      onChange={(pgInfo) => setSettings((prev) => ({ ...prev, pgInfo }))}
                      onSave={() => saveSection("pg-info")}
                      saving={saving}
                    />
                  ) : (
                    <div className={`rounded-2xl border p-10 text-center text-xs ${isDark ? "bg-[#112033] border-[#223854] text-[#8FA8C6]" : "bg-white border-[#E1EAF4] text-[#7186A5]"}`}>
                      Add a PG property first to configure capacity, facilities, rules, and images.
                    </div>
                  )
                )}

                {activeTab === "profile" && (
                  <ProfileSettingsSection
                    data={settings.profile}
                    accountRoleLabel={accountRoleLabel}
                    onChange={(profile) => setSettings((prev) => ({ ...prev, profile }))}
                    onSave={() => saveSection("profile")}
                    saving={saving}
                  />
                )}

                {activeTab === "payments" && (
                  hasPg ? (
                    <PaymentSettingsSection
                      data={settings.payments}
                      onChange={(payments) => setSettings((prev) => ({ ...prev, payments }))}
                      onSave={() => saveSection("payments")}
                      saving={saving}
                    />
                  ) : (
                    <div className={`rounded-2xl border p-10 text-center text-xs ${isDark ? "bg-[#112033] border-[#223854] text-[#8FA8C6]" : "bg-white border-[#E1EAF4] text-[#7186A5]"}`}>
                      Add a PG property first to configure student rent and payment settings.
                    </div>
                  )
                )}

                {activeTab === "notifications" && (
                  hasPg ? (
                    <NotificationSettingsSection
                      data={settings.notifications}
                      onChange={(notifications) => setSettings((prev) => ({ ...prev, notifications }))}
                      onSave={() => saveSection("notifications")}
                      saving={saving}
                    />
                  ) : (
                    <div className={`rounded-2xl border p-10 text-center text-xs ${isDark ? "bg-[#112033] border-[#223854] text-[#8FA8C6]" : "bg-white border-[#E1EAF4] text-[#7186A5]"}`}>
                      Add a PG property first to configure PG notification preferences.
                    </div>
                  )
                )}

                {activeTab === "staff" && <StaffPermissionsSection hasPg={hasPg} />}

                {activeTab === "security" && <SecurityPrivacySection />}

                {activeTab === "appearance" && (
                  <AppearanceSettingsSection
                    data={settings.appearance}
                    pgName={settings.general.pgName}
                    onChange={(appearance) => setSettings((prev) => ({ ...prev, appearance }))}
                    onSave={() => saveSection("appearance")}
                    saving={saving}
                  />
                )}

                {activeTab === "help" && <HelpSupportSection />}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function SettingsClient() {
  const [settings, setSettings] = useState<AllSettingsState>(INITIAL_SETTINGS_STATE);
  const [savedState, setSavedState] = useState<AllSettingsState>(INITIAL_SETTINGS_STATE);
  const [hasPg, setHasPg] = useState(true);
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);

  const prefersDark = useSyncExternalStore(
    subscribeColorScheme,
    getColorSchemeSnapshot,
    getColorSchemeServerSnapshot
  );

  const applySettingsPayload = useCallback(
    (d: Awaited<ReturnType<typeof settingsApi.getAll>>["data"]) => {
      setHasPg(Boolean(d.hasPg));

      const hydrated: AllSettingsState = {
        general: d.general
          ? {
              pgName: d.general.pgName || "",
              pgType: fromBackendPgType(d.general.pgType),
              contactNumber: d.general.contactNumber || "",
              emailAddress: d.general.emailAddress || "",
              address: d.general.address || "",
              city: d.general.city || "",
              state: d.general.state || "Maharashtra",
              pinCode: d.general.pinCode || "",
              description: d.general.description || "",
              logoUrl: d.general.logoUrl ?? null,
            }
          : INITIAL_SETTINGS_STATE.general,
        pgInfo: d.property
          ? {
              propertyName: d.property.propertyName || "",
              totalFloors: d.property.totalFloors ?? 1,
              totalRooms: d.property.totalRooms ?? 0,
              totalBeds: d.property.totalBeds ?? 0,
              facilities: d.property.facilities || [],
              rules: d.property.rules || [],
              checkInTime: d.property.checkInTime || "10:00",
              checkOutTime: d.property.checkOutTime || "11:00",
              images: d.property.images || [],
            }
          : INITIAL_SETTINGS_STATE.pgInfo,
        profile: {
          fullName: d.profile.name || "",
          email: d.profile.email || "",
          mobileNumber: d.profile.phone || "",
          designation: d.profile.designation || "PG Owner & Administrator",
          avatarUrl: d.profile.avatarUrl ?? null,
        },
        payments: d.payment
          ? {
              defaultMonthlyRent: d.payment.defaultMonthlyRent ?? 8500,
              paymentDueDate: d.payment.paymentDueDate ?? 5,
              latePaymentFee: d.payment.latePaymentFee ?? 0,
              gracePeriodDays: d.payment.gracePeriodDays ?? 3,
              enableOnlinePayments: d.payment.enableOnlinePayments ?? true,
              enableCashPayments: d.payment.enableCashPayments ?? true,
              enableUpiPayments: d.payment.enableUpiPayments ?? true,
              autoInvoiceGeneration: Boolean(d.payment.autoInvoiceGeneration),
              autoPaymentReminder: Boolean(d.payment.autoPaymentReminder),
            }
          : INITIAL_SETTINGS_STATE.payments,
        notifications: d.notifications
          ? {
              paymentDueReminders: d.notifications.paymentDueReminders ?? true,
              overduePaymentAlerts: d.notifications.overduePaymentAlerts ?? true,
              successfulPaymentNotifications:
                d.notifications.successfulPaymentNotifications ?? true,
              newStudentRegistrationAlerts:
                d.notifications.newStudentRegistrationAlerts ?? true,
              studentLeaveRequestNotifications:
                d.notifications.studentLeaveRequestNotifications ?? true,
              generalAnnouncements: d.notifications.generalAnnouncements ?? true,
              emailNotifications: d.notifications.emailNotifications ?? true,
              whatsappNotifications: d.notifications.whatsappNotifications ?? true,
              inAppNotifications: d.notifications.inAppNotifications ?? true,
            }
          : INITIAL_SETTINGS_STATE.notifications,
        appearance: d.appearance
          ? {
              theme: d.appearance.theme || "light",
              language: d.appearance.language || "English (India)",
              density: d.appearance.density || "comfortable",
              showQuickStatsBanner: d.appearance.showQuickStatsBanner ?? true,
              reducedMotion: d.appearance.reducedMotion ?? false,
              showSidebarLabels: d.appearance.showSidebarLabels ?? true,
              highContrastBorders: d.appearance.highContrastBorders ?? false,
            }
          : INITIAL_SETTINGS_STATE.appearance,
      };

      setSettings(hydrated);
      setSavedState(hydrated);
      setLastSavedAt(d.lastSavedAt ? new Date(d.lastSavedAt) : null);
    },
    []
  );

  const loadAll = useCallback(async () => {
    setLoadingInitial(true);
    setLoadError(null);
    try {
      const res = await settingsApi.getAll();
      applySettingsPayload(res.data);
    } catch (err: unknown) {
      setLoadError(
        getApiErrorMessage(
          err,
          "Please ensure the PG Mitra backend server is running."
        )
      );
    } finally {
      setLoadingInitial(false);
    }
  }, [applySettingsPayload]);

  useEffect(() => {
    let active = true;
    settingsApi
      .getAll()
      .then((res) => {
        if (active) applySettingsPayload(res.data);
      })
      .catch((err: unknown) => {
        if (active) {
          setLoadError(
            getApiErrorMessage(
              err,
              "Please ensure the PG Mitra backend server is running."
            )
          );
        }
      })
      .finally(() => {
        if (active) setLoadingInitial(false);
      });
    return () => {
      active = false;
    };
  }, [applySettingsPayload]);

  const isDark =
    settings.appearance.theme === "dark" ||
    (settings.appearance.theme === "system" && prefersDark);

  return (
    <SettingsThemeProvider
      value={{
        isDark,
        density: settings.appearance.density,
        highContrastBorders: settings.appearance.highContrastBorders,
        reducedMotion: settings.appearance.reducedMotion,
      }}
    >
      <SettingsToastProvider>
        <SettingsWorkspaceInner
          settings={settings}
          setSettings={setSettings}
          savedState={savedState}
          setSavedState={setSavedState}
          hasPg={hasPg}
          loadingInitial={loadingInitial}
          loadError={loadError}
          onReload={loadAll}
          lastSavedAt={lastSavedAt}
          setLastSavedAt={setLastSavedAt}
          isDark={isDark}
        />
      </SettingsToastProvider>
    </SettingsThemeProvider>
  );
}
