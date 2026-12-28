"use client";

import React, { useEffect } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Banknote,
  Building2,
  CheckCircle2,
  CreditCard,
  Info,
  MoreHorizontal,
  QrCode,
  Search,
  X,
  XCircle,
} from "lucide-react";
import { BillStatus, PaymentMethod, TransactionStatus } from "./paymentData";

export interface ToastItem {
  id: number;
  type: "success" | "error" | "info" | "warning";
  title: string;
  description?: string;
}

export function StatusPill({
  status,
}: {
  status: BillStatus | TransactionStatus;
}) {
  const styles: Record<string, string> = {
    Paid: "bg-[#ECFDF5] text-[#15803D] border-[#A7F3D0]",
    Success: "bg-[#ECFDF5] text-[#15803D] border-[#A7F3D0]",
    "Partially Paid": "bg-[#E8F7F5] text-[#0F8B83] border-[#B8CBE0]",
    Pending: "bg-[#FFFBEB] text-[#B45309] border-[#E1EAF4]",
    Unpaid: "bg-[#FFFBEB] text-[#B45309] border-[#E1EAF4]",
    Overdue: "bg-[#FFF1F2] text-[#BE123C] border-[#FECDD3]",
    Failed: "bg-[#FFF1F2] text-[#BE123C] border-[#FECDD3]",
  };
  const dotStyles: Record<string, string> = {
    Paid: "bg-[#15803D]",
    Success: "bg-[#15803D]",
    "Partially Paid": "bg-[#0EA5E9]",
    Pending: "bg-[#F59E0B]",
    Unpaid: "bg-[#F59E0B]",
    Overdue: "bg-[#E11D48]",
    Failed: "bg-[#E11D48]",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap ${
        styles[status] || "bg-[#F5F8FC] text-[#7186A5] border-[#E1EAF4]"
      }`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full shrink-0 ${
          dotStyles[status] || "bg-[#7186A5]"
        }`}
      />
      {status}
    </span>
  );
}

export function MethodPill({ method }: { method: PaymentMethod }) {
  const map: Record<
    PaymentMethod,
    { icon: React.ComponentType<{ className?: string }>; cls: string }
  > = {
    UPI: { icon: QrCode, cls: "bg-[#E8F7F5] text-[#0F8B83] border-[#B7E4DF]" },
    Cash: {
      icon: Banknote,
      cls: "bg-[#F5F8FC] text-[#08756E] border-[#E1EAF4]",
    },
    "Bank Transfer": {
      icon: Building2,
      cls: "bg-[#F1F5F9] text-[#102A56] border-[#CBD5E1]",
    },
    Card: {
      icon: CreditCard,
      cls: "bg-indigo-50 text-indigo-700 border-indigo-200",
    },
    Other: {
      icon: MoreHorizontal,
      cls: "bg-[#F8FAFC] text-[#7186A5] border-[#E2E8F0]",
    },
  };
  const cfg = map[method];
  const Icon = cfg.icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border text-[11px] font-medium whitespace-nowrap ${cfg.cls}`}
    >
      <Icon className="w-3 h-3 shrink-0" />
      {method}
    </span>
  );
}

export function FlatCard({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`bg-white border border-[#E1EAF4]/80 rounded-2xl shadow-[0_1px_2px_rgba(36,26,26,0.03)] ${className}`}
    >
      {children}
    </div>
  );
}

