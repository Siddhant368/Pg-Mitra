"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Eye,
  EyeOff,
  History,
  Info,
  KeyRound,
  Laptop,
  Loader2,
  Lock,
  LogOut,
  ShieldCheck,
  Smartphone,
  Tablet,
} from "lucide-react";
import { getApiErrorMessage, mapActivityStatus, settingsApi } from "../settingsApi";
import type { ActiveSessionItem, LoginActivityItem } from "../types";
import {
  BrandBadge,
  BrandButton,
  ConfirmDialog,
  FieldGroup,
  SettingsCard,
  TextInput,
  useSettingsTheme,
  useSettingsToast,
} from "../ui";

function getPasswordStrength(pw: string) {
  let score = 0;
  if (pw.length >= 8) score += 1;
  if (/[A-Z]/.test(pw)) score += 1;
  if (/[a-z]/.test(pw)) score += 1;
  if (/\d/.test(pw)) score += 1;
  if (/[^A-Za-z0-9]/.test(pw)) score += 1;
  return score;
}

const STRENGTH_META = [
  { label: "Empty", color: "bg-[#E1EAF4]", text: "text-[#7186A5]" },
  { label: "Weak", color: "bg-rose-500", text: "text-rose-600" },
  { label: "Fair", color: "bg-amber-500", text: "text-amber-600" },
  { label: "Good", color: "bg-[#93C5FD]", text: "text-[#1E40AF]" },
  { label: "Strong", color: "bg-emerald-500", text: "text-emerald-600" },
  { label: "Very Strong", color: "bg-[#0F8B83]", text: "text-[#0F8B83]" },
];

