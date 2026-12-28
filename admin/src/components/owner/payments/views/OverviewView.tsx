"use client";

import React, { useState } from "react";
import {
  AlertCircle,
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  Clock3,
  IndianRupee,
  Plus,
  Users,
  Wallet,
} from "lucide-react";
import {
  ComputedBill,
  MonthlySeriesPoint,
  PaymentSection,
  PaymentTransaction,
  TODAY_ISO,
  formatCompactINR,
  formatDisplayDate,
  formatINR,
  formatMonthLabel,
  getInitials,
} from "../paymentData";
import {
  FlatCard,
  MethodPill,
  PrimaryButton,
  SecondaryButton,
  StatusPill,
} from "../ui";

interface OverviewViewProps {
  billingMonth: string;
  bills: ComputedBill[];
  payments: PaymentTransaction[];
  monthlySeries: MonthlySeriesPoint[];
  onNavigate: (section: PaymentSection) => void;
  onOpenGenerateBill: () => void;
  onOpenRecordPayment: (bill?: ComputedBill) => void;
  onViewReceipt: (payment: PaymentTransaction) => void;
}

export default function OverviewView({
  billingMonth,
  bills,
  payments,
  monthlySeries,
  onNavigate,
  onOpenGenerateBill,
  onOpenRecordPayment,
  onViewReceipt,
}: OverviewViewProps) {
  const [hoveredMonth, setHoveredMonth] = useState<string | null>(null);

  const monthBills = bills.filter((b) => b.billingMonth === billingMonth);
  const totalMonthlyRent = monthBills.reduce((s, b) => s + b.totalBill, 0);
  const totalCollected = monthBills.reduce((s, b) => s + b.paidAmount, 0);
  const pendingAmount = monthBills
    .filter((b) => b.status === "Unpaid" || b.status === "Partially Paid")
    .reduce((s, b) => s + b.remainingAmount, 0);
  const overdueAmount = monthBills
    .filter((b) => b.status === "Overdue")
    .reduce((s, b) => s + b.remainingAmount, 0);

  const paidStudents = monthBills.filter((b) => b.status === "Paid").length;
  const partialStudents = monthBills.filter(
    (b) => b.status === "Partially Paid"
  ).length;
  const unpaidStudents = monthBills.filter(
    (b) => b.status === "Unpaid" || b.status === "Overdue"
  ).length;
  const overdueCount = monthBills.filter((b) => b.status === "Overdue").length;

  const collectionRate =
    totalMonthlyRent > 0
      ? Math.round((totalCollected / totalMonthlyRent) * 100)
      : 0;

  // Real MongoDB 12-month collection series
  const chartData = monthlySeries;
  const maxChart = Math.max(
    ...chartData.map((d) => Math.max(d.expected, d.collected)),
    1
  );
  const currentYear = billingMonth.split("-")[0] || String(new Date().getFullYear());
  const currentMonthIdx = Number(billingMonth.split("-")[1] || 0);

  // Donut segments
  const totalCount = Math.max(monthBills.length, 0);
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const statusSegments = [
    {
      label: "Paid",
      count: paidStudents,
      color: "#15803D",
      barCls: "bg-[#15803D]",
    },
    {
      label: "Partially Paid",
      count: partialStudents,
      color: "#B8CBE0",
      barCls: "bg-[#0EA5E9]",
    },
    {
      label: "Unpaid",
      count: monthBills.filter((b) => b.status === "Unpaid").length,
      color: "#E1EAF4",
      barCls: "bg-[#F59E0B]",
    },
    {
      label: "Overdue",
      count: overdueCount,
      color: "#E11D48",
      barCls: "bg-[#E11D48]",
    },
  ];

  const getOffset = (idx: number) => {
    const prev = statusSegments
      .slice(0, idx)
      .reduce((sum, s) => sum + s.count, 0);
    return totalCount > 0 ? -(prev / totalCount) * circumference : 0;
  };

  const recentTransactions = [...payments]
    .sort((a, b) => b.paymentDate.localeCompare(a.paymentDate))
    .slice(0, 5);

  const upcomingDues = [...bills]
    .filter((b) => b.remainingAmount > 0 && b.dueDate >= TODAY_ISO)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .slice(0, 5);

  const pendingStudentsList = [...monthBills]
    .filter((b) => b.remainingAmount > 0)
    .sort((a, b) => b.remainingAmount - a.remainingAmount)
    .slice(0, 6);

  const summaryCards = [
    {
      label: "Total Monthly Rent",
      value: formatINR(totalMonthlyRent),
      hint: `${monthBills.length} bills in ${formatMonthLabel(billingMonth)}`,
      icon: Wallet,
      accent: "text-[#0F8B83] bg-[#F5F8FC] border-[#E1EAF4]",
      valueCls: "text-[#102A56]",
      onClick: () => onNavigate("bills"),
    },
    {
      label: "Total Collected",
      value: formatINR(totalCollected),
      hint: `${collectionRate}% collection rate`,
      icon: IndianRupee,
      accent: "text-[#15803D] bg-[#ECFDF5] border-[#A7F3D0]",
      valueCls: "text-[#15803D]",
      onClick: () => onNavigate("payments"),
    },
    {
      label: "Pending Amount",
      value: formatINR(pendingAmount),
      hint: "Unpaid & partial balance",
      icon: Clock3,
      accent: "text-[#B45309] bg-[#FFFBEB] border-[#E1EAF4]",
      valueCls: "text-[#B45309]",
      onClick: () => onNavigate("dues"),
    },
    {
      label: "Overdue Amount",
      value: formatINR(overdueAmount),
      hint: `${overdueCount} overdue bill${overdueCount === 1 ? "" : "s"}`,
      icon: AlertCircle,
      accent: "text-[#E11D48] bg-[#FFF1F2] border-[#FECDD3]",
      valueCls: "text-[#E11D48]",
      onClick: () => onNavigate("dues"),
    },
  ];

  const countCards = [
    {
      label: "Fully Paid Students",
      value: paidStudents,
      icon: CheckCircle2,
      chip: "bg-[#ECFDF5] text-[#15803D] border-[#A7F3D0]",
    },
    {
      label: "Partially Paid Students",
      value: partialStudents,
      icon: Users,
      chip: "bg-[#E8F7F5] text-[#0F8B83] border-[#B8CBE0]",
    },
    {
      label: "Unpaid Students",
      value: unpaidStudents,
      icon: CalendarClock,
      chip: "bg-[#FFF1F2] text-[#E11D48] border-[#FECDD3]",
    },
  ];

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* =================================================================== */}
      {/* MOBILE-ONLY FINTECH OVERVIEW (md:hidden) — Desktop 100% Untouched   */}
      {/* =================================================================== */}
      <div className="md:hidden space-y-4">
        {/* Hero Collection Card */}
        <div className="rounded-3xl bg-[#102A56] text-white p-5 shadow-[0_8px_24px_rgba(16,42,86,0.16)] space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-white/65">
                Collected · {formatMonthLabel(billingMonth)}
              </p>
              <p className="text-3xl font-black tracking-tight mt-1 tabular-nums leading-none">
                {formatINR(totalCollected)}
              </p>
            </div>
            <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-[#0F8B83] text-white text-[11px] font-bold shrink-0">
              {collectionRate}% done
            </span>
          </div>

          {/* Progress Bar */}
          <div className="space-y-1.5">
            <div className="h-2 rounded-full bg-white/15 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#34D399] transition-all duration-500"
                style={{ width: `${Math.min(100, collectionRate)}%` }}
              />
            </div>
            <div className="grid grid-cols-3 gap-2 pt-1 text-[11px] tabular-nums">
              <div>
                <p className="text-white/60 text-[10px]">Expected</p>
                <p className="font-bold text-white">{formatCompactINR(totalMonthlyRent)}</p>
              </div>
              <div className="border-x border-white/15 px-2">
                <p className="text-white/60 text-[10px]">Pending</p>
                <p className="font-bold text-amber-300">{formatCompactINR(pendingAmount)}</p>
              </div>
              <div className="text-right">
                <p className="text-white/60 text-[10px]">Overdue</p>
                <p className="font-bold text-rose-300">{formatCompactINR(overdueAmount)}</p>
              </div>
            </div>
          </div>

          {/* Dual Primary Action Buttons */}
          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              onClick={onOpenGenerateBill}
              className="h-11 rounded-2xl bg-white/12 hover:bg-white/20 border border-white/15 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 active:scale-[0.98] transition-all"
            >
              <Plus className="w-4 h-4" />
              New Bill
            </button>
            <button
              type="button"
              onClick={() => onOpenRecordPayment()}
              className="h-11 rounded-2xl bg-[#0F8B83] hover:bg-[#08756E] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow-sm active:scale-[0.98] transition-all"
            >
              <IndianRupee className="w-4 h-4" />
              Record Pay
            </button>
          </div>
        </div>

        {/* Compact 3-Column Resident Status Tiles */}
        <div className="grid grid-cols-3 gap-2.5">
          {[
            { label: "Paid", count: paidStudents, cls: "text-[#15803D] bg-[#ECFDF5] border-[#A7F3D0]", dot: "bg-[#15803D]" },
            { label: "Partial", count: partialStudents, cls: "text-[#0284C7] bg-[#F0F9FF] border-[#BAE6FD]", dot: "bg-[#0EA5E9]" },
            { label: "Unpaid", count: unpaidStudents, cls: "text-[#BE123C] bg-[#FFF1F2] border-[#FECDD3]", dot: "bg-[#E11D48]" },
          ].map((tile) => (
            <button
              key={tile.label}
              type="button"
              onClick={() => onNavigate("dues")}
              className={`rounded-2xl border p-3 text-left active:scale-[0.98] transition-all ${tile.cls}`}
            >
              <div className="flex items-center justify-between">
                <span className={`w-2 h-2 rounded-full ${tile.dot}`} />
                <ArrowUpRight className="w-3.5 h-3.5 opacity-60" />
              </div>
              <p className="text-2xl font-black mt-2 leading-none tabular-nums">
                {tile.count}
              </p>
              <p className="text-[11px] font-bold mt-1 opacity-85">{tile.label}</p>
            </button>
          ))}
        </div>

        {/* Pending Collections (Actionable Feed) */}
        <div className="bg-white border border-[#E1EAF4] rounded-3xl shadow-[0_2px_10px_rgba(16,42,86,0.04)] overflow-hidden">
          <div className="px-4 py-3.5 border-b border-[#EDF2F7] flex items-center justify-between">
            <div>
              <h3 className="text-sm font-extrabold text-[#102A56]">Pending Dues</h3>
              <p className="text-[11px] text-[#7186A5]">Tap to collect rent quickly</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("dues")}
              className="text-xs font-bold text-[#0F8B83]"
            >
              See all
            </button>
          </div>
          <div className="divide-y divide-[#EDF2F7]">
            {pendingStudentsList.slice(0, 4).length === 0 ? (
              <div className="py-8 text-center">
                <CheckCircle2 className="w-7 h-7 text-[#15803D] mx-auto mb-1.5" />
                <p className="text-xs font-bold text-[#102A56]">All rent settled!</p>
              </div>
            ) : (
              pendingStudentsList.slice(0, 4).map((bill) => (
                <div
                  key={bill.id}
                  className="px-4 py-3 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-2xl bg-[#E8F7F5] text-[#0F8B83] text-xs font-black flex items-center justify-center shrink-0">
                      {getInitials(bill.studentName)}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#102A56] truncate">
                        {bill.studentName}
                      </p>
                      <p className="text-[11px] text-[#7186A5] truncate">
                        Room {bill.roomNumber} ·{" "}
                        <span className={bill.status === "Overdue" ? "text-[#BE123C] font-semibold" : ""}>
                          {bill.status}
                        </span>
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs font-black text-[#102A56] tabular-nums">
                      {formatINR(bill.remainingAmount)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenRecordPayment(bill)}
                      className="h-8 px-3 rounded-xl bg-[#0F8B83] text-white text-[11px] font-bold active:scale-95 transition-transform"
                    >
                      Pay
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Recent Transactions Feed */}
        <div className="bg-white border border-[#E1EAF4] rounded-3xl shadow-[0_2px_10px_rgba(16,42,86,0.04)] overflow-hidden">
          <div className="px-4 py-3.5 border-b border-[#EDF2F7] flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-[#102A56]">Recent Activity</h3>
            <button
              type="button"
              onClick={() => onNavigate("payments")}
              className="text-xs font-bold text-[#0F8B83]"
            >
              History
            </button>
          </div>
          <div className="divide-y divide-[#EDF2F7]">
            {recentTransactions.slice(0, 4).map((tx) => (
              <button
                key={tx.id}
                type="button"
                onClick={() => onViewReceipt(tx)}
                className="w-full text-left px-4 py-3 flex items-center justify-between gap-3 active:bg-[#F5F8FC]"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-2xl bg-[#F5F8FC] border border-[#E1EAF4] text-[#102A56] text-xs font-black flex items-center justify-center shrink-0">
                    {getInitials(tx.studentName)}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#102A56] truncate">
                      {tx.studentName}
                    </p>
                    <p className="text-[11px] text-[#7186A5] truncate">
                      {tx.method} · {formatDisplayDate(tx.paymentDate)}
                    </p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-xs font-black text-[#15803D] tabular-nums">
                    +{formatINR(tx.amount)}
                  </p>
                  <p
                    className={`text-[10px] font-bold mt-0.5 ${
                      tx.status === "Success"
                        ? "text-[#15803D]"
                        : tx.status === "Failed"
                        ? "text-[#BE123C]"
                        : "text-[#B45309]"
                    }`}
                  >
                    {tx.status}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* =================================================================== */}
      {/* DESKTOP OVERVIEW (hidden md:block) — 100% UNCHANGED                 */}
      {/* =================================================================== */}
      <div className="hidden md:block space-y-5">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-widest text-[#0F8B83]">
            {formatMonthLabel(billingMonth)}
          </p>
          <h1 className="text-xl sm:text-2xl font-bold text-[#102A56] tracking-tight mt-0.5">
            Payment Overview
          </h1>
          <p className="text-xs sm:text-sm text-[#7186A5] mt-0.5">
            Real-time snapshot of monthly rent collection, dues, and receipts.
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <SecondaryButton onClick={onOpenGenerateBill}>
            <Plus className="w-4 h-4 text-[#0F8B83]" />
            Generate Bill
          </SecondaryButton>
          <PrimaryButton onClick={() => onOpenRecordPayment()}>
            <IndianRupee className="w-4 h-4" />
            Record Payment
          </PrimaryButton>
        </div>
      </div>

      {/* Primary Financial KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        {summaryCards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              type="button"
              onClick={card.onClick}
              className="group text-left bg-white border border-[#E1EAF4]/80 hover:border-[#0F8B83]/40 rounded-2xl p-4 sm:p-5 transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2">
                <div
                  className={`w-9 h-9 rounded-xl border flex items-center justify-center ${card.accent}`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <ArrowUpRight className="w-4 h-4 text-[#B8CBE0] group-hover:text-[#0F8B83] transition-colors" />
              </div>
              <p className="text-xs font-medium text-[#7186A5] mt-3.5">
                {card.label}
              </p>
              <p
                className={`text-2xl font-bold tracking-tight mt-0.5 tabular-nums ${card.valueCls}`}
              >
                {card.value}
              </p>
              <p className="text-[11px] text-[#7186A5] mt-1">{card.hint}</p>
            </button>
          );
        })}
      </div>

      {/* Student Status Count Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        {countCards.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.label}
              type="button"
              onClick={() => onNavigate("dues")}
              className="bg-[#F5F8FC]/65 border border-[#E1EAF4] hover:border-[#0F8B83]/40 rounded-2xl px-4 py-3.5 flex items-center justify-between transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <span
                  className={`w-9 h-9 rounded-xl border flex items-center justify-center ${item.chip}`}
                >
                  <Icon className="w-4 h-4" />
                </span>
                <span className="text-xs sm:text-sm font-semibold text-[#102A56]">
                  {item.label}
                </span>
              </div>
              <span className="text-2xl font-bold text-[#102A56] tabular-nums">
                {item.value}
              </span>
            </button>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 xl:grid-cols-[1.6fr_1fr] gap-4">
        {/* Monthly Collection Chart */}
        <FlatCard className="p-5 flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
            <div>
              <h2 className="text-sm sm:text-base font-bold text-[#102A56]">
                Monthly Collection Trend
              </h2>
              <p className="text-xs text-[#7186A5] mt-0.5">
                Expected rent vs collected revenue ({currentYear})
              </p>
            </div>
            <div className="flex items-center gap-4 text-[11px] font-medium text-[#7186A5]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#B8CBE0]" />
                Expected
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#0F8B83]" />
                Collected
              </span>
            </div>
          </div>

          <div className="flex gap-2.5 flex-1">
            <div className="hidden sm:flex flex-col justify-between text-[10px] font-medium text-[#7186A5] pb-6 text-right w-11 shrink-0 tabular-nums h-[228px]">
              <span>{formatCompactINR(maxChart)}</span>
              <span>{formatCompactINR(maxChart * 0.66)}</span>
              <span>{formatCompactINR(maxChart * 0.33)}</span>
              <span>₹0</span>
            </div>

            <div className="relative flex-1 min-w-0 overflow-x-auto no-scrollbar">
              <div className="min-w-[320px] relative">
              <div className="absolute inset-x-0 top-0 h-[200px] flex flex-col justify-between pointer-events-none">
                {[0, 1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="w-full border-t border-dashed border-[#E1EAF4]"
                  />
                ))}
              </div>
              <div className="relative h-[228px] flex items-end gap-1 sm:gap-2">
                {chartData.map((d) => {
                  const expH = d.expected ? Math.max(4, (d.expected / maxChart) * 200) : 2;
                  const colH = d.collected
                    ? Math.max(4, (d.collected / maxChart) * 200)
                    : 2;
                  const isHovered = hoveredMonth === d.month;
                  const isCurrent = d.monthNumber === currentMonthIdx;
                  return (
                    <div
                      key={d.month}
                      onMouseEnter={() => setHoveredMonth(d.month)}
                      onMouseLeave={() => setHoveredMonth(null)}
                      className="relative flex-1 h-full flex flex-col items-center justify-end cursor-pointer"
                    >
                      {isHovered && (
                        <div className="absolute -top-2 -translate-y-full left-1/2 -translate-x-1/2 z-20 w-40 rounded-xl bg-[#102A56] text-[#F5F8FC] p-2.5 shadow-lg text-[10px] pointer-events-none">
                          <p className="font-bold mb-1">{d.month} {currentYear}</p>
                          <div className="space-y-0.5 tabular-nums">
                            <div className="flex justify-between">
                              <span className="text-[#B8CBE0]">Expected</span>
                              <span className="font-semibold">
                                {formatINR(d.expected)}
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-[#E1EAF4]">Collected</span>
                              <span className="font-semibold">
                                {formatINR(d.collected)}
                              </span>
                            </div>
                          </div>
                        </div>
                      )}
                      <div className="w-full flex items-end justify-center gap-0.5 sm:gap-1 h-[200px]">
                        <div
                          className="w-2 sm:w-2.5 rounded-t bg-[#B8CBE0]/85 transition-all"
                          style={{ height: `${expH}px` }}
                        />
                        <div
                          className={`w-2 sm:w-2.5 rounded-t transition-all ${
                            isHovered ? "bg-[#08756E]" : "bg-[#0F8B83]"
                          }`}
                          style={{ height: `${colH}px` }}
                        />
                      </div>
                      <span
                        className={`text-[10px] mt-2 ${
                          isCurrent
                            ? "font-bold text-[#0F8B83]"
                            : "font-medium text-[#7186A5]"
                        }`}
                      >
                        {d.month}
                      </span>
                    </div>
                  );
                })}
              </div>
              </div>
            </div>
          </div>
        </FlatCard>

        {/* Payment Status Distribution Donut */}
        <FlatCard className="p-5 flex flex-col">
          <div className="mb-4">
            <h2 className="text-sm sm:text-base font-bold text-[#102A56]">
              Payment Status Distribution
            </h2>
            <p className="text-xs text-[#7186A5] mt-0.5">
              {totalCount} bills for {formatMonthLabel(billingMonth)}
            </p>
          </div>

          <div className="flex-1 flex flex-col sm:flex-row xl:flex-col items-center justify-center gap-5">
            <div className="relative w-36 h-36 shrink-0">
              <svg viewBox="0 0 140 140" className="w-full h-full -rotate-90">
                <circle
                  cx="70"
                  cy="70"
                  r={radius}
                  fill="none"
                  stroke="#F5F8FC"
                  strokeWidth="16"
                />
                {totalCount > 0 &&
                  statusSegments.map((seg, idx) => {
                    if (seg.count === 0) return null;
                    const dash = (seg.count / totalCount) * circumference;
                    return (
                      <circle
                        key={seg.label}
                        cx="70"
                        cy="70"
                        r={radius}
                        fill="none"
                        stroke={seg.color}
                        strokeWidth="16"
                        strokeDasharray={`${dash} ${circumference}`}
                        strokeDashoffset={getOffset(idx)}
                      />
                    );
                  })}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-2xl font-bold text-[#102A56] tabular-nums">
                  {collectionRate}%
                </span>
                <span className="text-[10px] font-medium uppercase tracking-wider text-[#7186A5]">
                  Collected
                </span>
              </div>
            </div>

            <div className="flex-1 w-full space-y-2.5">
              {statusSegments.map((seg) => {
                const pct =
                  totalCount > 0
                    ? Math.round((seg.count / totalCount) * 100)
                    : 0;
                return (
                  <div key={seg.label}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="font-semibold text-[#102A56] inline-flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: seg.color }}
                        />
                        {seg.label}
                      </span>
                      <span className="text-[#7186A5] tabular-nums">
                        <strong className="text-[#102A56]">{seg.count}</strong>{" "}
                        · {pct}%
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[#F5F8FC] overflow-hidden">
                      <div
                        className={`h-full rounded-full ${seg.barCls}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </FlatCard>
      </div>

      {/* Bottom Operational Widgets */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        {/* Recent Transactions */}
        <FlatCard className="p-5 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-[#102A56]">
              Recent Transactions
            </h2>
            <button
              type="button"
              onClick={() => onNavigate("payments")}
              className="text-xs font-semibold text-[#0F8B83] hover:underline cursor-pointer"
            >
              View all
            </button>
          </div>
          <div className="space-y-2.5 flex-1">
            {recentTransactions.map((tx) => (
              <button
                key={tx.id}
                type="button"
                onClick={() => onViewReceipt(tx)}
                className="w-full text-left flex items-center justify-between gap-2 p-2.5 rounded-xl border border-[#E1EAF4]/60 hover:bg-[#F5F8FC]/60 transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#102A56] truncate">
                    {tx.studentName}
                  </p>
                  <div className="flex items-center gap-2 mt-1">
                    <MethodPill method={tx.method} />
                    <span className="text-[10px] text-[#7186A5]">
                      {formatDisplayDate(tx.paymentDate)}
                    </span>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-xs font-bold text-[#15803D] tabular-nums">
                    +{formatINR(tx.amount)}
                  </p>
                  <div className="mt-1">
                    <StatusPill status={tx.status} />
                  </div>
                </div>
              </button>
            ))}
          </div>
        </FlatCard>

        {/* Upcoming Rent Due Dates */}
        <FlatCard className="p-5 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-[#102A56]">
              Upcoming Due Dates
            </h2>
            <button
              type="button"
              onClick={() => onNavigate("bills")}
              className="text-xs font-semibold text-[#0F8B83] hover:underline cursor-pointer"
            >
              Rent bills
            </button>
          </div>
          <div className="space-y-2.5 flex-1">
            {upcomingDues.length === 0 ? (
              <p className="text-xs text-[#7186A5] py-8 text-center">
                No upcoming unpaid rent due dates.
              </p>
            ) : (
              upcomingDues.map((bill) => (
                <div
                  key={bill.id}
                  className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-[#E1EAF4]/60 bg-[#F5F8FC]/35"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#102A56] truncate">
                      {bill.studentName}
                    </p>
                    <p className="text-[11px] text-[#7186A5] mt-0.5">
                      Room {bill.roomNumber} · Due{" "}
                      <strong className="text-[#102A56]">
                        {formatDisplayDate(bill.dueDate)}
                      </strong>
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs font-bold text-[#0F8B83] tabular-nums">
                      {formatINR(bill.remainingAmount)}
                    </p>
                    <button
                      type="button"
                      onClick={() => onOpenRecordPayment(bill)}
                      className="text-[10px] font-semibold text-[#0F8B83] hover:underline mt-0.5 cursor-pointer"
                    >
                      Collect →
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </FlatCard>

        {/* Students with Pending Payments */}
        <FlatCard className="p-5 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-[#102A56]">
              Students with Pending Dues
            </h2>
            <button
              type="button"
              onClick={() => onNavigate("dues")}
              className="text-xs font-semibold text-[#0F8B83] hover:underline cursor-pointer"
            >
              Student dues
            </button>
          </div>
          <div className="space-y-2.5 flex-1">
            {pendingStudentsList.length === 0 ? (
              <div className="py-8 text-center">
                <CheckCircle2 className="w-7 h-7 text-[#15803D] mx-auto mb-2" />
                <p className="text-xs font-semibold text-[#102A56]">
                  All residents have cleared this month&apos;s rent!
                </p>
              </div>
            ) : (
              pendingStudentsList.map((bill) => (
                <div
                  key={bill.id}
                  className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-[#E1EAF4]/60 hover:bg-[#F5F8FC]/45 transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-[#0F8B83] text-[#F5F8FC] text-[10px] font-bold flex items-center justify-center shrink-0">
                      {getInitials(bill.studentName)}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#102A56] truncate">
                        {bill.studentName}
                      </p>
                      <p className="text-[10px] text-[#7186A5]">
                        Room {bill.roomNumber} ·{" "}
                        <span className="font-semibold text-[#0F8B83]">
                          {formatINR(bill.remainingAmount)} due
                        </span>
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenRecordPayment(bill)}
                    className="h-7 px-2.5 rounded-lg bg-[#F5F8FC] hover:bg-[#0F8B83] text-[#0F8B83] hover:text-[#F5F8FC] border border-[#E1EAF4] text-[11px] font-semibold transition-colors shrink-0 cursor-pointer"
                  >
                    Collect
                  </button>
                </div>
              ))
            )}
          </div>
        </FlatCard>
      </div>
      </div>
    </div>
  );
}
