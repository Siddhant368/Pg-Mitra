"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Info,
  Loader2,
  X,
} from "lucide-react";
import type { DensityPreference } from "./types";

/* -------------------------------------------------------------------------- */
/*  Theme & Display Context (strictly scoped to the Settings Dashboard)       */
/* -------------------------------------------------------------------------- */

interface SettingsThemeContextValue {
  isDark: boolean;
  density: DensityPreference;
  highContrastBorders: boolean;
  reducedMotion: boolean;
}

const SettingsThemeContext = createContext<SettingsThemeContextValue>({
  isDark: false,
  density: "comfortable",
  highContrastBorders: false,
  reducedMotion: false,
});

export function SettingsThemeProvider({
  value,
  children,
}: {
  value: SettingsThemeContextValue;
  children: React.ReactNode;
}) {
  return (
    <SettingsThemeContext.Provider value={value}>
      {children}
    </SettingsThemeContext.Provider>
  );
}

export function useSettingsTheme() {
  return useContext(SettingsThemeContext);
}

/* -------------------------------------------------------------------------- */
/*  Toast Notifications (scoped to Settings Page)                             */
/* -------------------------------------------------------------------------- */

export type ToastVariant = "success" | "error" | "warning" | "info";

interface ToastItem {
  id: string;
  variant: ToastVariant;
  title: string;
  description?: string;
}

interface SettingsToastContextValue {
  showToast: (variant: ToastVariant, title: string, description?: string) => void;
}

const SettingsToastContext = createContext<SettingsToastContextValue | null>(
  null
);

export function useSettingsToast() {
  const ctx = useContext(SettingsToastContext);
  if (!ctx) {
    throw new Error("useSettingsToast must be used within SettingsToastProvider");
  }
  return ctx;
}

