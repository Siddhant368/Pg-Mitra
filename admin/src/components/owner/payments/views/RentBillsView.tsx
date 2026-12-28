"use client";

import React, { useMemo, useState } from "react";
import {
  Download,
  IndianRupee,
  Layers,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
  X,
} from "lucide-react";
import {
  BillStatus,
  ComputedBill,
  MONTH_OPTIONS,
  exportToCsv,
  formatDisplayDate,
  formatINR,
  formatMonthLabel,
} from "../paymentData";
import {
  EmptyState,
  FlatCard,
  Pagination,
  PrimaryButton,
  SecondaryButton,
  StatusPill,
} from "../ui";

const PAGE_SIZE = 8;

interface RentBillsViewProps {
  bills: ComputedBill[];
  billingMonth: string;
  onChangeBillingMonth: (month: string) => void;
  onOpenIndividualBill: () => void;
  onOpenBulkBills: () => void;
  onRecordPayment: (bill: ComputedBill) => void;
  onDeleteBill?: (bill: ComputedBill) => void;
}

export default function RentBillsView({
  bills,
  billingMonth,
  onChangeBillingMonth,
  onOpenIndividualBill,
  onOpenBulkBills,
  onRecordPayment,
  onDeleteBill,
}: RentBillsViewProps) {
  const [search, setSearch] = useState("");
  const [roomFilter, setRoomFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState<"All" | BillStatus>("All");
  const [monthScope, setMonthScope] = useState<"SELECTED" | "ALL">("SELECTED");
  const [page, setPage] = useState(1);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const activeFilterCount =
    (roomFilter !== "All" ? 1 : 0) +
    (statusFilter !== "All" ? 1 : 0) +
    (monthScope === "ALL" ? 1 : 0);

  const rooms = useMemo(() => {
    const set = new Set(bills.map((b) => b.roomNumber));
    return ["All", ...Array.from(set).sort()];
  }, [bills]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bills
      .filter((b) => {
        if (monthScope === "SELECTED" && b.billingMonth !== billingMonth)
          return false;
        if (roomFilter !== "All" && b.roomNumber !== roomFilter) return false;
        if (statusFilter !== "All" && b.status !== statusFilter) return false;
        if (
          q &&
          ![b.studentName, b.billNumber, b.roomNumber].some((v) =>
            v.toLowerCase().includes(q)
          )
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [bills, billingMonth, monthScope, roomFilter, statusFilter, search]);

  const paginated = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, page]);

  const totals = useMemo(
    () => ({
      totalBill: filtered.reduce((s, b) => s + b.totalBill, 0),
      totalPaid: filtered.reduce((s, b) => s + b.paidAmount, 0),
      totalRemaining: filtered.reduce((s, b) => s + b.remainingAmount, 0),
    }),
    [filtered]
  );

  const clearFilters = () => {
    setSearch("");
    setRoomFilter("All");
    setStatusFilter("All");
    setMonthScope("SELECTED");
    setPage(1);
  };

  const handleExport = () => {
    exportToCsv(`pgmitra-rent-bills-${billingMonth}.csv`, [
      [
        "Bill Number",
        "Student Name",
        "Room",
        "Billing Month",
        "Rent",
        "Electricity",
        "Maintenance",
        "Extra",
        "Discount",
        "Total Bill",
        "Paid Amount",
        "Remaining Amount",
        "Due Date",
        "Status",
      ],
      ...filtered.map((b) => [
        b.billNumber,
        b.studentName,
        b.roomNumber,
        formatMonthLabel(b.billingMonth),
        b.rentAmount,
        b.electricityCharges,
        b.maintenanceCharges,
        b.extraCharges,
        b.discount,
        b.totalBill,
        b.paidAmount,
        b.remainingAmount,
        b.dueDate,
        b.status,
      ]),
    ]);
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#102A56] tracking-tight">
            Rent Bills
          </h1>
          <p className="text-xs sm:text-sm text-[#7186A5] mt-0.5">
            Generate, inspect, and manage monthly rent invoices for all rooms.
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <SecondaryButton onClick={onOpenBulkBills}>
            <Layers className="w-4 h-4 text-[#0F8B83]" />
            Generate Bulk Bills
          </SecondaryButton>
          <PrimaryButton onClick={onOpenIndividualBill}>
            <Plus className="w-4 h-4" />
            Generate Individual Bill
          </PrimaryButton>
        </div>
      </div>

      {/* Totals Strip */}
      <div className="grid grid-cols-3 gap-3">
        <FlatCard className="p-3.5 sm:p-4">
          <p className="text-[11px] font-medium text-[#7186A5]">
            Filtered Total Bill
          </p>
          <p className="text-base sm:text-xl font-bold text-[#102A56] mt-0.5 tabular-nums">
            {formatINR(totals.totalBill)}
          </p>
        </FlatCard>
        <FlatCard className="p-3.5 sm:p-4">
          <p className="text-[11px] font-medium text-[#7186A5]">Collected</p>
          <p className="text-base sm:text-xl font-bold text-[#15803D] mt-0.5 tabular-nums">
            {formatINR(totals.totalPaid)}
          </p>
        </FlatCard>
        <FlatCard className="p-3.5 sm:p-4">
          <p className="text-[11px] font-medium text-[#7186A5]">Remaining</p>
          <p className="text-base sm:text-xl font-bold text-[#0F8B83] mt-0.5 tabular-nums">
            {formatINR(totals.totalRemaining)}
          </p>
        </FlatCard>
      </div>

      {/* Filters Toolbar */}
      <FlatCard className="p-3.5 sm:p-4 space-y-3">
        <div className="flex md:hidden items-center gap-2">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-[#7186A5] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search student or bill #..."
              className="w-full h-11 pl-9 pr-8 rounded-xl border border-[#E1EAF4] bg-[#F5F8FC]/45 focus:bg-white text-sm text-[#102A56] outline-none focus:border-[#0F8B83]"
            />
            {search && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setPage(1);
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#7186A5] cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => setMobileFiltersOpen((v) => !v)}
            className={`h-11 px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer ${
              mobileFiltersOpen || activeFilterCount > 0
                ? "bg-[#E8F7F5] text-[#0F8B83] border-[#0F8B83]/40"
                : "bg-white text-[#102A56] border-[#E1EAF4]"
            }`}
            aria-expanded={mobileFiltersOpen}
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>Filters</span>
            {activeFilterCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-[#0F8B83] text-white text-[10px] leading-none">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>

        <div
          className={`${
            mobileFiltersOpen ? "grid" : "hidden md:grid"
          } grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1.4fr_165px_135px_145px_auto] gap-2.5`}
        >
          <div className="relative hidden md:block">
            <Search className="w-4 h-4 text-[#7186A5] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search student, bill # or room..."
              className="w-full h-10 pl-9 pr-8 rounded-xl border border-[#E1EAF4] bg-[#F5F8FC]/45 focus:bg-white text-xs sm:text-sm text-[#102A56] outline-none focus:border-[#0F8B83]"
            />
            {search && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setPage(1);
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#7186A5] hover:text-[#102A56] cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <select
            value={monthScope === "ALL" ? "ALL" : billingMonth}
            onChange={(e) => {
              const val = e.target.value;
              if (val === "ALL") {
                setMonthScope("ALL");
              } else {
                setMonthScope("SELECTED");
                onChangeBillingMonth(val);
              }
              setPage(1);
            }}
            aria-label="Filter billing month"
            className="h-10 px-3 rounded-xl border border-[#E1EAF4] bg-white text-xs sm:text-sm font-medium text-[#102A56] outline-none focus:border-[#0F8B83]"
          >
            <option value="ALL">All Months</option>
            {MONTH_OPTIONS.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>

          <select
            value={roomFilter}
            onChange={(e) => {
              setRoomFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by room"
            className="h-10 px-3 rounded-xl border border-[#E1EAF4] bg-white text-xs sm:text-sm font-medium text-[#102A56] outline-none focus:border-[#0F8B83]"
          >
            {rooms.map((r) => (
              <option key={r} value={r}>
                {r === "All" ? "All Rooms" : `Room ${r}`}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as "All" | BillStatus);
              setPage(1);
            }}
            aria-label="Filter by status"
            className="h-10 px-3 rounded-xl border border-[#E1EAF4] bg-white text-xs sm:text-sm font-medium text-[#102A56] outline-none focus:border-[#0F8B83]"
          >
            <option value="All">All Statuses</option>
            <option value="Paid">Paid</option>
            <option value="Partially Paid">Partially Paid</option>
            <option value="Unpaid">Unpaid</option>
            <option value="Overdue">Overdue</option>
          </select>

          <SecondaryButton onClick={handleExport} disabled={!filtered.length}>
            <Download className="w-4 h-4 text-[#0F8B83]" />
            CSV
          </SecondaryButton>
        </div>
      </FlatCard>

      {/* Empty State */}
      {paginated.length === 0 ? (
        <EmptyState
          title="No rent bills match your filters"
          description="Try switching billing months, clearing filters, or generating a new bill."
          action={
            <SecondaryButton onClick={clearFilters}>
              Clear filters
            </SecondaryButton>
          }
        />
      ) : (
        <>
          {/* Desktop Table */}
          <FlatCard className="hidden md:block overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1160px] text-xs">
                <thead className="bg-[#F5F8FC]/85 border-b border-[#E1EAF4]">
                  <tr className="text-left text-[10px] uppercase tracking-wider text-[#7186A5]">
                    <th className="px-4 py-3 font-bold">Bill # &amp; Student</th>
                    <th className="px-3 py-3 font-bold">Room</th>
                    <th className="px-3 py-3 font-bold text-right">Rent</th>
                    <th className="px-3 py-3 font-bold text-right">Elec.</th>
                    <th className="px-3 py-3 font-bold text-right">Maint.</th>
                    <th className="px-3 py-3 font-bold text-right">Extra</th>
                    <th className="px-3 py-3 font-bold text-right">Discount</th>
                    <th className="px-3 py-3 font-bold text-right">
                      Total Bill
                    </th>
                    <th className="px-3 py-3 font-bold text-right">
                      Remaining
                    </th>
                    <th className="px-3 py-3 font-bold">Due Date</th>
                    <th className="px-3 py-3 font-bold">Status</th>
                    <th className="px-4 py-3 font-bold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDF2F7] tabular-nums">
                  {paginated.map((bill) => (
                    <tr
                      key={bill.id}
                      className="hover:bg-[#F5F8FC]/35 transition-colors"
                    >
                      <td className="px-4 py-3">
                        <p className="font-bold text-[#102A56]">
                          {bill.studentName}
                        </p>
                        <p className="text-[10px] font-mono text-[#7186A5] mt-0.5">
                          {bill.billNumber} · {formatMonthLabel(bill.billingMonth)}
                        </p>
                      </td>
                      <td className="px-3 py-3 font-semibold text-[#102A56]">
                        {bill.roomNumber}
                      </td>
                      <td className="px-3 py-3 text-right text-[#102A56]">
                        {formatINR(bill.rentAmount)}
                      </td>
                      <td className="px-3 py-3 text-right text-[#7186A5]">
                        {formatINR(bill.electricityCharges)}
                      </td>
                      <td className="px-3 py-3 text-right text-[#7186A5]">
                        {formatINR(bill.maintenanceCharges)}
                      </td>
                      <td className="px-3 py-3 text-right text-[#7186A5]">
                        {formatINR(bill.extraCharges)}
                      </td>
                      <td className="px-3 py-3 text-right text-[#15803D]">
                        {bill.discount > 0 ? `-${formatINR(bill.discount)}` : "—"}
                      </td>
                      <td className="px-3 py-3 text-right font-bold text-[#102A56]">
                        {formatINR(bill.totalBill)}
                      </td>
                      <td
                        className={`px-3 py-3 text-right font-bold ${
                          bill.remainingAmount > 0
                            ? "text-[#0F8B83]"
                            : "text-[#15803D]"
                        }`}
                      >
                        {formatINR(bill.remainingAmount)}
                      </td>
                      <td className="px-3 py-3 text-[#7186A5] whitespace-nowrap">
                        {formatDisplayDate(bill.dueDate)}
                      </td>
                      <td className="px-3 py-3">
                        <StatusPill status={bill.status} />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          {bill.remainingAmount > 0 && (
                            <button
                              type="button"
                              onClick={() => onRecordPayment(bill)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0F8B83] hover:bg-[#08756E] text-[#F5F8FC] text-[11px] font-semibold cursor-pointer"
                            >
                              <IndianRupee className="w-3 h-3" />
                              Pay
                            </button>
                          )}
                          {onDeleteBill && bill.paidAmount === 0 && (
                            <button
                              type="button"
                              onClick={() => onDeleteBill(bill)}
                              className="p-1.5 rounded-lg border border-[#E1EAF4] text-[#7186A5] hover:text-[#E11D48] hover:bg-[#FFF1F2] transition-colors cursor-pointer"
                              title="Delete unpaid bill"
                              aria-label={`Delete bill ${bill.billNumber}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </FlatCard>

          {/* Mobile App-Style Bill Cards (Desktop table untouched) */}
          <div className="md:hidden space-y-3">
            {paginated.map((bill) => {
              const paidPct =
                bill.totalBill > 0
                  ? Math.min(100, Math.round((bill.paidAmount / bill.totalBill) * 100))
                  : 0;
              return (
                <div
                  key={bill.id}
                  className="bg-white border border-[#E1EAF4] rounded-2xl p-4 shadow-[0_2px_10px_rgba(16,42,86,0.04)] space-y-3"
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-2xl bg-[#E8F7F5] text-[#0F8B83] text-xs font-black flex items-center justify-center shrink-0">
                        {bill.roomNumber}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#102A56] truncate">
                          {bill.studentName}
                        </p>
                        <p className="text-[11px] font-mono text-[#7186A5] truncate">
                          {bill.billNumber}
                        </p>
                      </div>
                    </div>
                    <StatusPill status={bill.status} />
                  </div>

                  {/* Amount & Progress */}
                  <div className="space-y-1.5">
                    <div className="flex items-baseline justify-between tabular-nums">
                      <span className="text-lg font-black text-[#102A56]">
                        {formatINR(bill.totalBill)}
                      </span>
                      <span
                        className={`text-xs font-bold ${
                          bill.remainingAmount > 0 ? "text-[#BE123C]" : "text-[#15803D]"
                        }`}
                      >
                        {bill.remainingAmount > 0
                          ? `${formatINR(bill.remainingAmount)} due`
                          : "Fully paid"}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[#F1F5F9] overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          bill.status === "Paid"
                            ? "bg-[#15803D]"
                            : bill.status === "Overdue"
                            ? "bg-[#E11D48]"
                            : bill.status === "Partially Paid"
                            ? "bg-[#0EA5E9]"
                            : "bg-[#F59E0B]"
                        }`}
                        style={{ width: `${paidPct}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-[#7186A5] tabular-nums">
                      <span>Paid {formatINR(bill.paidAmount)} ({paidPct}%)</span>
                      <span>Due {formatDisplayDate(bill.dueDate)}</span>
                    </div>
                  </div>

                  {(bill.remainingAmount > 0 || (onDeleteBill && bill.paidAmount === 0)) && (
                    <div className="flex items-center gap-2 pt-2 border-t border-[#EDF2F7]">
                      {bill.remainingAmount > 0 && (
                        <button
                          type="button"
                          onClick={() => onRecordPayment(bill)}
                          className="flex-1 h-10 rounded-xl bg-[#0F8B83] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 active:scale-[0.98] transition-transform"
                        >
                          <IndianRupee className="w-3.5 h-3.5" />
                          Record Payment
                        </button>
                      )}
                      {onDeleteBill && bill.paidAmount === 0 && (
                        <button
                          type="button"
                          onClick={() => onDeleteBill(bill)}
                          className="h-10 w-10 rounded-xl border border-[#FECDD3] bg-[#FFF1F2] text-[#E11D48] inline-flex items-center justify-center shrink-0"
                          aria-label="Delete bill"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <Pagination
            page={page}
            totalItems={filtered.length}
            pageSize={PAGE_SIZE}
            onChange={setPage}
            label="bills"
          />
        </>
      )}
    </div>
  );
}
