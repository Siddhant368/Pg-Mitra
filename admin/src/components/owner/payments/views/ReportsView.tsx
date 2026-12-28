"use client";

import React, { useMemo, useState } from "react";
import { Download, FileSpreadsheet } from "lucide-react";
import {
  ComputedBill,
  MonthlySeriesPoint,
  PAYMENT_METHODS,
  PaymentTransaction,
  exportToCsv,
  formatCompactINR,
  formatDisplayDate,
  formatINR,
  formatMonthLabel,
} from "../paymentData";
import {
  FlatCard,
  PrimaryButton,
  SecondaryButton,
  StatusPill,
} from "../ui";

interface ReportsViewProps {
  bills: ComputedBill[];
  payments: PaymentTransaction[];
  monthlySeries: MonthlySeriesPoint[];
  billingMonth: string;
  onNotify: (title: string, description: string) => void;
}

export default function ReportsView({
  bills,
  payments,
  monthlySeries,
  billingMonth,
  onNotify,
}: ReportsViewProps) {
  const [reportTab, setReportTab] = useState<"monthly" | "pending" | "overdue">(
    "monthly"
  );

  const reportYear = billingMonth.split("-")[0] || String(new Date().getFullYear());
  const pendingBills = bills.filter(
    (b) => b.status === "Unpaid" || b.status === "Partially Paid"
  );
  const overdueBills = bills.filter((b) => b.status === "Overdue");

  const revenueSeries = monthlySeries;
  const maxRevenue = Math.max(
    ...revenueSeries.map((r) => Math.max(r.expected, r.collected)),
    1
  );

  const methodStats = useMemo(() => {
    const successful = payments.filter((p) => p.status === "Success");
    const grandTotal = successful.reduce((s, p) => s + p.amount, 0) || 1;
    const colors: Record<string, string> = {
      UPI: "bg-[#0F8B83]",
      "Bank Transfer": "bg-[#3B82F6]",
      Card: "bg-[#B8CBE0]",
      Cash: "bg-[#F59E0B]",
      Other: "bg-[#94A3B8]",
    };
    return PAYMENT_METHODS.map((method) => {
      const subset = successful.filter((p) => p.method === method);
      const total = subset.reduce((s, p) => s + p.amount, 0);
      return {
        method,
        count: subset.length,
        total,
        pct: Math.round((total / grandTotal) * 100),
        barCls: colors[method] || "bg-[#0F8B83]",
      };
    }).sort((a, b) => b.total - a.total);
  }, [payments]);

  const handleExportCsv = () => {
    if (reportTab === "monthly") {
      exportToCsv("pgmitra-monthly-collection-report.csv", [
        ["Month", "Expected Rent", "Collected Rent", "Pending", "Collection %"],
        ...revenueSeries.map((r) => [
          `${r.month} 2026`,
          r.expected,
          r.collected,
          Math.max(0, r.expected - r.collected),
          `${Math.round((r.collected / Math.max(r.expected, 1)) * 100)}%`,
        ]),
      ]);
    } else {
      const source = reportTab === "pending" ? pendingBills : overdueBills;
      exportToCsv(`pgmitra-${reportTab}-report.csv`, [
        [
          "Bill Number",
          "Student",
          "Room",
          "Total Bill",
          "Paid",
          "Remaining",
          "Due Date",
          "Status",
        ],
        ...source.map((b) => [
          b.billNumber,
          b.studentName,
          b.roomNumber,
          b.totalBill,
          b.paidAmount,
          b.remainingAmount,
          b.dueDate,
          b.status,
        ]),
      ]);
    }
    onNotify("CSV Exported", "Report downloaded successfully.");
  };

  const handleDownloadReport = () => {
    onNotify(
      "Report Ready",
      `Generated formatted ${reportTab} summary report for ${formatMonthLabel(billingMonth)} (demo action).`
    );
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#102A56] tracking-tight">
            Reports &amp; Analytics
          </h1>
          <p className="text-xs sm:text-sm text-[#7186A5] mt-0.5">
            Monthly collection trends, pending dues, overdue summaries &amp; payment mix.
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <SecondaryButton onClick={handleExportCsv}>
            <FileSpreadsheet className="w-4 h-4 text-[#0F8B83]" />
            Export CSV
          </SecondaryButton>
          <PrimaryButton onClick={handleDownloadReport}>
            <Download className="w-4 h-4" />
            Download Report
          </PrimaryButton>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-[1.55fr_1fr] gap-4">
        {/* Monthly Revenue Bar Chart */}
        <FlatCard className="p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm sm:text-base font-bold text-[#102A56]">
                Monthly Revenue Chart ({reportYear})
              </h2>
              <p className="text-xs text-[#7186A5]">
                Expected vs collected rent across all 12 months
              </p>
            </div>
            <span className="text-xs font-bold text-[#0F8B83] bg-[#F5F8FC] border border-[#E1EAF4] px-2.5 py-1 rounded-full tabular-nums">
              {formatCompactINR(
                revenueSeries.reduce((s, r) => s + r.collected, 0)
              )}{" "}
              YTD
            </span>
          </div>

          <div className="overflow-x-auto no-scrollbar">
          <div className="min-w-[320px] h-[220px] flex items-end gap-1.5 sm:gap-2.5 pt-4 border-b border-[#E1EAF4]/70 pb-1">
            {revenueSeries.map((r) => {
              const expH = Math.max(6, (r.expected / maxRevenue) * 185);
              const colH = Math.max(6, (r.collected / maxRevenue) * 185);
              return (
                <div
                  key={r.month}
                  className="flex-1 flex flex-col items-center justify-end h-full group"
                  title={`${r.month}: Collected ${formatINR(r.collected)} / Expected ${formatINR(r.expected)}`}
                >
                  <div className="w-full flex items-end justify-center gap-0.5 sm:gap-1 h-[185px]">
                    <div
                      className="w-2 sm:w-2.5 rounded-t bg-[#B8CBE0]"
                      style={{ height: `${expH}px` }}
                    />
                    <div
                      className="w-2 sm:w-2.5 rounded-t bg-[#0F8B83] group-hover:bg-[#08756E] transition-colors"
                      style={{ height: `${colH}px` }}
                    />
                  </div>
                  <span className="text-[10px] font-medium text-[#7186A5] mt-1.5">
                    {r.month}
                  </span>
                </div>
              );
            })}
          </div>
          </div>
          <div className="flex items-center gap-4 mt-3 text-[11px] font-medium text-[#7186A5]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#B8CBE0]" />
              Expected Rent
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#0F8B83]" />
              Collected Revenue
            </span>
          </div>
        </FlatCard>

        {/* Payment Method Distribution */}
        <FlatCard className="p-5">
          <h2 className="text-sm sm:text-base font-bold text-[#102A56]">
            Payment Method Distribution
          </h2>
          <p className="text-xs text-[#7186A5] mt-0.5 mb-5">
            Share of successful collections by channel
          </p>

          <div className="space-y-4">
            {methodStats.map((item) => (
              <div key={item.method}>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-semibold text-[#102A56]">
                    {item.method}{" "}
                    <span className="text-[10px] font-normal text-[#7186A5]">
                      ({item.count})
                    </span>
                  </span>
                  <span className="tabular-nums text-[#102A56] font-bold">
                    {formatINR(item.total)}{" "}
                    <span className="text-[#7186A5] font-medium">
                      · {item.pct}%
                    </span>
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-[#F5F8FC] overflow-hidden">
                  <div
                    className={`h-full rounded-full ${item.barCls}`}
                    style={{ width: `${item.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </FlatCard>
      </div>

      {/* Report Selector Tabs + Table */}
      <FlatCard className="overflow-hidden">
        <div className="px-4 sm:px-5 py-3.5 border-b border-[#E1EAF4] bg-[#F5F8FC]/55 flex flex-wrap items-center gap-2">
          {(
            [
              { key: "monthly", label: "Monthly Collection Report" },
              {
                key: "pending",
                label: `Pending Rent Report (${pendingBills.length})`,
              },
              {
                key: "overdue",
                label: `Overdue Payment Report (${overdueBills.length})`,
              },
            ] as const
          ).map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setReportTab(t.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                reportTab === t.key
                  ? "bg-[#0F8B83] text-[#F5F8FC] border-[#0F8B83]"
                  : "bg-white text-[#7186A5] border-[#E1EAF4] hover:text-[#102A56]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block overflow-x-auto">
          {reportTab === "monthly" ? (
            <table className="w-full min-w-[640px] text-xs tabular-nums">
              <thead className="bg-[#F5F8FC]/45 border-b border-[#E1EAF4]">
                <tr className="text-left text-[10px] uppercase tracking-wider text-[#7186A5]">
                  <th className="px-5 py-3 font-bold">Month</th>
                  <th className="px-4 py-3 font-bold text-right">
                    Expected Rent
                  </th>
                  <th className="px-4 py-3 font-bold text-right">
                    Collected Rent
                  </th>
                  <th className="px-4 py-3 font-bold text-right">Pending</th>
                  <th className="px-5 py-3 font-bold">Collection Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF2F7]">
                {revenueSeries.map((r) => {
                  const pct = Math.round(
                    (r.collected / Math.max(r.expected, 1)) * 100
                  );
                  return (
                    <tr key={r.month} className="hover:bg-[#F5F8FC]/30">
                      <td className="px-5 py-3 font-bold text-[#102A56]">
                        {r.month} 2026
                      </td>
                      <td className="px-4 py-3 text-right text-[#102A56]">
                        {formatINR(r.expected)}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-[#15803D]">
                        {formatINR(r.collected)}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-[#0F8B83]">
                        {formatINR(Math.max(0, r.expected - r.collected))}
                      </td>
                      <td className="px-5 py-3 w-48">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-2 rounded-full bg-[#F5F8FC] overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[#0F8B83]"
                              style={{ width: `${Math.min(100, pct)}%` }}
                            />
                          </div>
                          <span className="font-bold text-[#102A56] w-9 text-right">
                            {pct}%
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            <table className="w-full min-w-[700px] text-xs tabular-nums">
              <thead className="bg-[#F5F8FC]/45 border-b border-[#E1EAF4]">
                <tr className="text-left text-[10px] uppercase tracking-wider text-[#7186A5]">
                  <th className="px-5 py-3 font-bold">Bill Number</th>
                  <th className="px-4 py-3 font-bold">Student</th>
                  <th className="px-4 py-3 font-bold">Room</th>
                  <th className="px-4 py-3 font-bold text-right">Total</th>
                  <th className="px-4 py-3 font-bold text-right">Remaining</th>
                  <th className="px-4 py-3 font-bold">Due Date</th>
                  <th className="px-5 py-3 font-bold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF2F7]">
                {(reportTab === "pending" ? pendingBills : overdueBills).map(
                  (b) => (
                    <tr key={b.id} className="hover:bg-[#F5F8FC]/30">
                      <td className="px-5 py-3 font-mono font-semibold text-[#102A56]">
                        {b.billNumber}
                      </td>
                      <td className="px-4 py-3 font-semibold text-[#102A56]">
                        {b.studentName}
                      </td>
                      <td className="px-4 py-3 text-[#7186A5]">
                        {b.roomNumber}
                      </td>
                      <td className="px-4 py-3 text-right text-[#102A56]">
                        {formatINR(b.totalBill)}
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-[#BE123C]">
                        {formatINR(b.remainingAmount)}
                      </td>
                      <td className="px-4 py-3 text-[#7186A5]">
                        {formatDisplayDate(b.dueDate)}
                      </td>
                      <td className="px-5 py-3">
                        <StatusPill status={b.status} />
                      </td>
                    </tr>
                  )
                )}
              </tbody>
            </table>
          )}
        </div>

        {/* Mobile Report Cards */}
        <div className="md:hidden divide-y divide-[#EDF2F7]">
          {reportTab === "monthly"
            ? revenueSeries.map((r) => {
                const pct = Math.round(
                  (r.collected / Math.max(r.expected, 1)) * 100
                );
                return (
                  <div key={r.month} className="p-4 space-y-2 text-xs tabular-nums">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[#102A56]">{r.month} 2026</span>
                      <span className="font-bold text-[#0F8B83]">{pct}% collected</span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-center bg-[#F5F8FC] rounded-xl p-2">
                      <div>
                        <p className="text-[10px] text-[#7186A5]">Expected</p>
                        <p className="font-bold text-[#102A56]">{formatCompactINR(r.expected)}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-[#7186A5]">Collected</p>
                        <p className="font-bold text-[#15803D]">{formatCompactINR(r.collected)}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-[#7186A5]">Pending</p>
                        <p className="font-bold text-[#B45309]">{formatCompactINR(Math.max(0, r.expected - r.collected))}</p>
                      </div>
                    </div>
                    <div className="h-1.5 rounded-full bg-[#F5F8FC] overflow-hidden">
                      <div className="h-full rounded-full bg-[#0F8B83]" style={{ width: `${Math.min(100, pct)}%` }} />
                    </div>
                  </div>
                );
              })
            : (reportTab === "pending" ? pendingBills : overdueBills).map((b) => (
                <div key={b.id} className="p-4 space-y-2 text-xs tabular-nums">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-bold text-[#102A56]">{b.studentName}</p>
                      <p className="text-[10px] font-mono text-[#7186A5]">
                        {b.billNumber} · Room {b.roomNumber}
                      </p>
                    </div>
                    <StatusPill status={b.status} />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-[#7186A5]">
                    <span>Due {formatDisplayDate(b.dueDate)}</span>
                    <span className="font-bold text-[#BE123C]">
                      {formatINR(b.remainingAmount)} remaining
                    </span>
                  </div>
                </div>
              ))}
        </div>
      </FlatCard>
    </div>
  );
}