export function PrimaryButton({
  children,
  onClick,
  type = "button",
  disabled = false,
  className = "",
}: {
  children: React.ReactNode;
  onClick?: () => void;
  type?: "button" | "submit";
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center justify-center gap-2 min-h-[44px] sm:min-h-[40px] h-11 sm:h-10 px-4 rounded-xl bg-[#0F8B83] hover:bg-[#08756E] text-[#F5F8FC] text-xs sm:text-sm font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F8B83]/40 ${className}`}
    >
      {children}
    </button>
  );
}

export function SecondaryButton({
  children,
  onClick,
  type = "button",
  disabled = false,
  className = "",
}: {
  children: React.ReactNode;
  onClick?: () => void;
  type?: "button" | "submit";
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center justify-center gap-2 min-h-[44px] sm:min-h-[40px] h-11 sm:h-10 px-4 rounded-xl bg-white hover:bg-[#F5F8FC] text-[#102A56] border border-[#E1EAF4] text-xs sm:text-sm font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F8B83]/40 ${className}`}
    >
      {children}
    </button>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="bg-white border border-[#E1EAF4]/80 rounded-2xl py-14 px-6 text-center">
      <div className="w-11 h-11 rounded-xl bg-[#F5F8FC] border border-[#E1EAF4] flex items-center justify-center mx-auto mb-3 text-[#0F8B83]">
        <Search className="w-5 h-5" />
      </div>
      <h3 className="text-sm font-bold text-[#102A56]">{title}</h3>
      <p className="text-xs text-[#7186A5] mt-1 max-w-md mx-auto">
        {description}
      </p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ModalFrame({
  title,
  subtitle,
  maxWidth = "max-w-2xl",
  onClose,
  children,
}: {
  title: string;
  subtitle?: string;
  maxWidth?: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[75] flex items-end sm:items-center justify-center p-0 sm:p-4">
      <button
        type="button"
        onClick={onClose}
        aria-label="Close modal"
        className="absolute inset-0 bg-[#102A56]/45 backdrop-blur-[2px]"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`relative w-full ${maxWidth} max-h-[90dvh] flex flex-col bg-white border border-[#E1EAF4] rounded-t-2xl sm:rounded-2xl shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-150 pb-[env(safe-area-inset-bottom,0px)]`}
      >
        <div className="shrink-0 flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 sm:py-4 bg-[#F5F8FC]/70 border-b border-[#E1EAF4]">
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-bold text-[#102A56] truncate">
              {title}
            </h2>
            {subtitle && (
              <p className="text-xs text-[#7186A5] mt-0.5 truncate">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] sm:min-w-[36px] sm:min-h-[36px] rounded-lg text-[#7186A5] hover:text-[#0F8B83] hover:bg-white transition-colors cursor-pointer shrink-0 flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F8B83]/40"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="overflow-y-auto flex-1">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  destructive = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  if (!open) return null;
  return (
    <ModalFrame
      title={title}
      maxWidth="max-w-md"
      onClose={onCancel}
    >
      <div className="p-5 sm:p-6 space-y-5">
        <div className="flex items-start gap-3">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${
              destructive
                ? "bg-[#FFF1F2] text-[#E11D48] border-[#FECDD3]"
                : "bg-[#F5F8FC] text-[#B45309] border-[#E1EAF4]"
            }`}
          >
            <AlertTriangle className="w-5 h-5" />
          </div>
          <p className="text-sm text-[#334E73] leading-relaxed">{message}</p>
        </div>
        <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E1EAF4]/60">
          <SecondaryButton onClick={onCancel}>{cancelLabel}</SecondaryButton>
          <PrimaryButton
            onClick={onConfirm}
            className={destructive ? "bg-[#E11D48] hover:bg-[#BE123C]" : ""}
          >
            {confirmLabel}
          </PrimaryButton>
        </div>
      </div>
    </ModalFrame>
  );
}

export function ToastBanner({
  toast,
  onClose,
}: {
  toast: ToastItem | null;
  onClose: () => void;
}) {
  if (!toast) return null;
  const styles = {
    success: {
      border: "border-[#A7F3D0]",
      iconCls: "bg-[#ECFDF5] text-[#15803D]",
      icon: CheckCircle2,
    },
    error: {
      border: "border-[#FECDD3]",
      iconCls: "bg-[#FFF1F2] text-[#E11D48]",
      icon: XCircle,
    },
    warning: {
      border: "border-[#E1EAF4]",
      iconCls: "bg-[#FFFBEB] text-[#B45309]",
      icon: AlertTriangle,
    },
    info: {
      border: "border-[#B8CBE0]",
      iconCls: "bg-[#E8F7F5] text-[#0F8B83]",
      icon: Info,
    },
  }[toast.type];
  const Icon = styles.icon;

  return (
    <div
      role="status"
      className={`fixed right-4 top-20 z-[95] w-[calc(100vw-2rem)] max-w-sm bg-white border ${styles.border} rounded-xl p-3.5 shadow-lg animate-in fade-in slide-in-from-top-2 duration-150`}
    >
      <div className="flex items-start gap-3">
        <div
          className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${styles.iconCls}`}
        >
          <Icon className="w-4 h-4" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs font-bold text-[#102A56]">{toast.title}</p>
          {toast.description && (
            <p className="text-[11px] text-[#7186A5] mt-0.5 leading-snug">
              {toast.description}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1 rounded text-[#7186A5] hover:text-[#102A56] cursor-pointer"
          aria-label="Dismiss toast"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

export function Pagination({
  page,
  totalItems,
  pageSize,
  onChange,
  label = "records",
}: {
  page: number;
  totalItems: number;
  pageSize: number;
  onChange: (next: number) => void;
  label?: string;
}) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  if (totalItems === 0) return null;
  const start = (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, totalItems);

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 text-xs text-[#7186A5]">
      <p>
        Showing <span className="font-semibold text-[#102A56]">{start}–{end}</span>{" "}
        of <span className="font-semibold text-[#102A56]">{totalItems}</span>{" "}
        {label}
      </p>
      {totalPages > 1 && (
        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => onChange(page - 1)}
            className="min-w-[40px] min-h-[40px] sm:min-w-[32px] sm:min-h-[32px] rounded-lg border border-[#E1EAF4] bg-white hover:bg-[#F5F8FC] flex items-center justify-center disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            aria-label="Previous page"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
          </button>
          {Array.from({ length: totalPages }).map((_, idx) => {
            const p = idx + 1;
            return (
              <button
                key={p}
                type="button"
                onClick={() => onChange(p)}
                className={`min-w-[40px] min-h-[40px] sm:min-w-[32px] sm:min-h-[32px] px-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  p === page
                    ? "bg-[#0F8B83] text-[#F5F8FC]"
                    : "bg-white border border-[#E1EAF4] text-[#7186A5] hover:bg-[#F5F8FC] hover:text-[#102A56]"
                }`}
              >
                {p}
              </button>
            );
          })}
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => onChange(page + 1)}
            className="min-w-[40px] min-h-[40px] sm:min-w-[32px] sm:min-h-[32px] rounded-lg border border-[#E1EAF4] bg-white hover:bg-[#F5F8FC] flex items-center justify-center disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            aria-label="Next page"
          >
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}

export function LoadingState() {
  return (
    <div className="space-y-4 animate-pulse">
      <div className="h-20 rounded-2xl bg-[#E1EAF4]/70" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-28 rounded-2xl bg-[#E1EAF4]/60" />
        ))}
      </div>
      <div className="h-72 rounded-2xl bg-[#E1EAF4]/55" />
    </div>
  );
}