function formatRelativeTime(iso?: string): string {
  if (!iso) return "Just now";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

export default function SecurityPrivacySection() {
  const { isDark } = useSettingsTheme();
  const { showToast } = useSettingsToast();

  // Password form state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [pwErrors, setPwErrors] = useState<Record<string, string>>({});
  const [pwSaving, setPwSaving] = useState(false);

  // Real backend security state
  const [loading, setLoading] = useState(true);
  const [twoFactorNote, setTwoFactorNote] = useState(
    "Two-factor authentication requires a TOTP/OTP provider integration before it can be activated."
  );
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
  const [sessions, setSessions] = useState<ActiveSessionItem[]>([]);
  const [activity, setActivity] = useState<LoginActivityItem[]>([]);
  const [actionBusy, setActionBusy] = useState(false);

  const [revokeTarget, setRevokeTarget] = useState<ActiveSessionItem | null>(null);
  const [logoutAllOpen, setLogoutAllOpen] = useState(false);

  const applySecurityPayload = useCallback(
    (
      secRes: Awaited<ReturnType<typeof settingsApi.getSecurity>>,
      sesRes: Awaited<ReturnType<typeof settingsApi.listSessions>>
    ) => {
      setTwoFactorEnabled(Boolean(secRes.data?.twoFactor?.enabled));
      if (secRes.data?.twoFactor?.note) {
        setTwoFactorNote(secRes.data.twoFactor.note);
      }
      setActivity(
        (secRes.data?.recentLoginActivity || []).map((a) => ({
          id: a.id,
          device: a.device,
          browser: a.browser,
          location: a.location,
          ip: a.ip,
          time: formatRelativeTime(a.createdAt),
          status: mapActivityStatus(a.status),
        }))
      );
      setSessions(
        (sesRes.data || []).map((s) => ({
          id: s.id,
          device: s.device,
          deviceType: s.deviceType,
          browser: s.browser,
          location: s.location,
          lastActive: s.isCurrent
            ? "Active now"
            : formatRelativeTime(s.lastActiveAt),
          isCurrent: s.isCurrent,
        }))
      );
    },
    []
  );

  const loadSecurity = useCallback(async () => {
    setLoading(true);
    try {
      const [secRes, sesRes] = await Promise.all([
        settingsApi.getSecurity(),
        settingsApi.listSessions(),
      ]);
      applySecurityPayload(secRes, sesRes);
    } catch (err: unknown) {
      showToast(
        "error",
        "Unable to load security details",
        getApiErrorMessage(err, "Please try again.")
      );
    } finally {
      setLoading(false);
    }
  }, [applySecurityPayload, showToast]);

  useEffect(() => {
    let active = true;
    Promise.all([settingsApi.getSecurity(), settingsApi.listSessions()])
      .then(([secRes, sesRes]) => {
        if (active) applySecurityPayload(secRes, sesRes);
      })
      .catch((err: unknown) => {
        if (active) {
          showToast(
            "error",
            "Unable to load security details",
            getApiErrorMessage(err, "Please try again.")
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [applySecurityPayload, showToast]);

  const strengthScore = useMemo(
    () => (newPassword ? getPasswordStrength(newPassword) : 0),
    [newPassword]
  );
  const strengthInfo = STRENGTH_META[strengthScore];

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pwSaving) return;
    const errs: Record<string, string> = {};
    if (!currentPassword) errs.currentPassword = "Enter your current password.";
    if (newPassword.length < 8) {
      errs.newPassword = "New password must be at least 8 characters.";
    } else if (newPassword === currentPassword) {
      errs.newPassword = "New password must differ from current password.";
    }
    if (confirmPassword !== newPassword) {
      errs.confirmPassword = "Passwords do not match.";
    }
    setPwErrors(errs);
    if (Object.keys(errs).length > 0) {
      showToast("error", "Password check failed", "Please resolve the highlighted fields.");
      return;
    }

    setPwSaving(true);
    try {
      const res = await settingsApi.changePassword({
        currentPassword,
        newPassword,
      });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPwErrors({});
      showToast(
        "success",
        "Password updated",
        res.message || "Your password has been changed securely."
      );
      await loadSecurity();
    } catch (err: unknown) {
      showToast(
        "error",
        "Password update failed",
        getApiErrorMessage(err, "Verify your current password and try again.")
      );
    } finally {
      setPwSaving(false);
    }
  };

  const otherSessionsCount = sessions.filter((s) => !s.isCurrent).length;

  const getDeviceIcon = (type: ActiveSessionItem["deviceType"]) => {
    if (type === "mobile") return Smartphone;
    if (type === "tablet") return Tablet;
    return Laptop;
  };

  return (
    <div className="space-y-5">
      {/* Change Password Card */}
      <form onSubmit={handlePasswordSubmit} noValidate>
        <SettingsCard
          title="Change Password"
          description="Verify your current password to set a new bcrypt-hashed password. Other active sessions will be signed out."
          icon={KeyRound}
          footer={
            <>
              <p
                className={`text-xs ${
                  isDark ? "text-[#6F8AAD]" : "text-[#7186A5]"
                }`}
              >
                Your current session stays signed in with a refreshed JWT token.
              </p>
              <BrandButton type="submit" loading={pwSaving}>
                <Lock className="w-3.5 h-3.5" />
                Update Password
              </BrandButton>
            </>
          }
        >
          <div className="space-y-4 max-w-2xl">
            <FieldGroup
              label="Current Password"
              htmlFor="sec-current-pw"
              required
              error={pwErrors.currentPassword}
            >
              <TextInput
                id="sec-current-pw"
                type={showCurrent ? "text" : "password"}
                icon={Lock}
                value={currentPassword}
                error={Boolean(pwErrors.currentPassword)}
                onChange={(e) => {
                  setCurrentPassword(e.target.value);
                  setPwErrors((p) => ({ ...p, currentPassword: "" }));
                }}
                placeholder="Enter current password"
                trailing={
                  <button
                    type="button"
                    onClick={() => setShowCurrent((s) => !s)}
                    className="p-1.5 rounded-lg text-[#7186A5] hover:text-[#0F8B83] cursor-pointer"
                    aria-label={showCurrent ? "Hide current password" : "Show current password"}
                  >
                    {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                }
              />
            </FieldGroup>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FieldGroup
                label="New Password"
                htmlFor="sec-new-pw"
                required
                error={pwErrors.newPassword}
              >
                <TextInput
                  id="sec-new-pw"
                  type={showNew ? "text" : "password"}
                  icon={KeyRound}
                  value={newPassword}
                  error={Boolean(pwErrors.newPassword)}
                  onChange={(e) => {
                    setNewPassword(e.target.value);
                    setPwErrors((p) => ({ ...p, newPassword: "" }));
                  }}
                  placeholder="Create a strong password"
                  trailing={
                    <button
                      type="button"
                      onClick={() => setShowNew((s) => !s)}
                      className="p-1.5 rounded-lg text-[#7186A5] hover:text-[#0F8B83] cursor-pointer"
                      aria-label={showNew ? "Hide new password" : "Show new password"}
                    >
                      {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  }
                />
              </FieldGroup>

              <FieldGroup
                label="Confirm Password"
                htmlFor="sec-confirm-pw"
                required
                error={pwErrors.confirmPassword}
              >
                <TextInput
                  id="sec-confirm-pw"
                  type={showConfirm ? "text" : "password"}
                  icon={CheckCircle2}
                  value={confirmPassword}
                  error={Boolean(pwErrors.confirmPassword)}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    setPwErrors((p) => ({ ...p, confirmPassword: "" }));
                  }}
                  placeholder="Re-enter new password"
                  trailing={
                    <button
                      type="button"
                      onClick={() => setShowConfirm((s) => !s)}
                      className="p-1.5 rounded-lg text-[#7186A5] hover:text-[#0F8B83] cursor-pointer"
                      aria-label={showConfirm ? "Hide confirm password" : "Show confirm password"}
                    >
                      {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  }
                />
              </FieldGroup>
            </div>

            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between text-[11.5px]">
                <span className={isDark ? "text-[#8FA8C6]" : "text-[#7186A5]"}>
                  Password strength
                </span>
                <span className={`font-bold ${strengthInfo.text}`}>
                  {strengthInfo.label}
                </span>
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {[1, 2, 3, 4, 5].map((step) => (
                  <span
                    key={step}
                    className={`h-1.5 rounded-full transition-colors ${
                      step <= strengthScore
                        ? strengthInfo.color
                        : isDark
                        ? "bg-[#223854]"
                        : "bg-[#EFF4FA]"
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </SettingsCard>
      </form>

      {/* Honest Two-Factor Authentication Foundation Status */}
      <SettingsCard
        title="Two-Factor Authentication (2FA)"
        description="Backend database foundation is in place; external OTP / authenticator integration is required to activate."
        icon={ShieldCheck}
        badge={
          <BrandBadge tone={twoFactorEnabled ? "success" : "beige"}>
            {twoFactorEnabled ? "Enabled" : "Not Configured"}
          </BrandBadge>
        }
      >
        <div
          className={`flex items-start gap-3 p-4 rounded-2xl border ${
            isDark
              ? "bg-[#93C5FD]/10 border-[#93C5FD]/25 text-[#BFDBFE]"
              : "bg-[#EFF6FF] border-[#BFDBFE] text-[#1E40AF]"
          }`}
        >
          <Info className="w-4.5 h-4.5 shrink-0 mt-0.5" />
          <p className="text-xs leading-relaxed">{twoFactorNote}</p>
        </div>
      </SettingsCard>

      {/* Active Sessions */}
      <SettingsCard
        title="Active Sessions"
        description="Live browser and device sessions tracked in MongoDB."
        icon={Laptop}
        badge={<BrandBadge tone="blue">{sessions.length} active</BrandBadge>}
        headerAction={
          <BrandButton
            variant="danger"
            size="sm"
            disabled={otherSessionsCount === 0 || actionBusy}
            onClick={() => setLogoutAllOpen(true)}
          >
            <LogOut className="w-3.5 h-3.5" />
            Logout From All Devices
          </BrandButton>
        }
      >
        {loading ? (
          <div className="py-8 flex items-center justify-center gap-2 text-xs text-[#7186A5]">
            <Loader2 className="w-4 h-4 animate-spin text-[#0F8B83]" />
            <span>Loading active sessions...</span>
          </div>
        ) : sessions.length === 0 ? (
          <p className="py-6 text-center text-xs text-[#7186A5]">
            No active tracked sessions yet. Sessions are recorded when you sign in.
          </p>
        ) : (
          <div className="space-y-3">
            {sessions.map((session) => {
              const Icon = getDeviceIcon(session.deviceType);
              return (
                <div
                  key={session.id}
                  className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl border ${
                    session.isCurrent
                      ? isDark
                        ? "bg-[#0F8B83]/12 border-[#0F8B83]/40"
                        : "bg-[#E8F7F5] border-[#0F8B83]/20"
                      : isDark
                      ? "bg-[#0E1A2B] border-[#20344D]"
                      : "bg-[#F8FAFD] border-[#E1EAF4]"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        session.isCurrent
                          ? "bg-[#0F8B83] text-white"
                          : isDark
                          ? "bg-white/8 text-[#C4D5E8]"
                          : "bg-white border border-[#E1EAF4] text-[#334E73]"
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center flex-wrap gap-2">
                        <p className="text-[13.5px] font-bold truncate">
                          {session.device}
                        </p>
                        {session.isCurrent && (
                          <BrandBadge tone="success">Current Session</BrandBadge>
                        )}
                      </div>
                      <p
                        className={`text-xs mt-0.5 truncate ${
                          isDark ? "text-[#8FA8C6]" : "text-[#7186A5]"
                        }`}
                      >
                        {session.browser} · {session.lastActive}
                      </p>
                    </div>
                  </div>
                  {!session.isCurrent && (
                    <BrandButton
                      variant="outline"
                      size="sm"
                      disabled={actionBusy}
                      onClick={() => setRevokeTarget(session)}
                    >
                      Revoke
                    </BrandButton>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </SettingsCard>

      {/* Recent Login Activity */}
      <SettingsCard
        title="Recent Login Activity"
        description="Security audit log of sign-ins, failed attempts, and password changes."
        icon={History}
      >
        {loading ? (
          <div className="py-8 flex items-center justify-center gap-2 text-xs text-[#7186A5]">
            <Loader2 className="w-4 h-4 animate-spin text-[#0F8B83]" />
            <span>Loading activity...</span>
          </div>
        ) : activity.length === 0 ? (
          <p className="py-6 text-center text-xs text-[#7186A5]">
            No login events recorded yet. Events are logged automatically on future sign-ins.
          </p>
        ) : (
          <div className="divide-y divide-[#EFF4FA]/70">
            {activity.map((item) => (
              <div
                key={item.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-3.5 first:pt-0 last:pb-0"
              >
                <div className="space-y-0.5 min-w-0">
                  <p className="text-[13.5px] font-semibold">
                    {item.device}{" "}
                    <span
                      className={`font-normal text-xs ${
                        isDark ? "text-[#8FA8C6]" : "text-[#7186A5]"
                      }`}
                    >
                      ({item.browser})
                    </span>
                  </p>
                  <p
                    className={`text-xs ${
                      isDark ? "text-[#6F8AAD]" : "text-[#7186A5]"
                    }`}
                  >
                    {item.location} · IP {item.ip}
                  </p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span
                    className={`text-[11.5px] tabular-nums ${
                      isDark ? "text-[#8FA8C6]" : "text-[#7186A5]"
                    }`}
                  >
                    {item.time}
                  </span>
                  <BrandBadge
                    tone={
                      item.status === "Success"
                        ? "success"
                        : item.status === "New Device"
                        ? "blue"
                        : "danger"
                    }
                  >
                    {item.status}
                  </BrandBadge>
                </div>
              </div>
            ))}
          </div>
        )}
      </SettingsCard>

      <ConfirmDialog
        isOpen={Boolean(revokeTarget)}
        onClose={() => setRevokeTarget(null)}
        title="Revoke Active Session?"
        message={`Sign out "${revokeTarget?.device ?? "this device"}" immediately?`}
        confirmLabel="Revoke Session"
        loading={actionBusy}
        onConfirm={async () => {
          if (!revokeTarget) return;
          setActionBusy(true);
          try {
            await settingsApi.revokeSession(revokeTarget.id);
            setSessions((prev) => prev.filter((s) => s.id !== revokeTarget.id));
            showToast("info", "Session revoked", `${revokeTarget.device} signed out.`);
            setRevokeTarget(null);
          } catch (err: unknown) {
            showToast("error", "Revoke failed", getApiErrorMessage(err, "Please try again."));
          } finally {
            setActionBusy(false);
          }
        }}
      />

      <ConfirmDialog
        isOpen={logoutAllOpen}
        onClose={() => setLogoutAllOpen(false)}
        title="Logout From All Devices?"
        message={`This revokes ${otherSessionsCount} other session(s) and invalidates older tokens while keeping your current session signed in.`}
        confirmLabel="Logout All Other Devices"
        loading={actionBusy}
        onConfirm={async () => {
          setActionBusy(true);
          try {
            const res = await settingsApi.logoutAllDevices();
            showToast(
              "success",
              "Other sessions signed out",
              `${res.data.revokedCount} session(s) revoked.`
            );
            setLogoutAllOpen(false);
            await loadSecurity();
          } catch (err: unknown) {
            showToast("error", "Action failed", getApiErrorMessage(err, "Please try again."));
          } finally {
            setActionBusy(false);
          }
        }}
      />
    </div>
  );
}