export function SettingsToastProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const { isDark } = useSettingsTheme();

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (variant: ToastVariant, title: string, description?: string) => {
      const id = `pgm-st-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, variant, title, description }]);
      window.setTimeout(() => dismiss(id), 4200);
    },
    [dismiss]
  );

  return (
    <SettingsToastContext.Provider value={{ showToast }}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="fixed bottom-24 md:bottom-6 right-4 sm:right-6 z-[999] flex flex-col gap-2.5 w-[calc(100vw-2rem)] max-w-sm pointer-events-none"
      >
        {toasts.map((toast) => {
          const icon =
            toast.variant === "success" ? (
              <CheckCircle2 className="w-4.5 h-4.5 text-emerald-600 shrink-0" />
            ) : toast.variant === "error" ? (
              <AlertCircle className="w-4.5 h-4.5 text-[#0F8B83] shrink-0" />
            ) : toast.variant === "warning" ? (
              <AlertTriangle className="w-4.5 h-4.5 text-amber-600 shrink-0" />
            ) : (
              <Info className="w-4.5 h-4.5 text-[#2563EB] shrink-0" />
            );

          const accentBar =
            toast.variant === "success"
              ? "bg-emerald-500"
              : toast.variant === "error"
              ? "bg-[#0F8B83]"
              : toast.variant === "warning"
              ? "bg-amber-500"
              : "bg-[#93C5FD]";

          return (
            <div
              key={toast.id}
              role="status"
              className={`pointer-events-auto relative overflow-hidden flex items-start gap-3 p-3.5 pl-4 rounded-2xl border shadow-[0_18px_40px_rgba(16,42,86,0.16)] transition-all duration-200 animate-in slide-in-from-bottom-3 fade-in ${
                isDark
                  ? "bg-[#14243A] border-[#2F496B] text-[#F5F8FC]"
                  : "bg-white border-[#E1EAF4] text-[#102A56]"
              }`}
            >
              <span
                aria-hidden="true"
                className={`absolute left-0 top-0 bottom-0 w-1 ${accentBar}`}
              />
              <div className="mt-0.5">{icon}</div>
              <div className="flex-1 min-w-0">
                <p className="text-[13px] font-semibold leading-snug">
                  {toast.title}
                </p>
                {toast.description && (
                  <p
                    className={`text-xs mt-0.5 leading-relaxed ${
                      isDark ? "text-[#BDD0E6]" : "text-[#7186A5]"
                    }`}
                  >
                    {toast.description}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismiss(toast.id)}
                className={`p-1 rounded-lg transition-colors cursor-pointer ${
                  isDark
                    ? "text-[#8FA8C6] hover:bg-white/10 hover:text-white"
                    : "text-[#7186A5] hover:bg-[#F5F8FC] hover:text-[#102A56]"
                }`}
                aria-label="Dismiss notification"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </SettingsToastContext.Provider>
  );
}

/* -------------------------------------------------------------------------- */
/*  Brand Badge                                                               */
/* -------------------------------------------------------------------------- */

export type BadgeTone =
  | "maroon"
  | "beige"
  | "blue"
  | "success"
  | "warning"
  | "danger"
  | "neutral";

export function BrandBadge({
  tone = "neutral",
  children,
  className = "",
}: {
  tone?: BadgeTone;
  children: React.ReactNode;
  className?: string;
}) {
  const { isDark } = useSettingsTheme();
  const styles: Record<BadgeTone, string> = isDark
    ? {
        maroon: "bg-[#0F8B83]/35 text-[#6EE7B7] border-[#34D399]/40",
        beige: "bg-[#CDECE7]/15 text-[#CDECE7] border-[#CDECE7]/30",
        blue: "bg-[#93C5FD]/15 text-[#BFDBFE] border-[#93C5FD]/30",
        success: "bg-emerald-500/15 text-emerald-300 border-emerald-400/25",
        warning: "bg-amber-500/15 text-amber-300 border-amber-400/25",
        danger: "bg-rose-500/15 text-rose-300 border-rose-400/25",
        neutral: "bg-white/8 text-[#C4D5E8] border-white/12",
      }
    : {
        maroon: "bg-[#0F8B83]/8 text-[#0F8B83] border-[#0F8B83]/20",
        beige: "bg-[#CDECE7]/45 text-[#063A32] border-[#A7E2DC]",
        blue: "bg-[#93C5FD]/28 text-[#1E40AF] border-[#93C5FD]/60",
        success: "bg-emerald-50 text-emerald-700 border-emerald-200",
        warning: "bg-amber-50 text-amber-800 border-amber-200",
        danger: "bg-rose-50 text-rose-700 border-rose-200",
        neutral: "bg-[#F5F8FC] text-[#334E73] border-[#E1EAF4]",
      };

  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap ${styles[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/*  Settings Card                                                             */
/* -------------------------------------------------------------------------- */

export function SettingsCard({
  title,
  description,
  icon: Icon,
  badge,
  headerAction,
  children,
  className = "",
  footer,
}: {
  title?: string;
  description?: string;
  icon?: React.ComponentType<{ className?: string }>;
  badge?: React.ReactNode;
  headerAction?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  footer?: React.ReactNode;
}) {
  const { isDark, density, highContrastBorders, reducedMotion } =
    useSettingsTheme();
  const isCompact = density === "compact";

  return (
    <section
      className={`rounded-2xl border transition-all ${
        reducedMotion ? "duration-0" : "duration-200"
      } ${
        isDark
          ? `bg-[#112033] text-[#F5F8FC] ${
              highContrastBorders ? "border-[#3D5C82]" : "border-[#223854]"
            } shadow-[0_8px_28px_rgba(0,0,0,0.28)]`
          : `bg-white text-[#102A56] ${
              highContrastBorders ? "border-[#BFD2E6]" : "border-[#E1EAF4]"
            } shadow-[0_1px_2px_rgba(16,42,86,0.03),0_10px_28px_-14px_rgba(15,139,131,0.08)]`
      } ${className}`}
    >
      {(title || description || headerAction) && (
        <div
          className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b ${
            isCompact ? "px-4 py-3.5 sm:px-5" : "px-5 py-4 sm:px-6"
          } ${isDark ? "border-[#20344D]" : "border-[#EFF4FA]"}`}
        >
          <div className="flex items-start gap-3 min-w-0">
            {Icon && (
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                  isDark
                    ? "bg-[#0F8B83]/25 border-[#34D399]/35 text-[#6EE7B7]"
                    : "bg-[#E8F7F5] border-[#CDECE7] text-[#0F8B83]"
                }`}
              >
                <Icon className="w-4.5 h-4.5" />
              </div>
            )}
            <div className="min-w-0">
              <div className="flex items-center flex-wrap gap-2">
                {title && (
                  <h2
                    className={`text-[15px] font-bold tracking-tight ${
                      isDark ? "text-[#FFFFFF]" : "text-[#102A56]"
                    }`}
                  >
                    {title}
                  </h2>
                )}
                {badge}
              </div>
              {description && (
                <p
                  className={`text-xs mt-0.5 leading-relaxed ${
                    isDark ? "text-[#8FA8C6]" : "text-[#7186A5]"
                  }`}
                >
                  {description}
                </p>
              )}
            </div>
          </div>
          {headerAction && <div className="shrink-0">{headerAction}</div>}
        </div>
      )}

      <div className={isCompact ? "p-4 sm:p-5" : "p-5 sm:p-6"}>{children}</div>

      {footer && (
        <div
          className={`px-5 py-3.5 sm:px-6 rounded-b-2xl border-t flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-2.5 ${
            isDark
              ? "bg-[#0F1C2E]/80 border-[#20344D]"
              : "bg-[#F8FAFD] border-[#EFF4FA]"
          }`}
        >
          {footer}
        </div>
      )}
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/*  Form Field Primitives                                                     */
/* -------------------------------------------------------------------------- */

export function FieldGroup({
  label,
  htmlFor,
  required,
  helper,
  error,
  children,
  className = "",
}: {
  label: string;
  htmlFor?: string;
  required?: boolean;
  helper?: string;
  error?: string;
  children: React.ReactNode;
  className?: string;
}) {
  const { isDark } = useSettingsTheme();
  return (
    <div className={`space-y-1.5 ${className}`}>
      <label
        htmlFor={htmlFor}
        className={`flex items-center gap-1 text-[12.5px] font-semibold tracking-tight ${
          isDark ? "text-[#E2ECF7]" : "text-[#102A56]"
        }`}
      >
        <span>{label}</span>
        {required && <span className="text-[#0F8B83] font-bold">*</span>}
      </label>
      {children}
      {error ? (
        <p
          className={`flex items-center gap-1 text-[11.5px] font-medium ${
            isDark ? "text-[#FCA5A5]" : "text-[#DC2626]"
          }`}
        >
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{error}</span>
        </p>
      ) : helper ? (
        <p
          className={`text-[11.5px] leading-snug ${
            isDark ? "text-[#6F8AAD]" : "text-[#7186A5]"
          }`}
        >
          {helper}
        </p>
      ) : null}
    </div>
  );
}

export function TextInput({
  icon: Icon,
  trailing,
  error,
  className = "",
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & {
  icon?: React.ComponentType<{ className?: string }>;
  trailing?: React.ReactNode;
  error?: boolean;
}) {
  const { isDark, highContrastBorders } = useSettingsTheme();
  return (
    <div className="relative flex items-center">
      {Icon && (
        <Icon
          className={`w-4 h-4 absolute left-3.5 pointer-events-none ${
            isDark ? "text-[#6F8AAD]" : "text-[#7186A5]"
          }`}
        />
      )}
      <input
        {...props}
        className={`w-full h-11 rounded-xl border text-[13.5px] font-medium outline-none transition-all disabled:opacity-60 disabled:cursor-not-allowed ${
          Icon ? "pl-10" : "pl-3.5"
        } ${trailing ? "pr-11" : "pr-3.5"} ${
          error
            ? isDark
              ? "border-[#F87171] bg-[#2A1519] text-[#FFFFFF] focus:ring-3 focus:ring-[#0F8B83]/35"
              : "border-[#DC2626] bg-[#FEF2F2] text-[#102A56] focus:ring-3 focus:ring-[#0F8B83]/12"
            : isDark
            ? `bg-[#0E1A2B] text-[#FFFFFF] placeholder-[#637F9F] ${
                highContrastBorders ? "border-[#3D5C82]" : "border-[#243C59]"
              } focus:border-[#34D399] focus:ring-3 focus:ring-[#0F8B83]/30`
            : `bg-[#F8FAFD] text-[#102A56] placeholder-[#94A6BF] ${
                highContrastBorders ? "border-[#AEC5DE]" : "border-[#E1EAF4]"
              } hover:border-[#BFD2E6] focus:bg-white focus:border-[#0F8B83] focus:ring-3 focus:ring-[#0F8B83]/10`
        } ${className}`}
      />
      {trailing && (
        <div className="absolute right-2.5 flex items-center">{trailing}</div>
      )}
    </div>
  );
}

export function TextArea({
  error,
  className = "",
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { error?: boolean }) {
  const { isDark, highContrastBorders } = useSettingsTheme();
  return (
    <textarea
      {...props}
      className={`w-full rounded-xl border px-3.5 py-3 text-[13.5px] font-medium outline-none transition-all resize-y disabled:opacity-60 ${
        error
          ? isDark
            ? "border-[#F87171] bg-[#2A1519] text-[#FFFFFF] focus:ring-3 focus:ring-[#0F8B83]/35"
            : "border-[#DC2626] bg-[#FEF2F2] text-[#102A56] focus:ring-3 focus:ring-[#0F8B83]/12"
          : isDark
          ? `bg-[#0E1A2B] text-[#FFFFFF] placeholder-[#637F9F] ${
              highContrastBorders ? "border-[#3D5C82]" : "border-[#243C59]"
            } focus:border-[#34D399] focus:ring-3 focus:ring-[#0F8B83]/30`
          : `bg-[#F8FAFD] text-[#102A56] placeholder-[#94A6BF] ${
              highContrastBorders ? "border-[#AEC5DE]" : "border-[#E1EAF4]"
            } hover:border-[#BFD2E6] focus:bg-white focus:border-[#0F8B83] focus:ring-3 focus:ring-[#0F8B83]/10`
      } ${className}`}
    />
  );
}

export function SelectInput({
  error,
  className = "",
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement> & { error?: boolean }) {
  const { isDark, highContrastBorders } = useSettingsTheme();
  return (
    <select
      {...props}
      className={`w-full h-11 rounded-xl border px-3.5 pr-9 text-[13.5px] font-medium outline-none transition-all cursor-pointer disabled:opacity-60 ${
        error
          ? isDark
            ? "border-[#F87171] bg-[#2A1519] text-[#FFFFFF]"
            : "border-[#DC2626] bg-[#FEF2F2] text-[#102A56]"
          : isDark
          ? `bg-[#0E1A2B] text-[#FFFFFF] ${
              highContrastBorders ? "border-[#3D5C82]" : "border-[#243C59]"
            } focus:border-[#34D399] focus:ring-3 focus:ring-[#0F8B83]/30`
          : `bg-[#F8FAFD] text-[#102A56] ${
              highContrastBorders ? "border-[#AEC5DE]" : "border-[#E1EAF4]"
            } hover:border-[#BFD2E6] focus:bg-white focus:border-[#0F8B83] focus:ring-3 focus:ring-[#0F8B83]/10`
      } ${className}`}
    >
      {children}
    </select>
  );
}

/* -------------------------------------------------------------------------- */
/*  Toggle Switch & Toggle Row                                                */
/* -------------------------------------------------------------------------- */

export function ToggleSwitch({
  checked,
  onChange,
  disabled,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
  label: string;
}) {
  const { isDark, reducedMotion } = useSettingsTheme();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6.5 w-11.5 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F8B83] focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed ${
        reducedMotion ? "duration-0" : "duration-200"
      } ${
        checked
          ? "bg-[#0F8B83]"
          : isDark
          ? "bg-[#2C4768]"
          : "bg-[#CBD9EA]"
      }`}
    >
      <span
        className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow-[0_2px_6px_rgba(0,0,0,0.2)] transform transition-transform ${
          reducedMotion ? "duration-0" : "duration-200"
        } ${checked ? "translate-x-5" : "translate-x-0.5"}`}
      />
    </button>
  );
}

export function ToggleRow({
  title,
  description,
  checked,
  onChange,
  icon: Icon,
  badge,
  disabled,
}: {
  title: string;
  description: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  icon?: React.ComponentType<{ className?: string }>;
  badge?: React.ReactNode;
  disabled?: boolean;
}) {
  const { isDark, density } = useSettingsTheme();
  return (
    <div
      className={`flex items-start sm:items-center justify-between gap-4 rounded-xl border transition-colors ${
        density === "compact" ? "p-3" : "p-3.5 sm:p-4"
      } ${
        isDark
          ? checked
            ? "bg-[#0F8B83]/12 border-[#0F8B83]/40"
            : "bg-[#0F1C2E] border-[#20344D] hover:border-[#2F496B]"
          : checked
          ? "bg-[#E8F7F5] border-[#0F8B83]/22"
          : "bg-[#F8FAFD]/80 border-[#E1EAF4] hover:border-[#CBD9EA]"
      }`}
    >
      <div className="flex items-start gap-3 min-w-0">
        {Icon && (
          <div
            className={`w-8.5 h-8.5 rounded-lg flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
              checked
                ? "bg-[#0F8B83] text-[#FFFFFF]"
                : isDark
                ? "bg-white/8 text-[#8FA8C6]"
                : "bg-white border border-[#E1EAF4] text-[#7186A5]"
            }`}
          >
            <Icon className="w-4 h-4" />
          </div>
        )}
        <div className="min-w-0">
          <div className="flex items-center flex-wrap gap-2">
            <p
              className={`text-[13.5px] font-semibold leading-snug ${
                isDark ? "text-[#FFFFFF]" : "text-[#102A56]"
              }`}
            >
              {title}
            </p>
            {badge}
          </div>
          <p
            className={`text-xs mt-0.5 leading-relaxed ${
              isDark ? "text-[#8FA8C6]" : "text-[#7186A5]"
            }`}
          >
            {description}
          </p>
        </div>
      </div>
      <div className="pt-0.5 sm:pt-0 shrink-0">
        <ToggleSwitch
          checked={checked}
          onChange={onChange}
          disabled={disabled}
          label={title}
        />
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Brand Buttons                                                             */
/* -------------------------------------------------------------------------- */

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "outline"
  | "blue"
  | "ghost"
  | "danger";

export function BrandButton({
  variant = "primary",
  loading = false,
  size = "md",
  className = "",
  children,
  disabled,
  type = "button",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  loading?: boolean;
  size?: "sm" | "md";
}) {
  const { isDark } = useSettingsTheme();
  const sizes =
    size === "sm"
      ? "h-9 px-3.5 text-xs rounded-lg gap-1.5"
      : "h-10.5 px-4.5 text-[13px] rounded-xl gap-2";

  const variants: Record<ButtonVariant, string> = {
    primary:
      "bg-[#0F8B83] hover:bg-[#08756E] active:bg-[#063A32] text-[#FFFFFF] shadow-[0_6px_16px_-6px_rgba(15,139,131,0.55)] border border-[#08756E]",
    secondary: isDark
      ? "bg-[#CDECE7]/18 hover:bg-[#CDECE7]/26 text-[#E8F7F5] border border-[#CDECE7]/35"
      : "bg-[#CDECE7] hover:bg-[#B5E4DD] text-[#063A32] border border-[#A7E2DC]",
    outline: isDark
      ? "bg-transparent hover:bg-white/6 text-[#E2ECF7] border border-[#2F496B]"
      : "bg-white hover:bg-[#F5F8FC] text-[#102A56] border border-[#D0DFEE]",
    blue: isDark
      ? "bg-[#93C5FD]/18 hover:bg-[#93C5FD]/26 text-[#BFDBFE] border border-[#93C5FD]/35"
      : "bg-[#93C5FD]/30 hover:bg-[#93C5FD]/48 text-[#1E40AF] border border-[#93C5FD]",
    ghost: isDark
      ? "bg-transparent hover:bg-white/8 text-[#C4D5E8] border border-transparent"
      : "bg-transparent hover:bg-[#F5F8FC] text-[#334E73] border border-transparent",
    danger:
      "bg-rose-700 hover:bg-rose-800 text-white border border-rose-800 shadow-[0_6px_16px_-6px_rgba(190,18,60,0.45)]",
  };

  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center font-semibold tracking-tight whitespace-nowrap transition-all cursor-pointer active:scale-[0.98] disabled:opacity-55 disabled:cursor-not-allowed disabled:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F8B83] focus-visible:ring-offset-2 ${sizes} ${variants[variant]} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />}
      {children}
    </button>
  );
}

/* -------------------------------------------------------------------------- */
/*  Modal Shell & Confirmation Dialog                                         */
/* -------------------------------------------------------------------------- */

export function ModalShell({
  isOpen,
  onClose,
  title,
  description,
  maxWidth = "max-w-lg",
  children,
  footer,
}: {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  maxWidth?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  const { isDark } = useSettingsTheme();

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="fixed inset-0 bg-[#051520]/55 backdrop-blur-[2px] animate-in fade-in duration-150"
        onClick={onClose}
      />
      <div
        className={`relative z-10 w-full ${maxWidth} rounded-2xl border shadow-[0_28px_70px_rgba(4,36,30,0.34)] overflow-hidden my-auto animate-in zoom-in-95 fade-in duration-150 ${
          isDark
            ? "bg-[#112033] border-[#284261] text-[#F5F8FC]"
            : "bg-white border-[#E1EAF4] text-[#102A56]"
        }`}
      >
        <div
          className={`flex items-start justify-between gap-4 px-5 py-4 sm:px-6 border-b ${
            isDark ? "border-[#20344D]" : "border-[#EFF4FA]"
          }`}
        >
          <div className="min-w-0">
            <h3 className="text-base font-bold tracking-tight">{title}</h3>
            {description && (
              <p
                className={`text-xs mt-0.5 leading-relaxed ${
                  isDark ? "text-[#8FA8C6]" : "text-[#7186A5]"
                }`}
              >
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className={`p-1.5 rounded-lg transition-colors cursor-pointer shrink-0 ${
              isDark
                ? "text-[#8FA8C6] hover:bg-white/10 hover:text-white"
                : "text-[#7186A5] hover:bg-[#F5F8FC] hover:text-[#102A56]"
            }`}
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 sm:p-6 max-h-[72vh] overflow-y-auto">{children}</div>
        {footer && (
          <div
            className={`px-5 py-3.5 sm:px-6 border-t flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-2 ${
              isDark
                ? "bg-[#0E1A2B] border-[#20344D]"
                : "bg-[#F8FAFD] border-[#EFF4FA]"
            }`}
          >
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

export function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  destructive = true,
  loading = false,
}: {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  loading?: boolean;
}) {
  const { isDark } = useSettingsTheme();
  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      maxWidth="max-w-md"
      footer={
        <>
          <BrandButton variant="outline" onClick={onClose} disabled={loading}>
            {cancelLabel}
          </BrandButton>
          <BrandButton
            variant={destructive ? "danger" : "primary"}
            loading={loading}
            onClick={() => {
              onConfirm();
            }}
          >
            {confirmLabel}
          </BrandButton>
        </>
      }
    >
      <div className="flex items-start gap-3.5">
        <div
          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
            destructive
              ? isDark
                ? "bg-rose-500/20 text-rose-300"
                : "bg-rose-50 text-rose-700 border border-rose-200"
              : isDark
              ? "bg-[#0F8B83]/25 text-[#6EE7B7]"
              : "bg-[#E8F7F5] text-[#0F8B83] border border-[#CDECE7]"
          }`}
        >
          <AlertTriangle className="w-5 h-5" />
        </div>
        <p
          className={`text-[13px] leading-relaxed pt-1 ${
            isDark ? "text-[#C4D5E8]" : "text-[#334E73]"
          }`}
        >
          {message}
        </p>
      </div>
    </ModalShell>
  );
}
