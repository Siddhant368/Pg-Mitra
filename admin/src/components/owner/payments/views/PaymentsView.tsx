"use client";

import React, { useMemo, useState } from "react";
import {
  Eye,
  IndianRupee,
  ReceiptText,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import {
  PAYMENT_METHODS,
  PaymentMethod,
  PaymentTransaction,
  TransactionStatus,
  formatDisplayDate,
  formatINR,
} from "../paymentData";
import {
  EmptyState,
  FlatCard,
  MethodPill,
  Pagination,
  PrimaryButton,
  SecondaryButton,
  StatusPill,
} from "../ui";

const PAGE_SIZE = 8;

interface PaymentsViewProps {
  payments: PaymentTransaction[];
  onOpenRecordPayment: () => void;
  onViewPayment: (payment: PaymentTransaction) => void;
  onViewReceipt: (payment: PaymentTransaction) => void;
}

export default function PaymentsView({
  payments,
  onOpenRecordPayment,
  onViewPayment,
  onViewReceipt,
}: PaymentsViewProps) {
  const [search, setSearch] = useState("");
  const [methodFilter, setMethodFilter] = useState<"All" | PaymentMethod>(
    "All"
  );
  const [statusFilter, setStatusFilter] = useState<"All" | TransactionStatus>(
    "All"
  );
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [page, setPage] = useState(1);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const activeFilterCount =
    (methodFilter !== "All" ? 1 : 0) +
    (statusFilter !== "All" ? 1 : 0) +
    (fromDate ? 1 : 0) +
    (toDate ? 1 : 0);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return payments
      .filter((p) => {
        if (methodFilter !== "All" && p.method !== methodFilter) return false;
        if (statusFilter !== "All" && p.status !== statusFilter) return false;
        if (fromDate && p.paymentDate < fromDate) return false;
        if (toDate && p.paymentDate > toDate) return false;
        if (
          q &&
          ![
            p.transactionId,
            p.studentName,
            p.roomNumber,
            p.billNumber,
            p.reference,
          ].some((v) => v.toLowerCase().includes(q))
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => b.paymentDate.localeCompare(a.paymentDate));
  }, [payments, search, methodFilter, statusFilter, fromDate, toDate]);

  const paginated = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, page]);

  const successVolume = useMemo(
    () =>
      filtered
        .filter((p) => p.status === "Success")
        .reduce((sum, p) => sum + p.amount, 0),
    [filtered]
  );

  const clearFilters = () => {
    setSearch("");
    setMethodFilter("All");
    setStatusFilter("All");
    setFromDate("");
    setToDate("");
    setPage(1);
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#102A56] tracking-tight">
            Payments
          </h1>
          <p className="text-xs sm:text-sm text-[#7186A5] mt-0.5">
            Track every rent payment transaction across Cash, UPI, Bank &amp; Card.
          </p>
        </div>
        <PrimaryButton onClick={onOpenRecordPayment}>
          <IndianRupee className="w-4 h-4" />
          Record Payment
        </PrimaryButton>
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
              placeholder="Search txn, student, UTR..."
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
          } grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1.4fr_150px_140px_145px_145px] gap-2.5`}
        >
          <div className="relative hidden md:block">
            <Search className="w-4 h-4 text-[#7186A5] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Transaction ID, student, bill # or UTR..."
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
            value={methodFilter}
            onChange={(e) => {
              setMethodFilter(e.target.value as "All" | PaymentMethod);
              setPage(1);
            }}
            aria-label="Filter by payment method"
            className="h-10 px-3 rounded-xl border border-[#E1EAF4] bg-white text-xs sm:text-sm font-medium text-[#102A56] outline-none focus:border-[#0F8B83]"
          >
            <option value="All">All Methods</option>
            {PAYMENT_METHODS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as "All" | TransactionStatus);
              setPage(1);
            }}
            aria-label="Filter by payment status"
            className="h-10 px-3 rounded-xl border border-[#E1EAF4] bg-white text-xs sm:text-sm font-medium text-[#102A56] outline-none focus:border-[#0F8B83]"
          >
            <option value="All">All Statuses</option>
            <option value="Success">Success</option>
            <option value="Pending">Pending</option>
            <option value="Failed">Failed</option>
          </select>

          <input
            type="date"
            value={fromDate}
            onChange={(e) => {
              setFromDate(e.target.value);
              setPage(1);
            }}
            aria-label="From date"
            className="h-10 px-3 rounded-xl border border-[#E1EAF4] bg-white text-xs font-medium text-[#102A56] outline-none focus:border-[#0F8B83]"
          />

          <input
            type="date"
            value={toDate}
            onChange={(e) => {
              setToDate(e.target.value);
              setPage(1);
            }}
            aria-label="To date"
            className="h-10 px-3 rounded-xl border border-[#E1EAF4] bg-white text-xs font-medium text-[#102A56] outline-none focus:border-[#0F8B83]"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#EDF2F7] text-xs">
          <span className="text-[#7186A5]">
            Successful volume:{" "}
            <strong className="text-[#15803D] tabular-nums">
              {formatINR(successVolume)}
            </strong>{" "}
            ({filtered.length} transactions)
          </span>
          {(search || methodFilter !== "All" || statusFilter !== "All" || fromDate || toDate) && (
            <button
              type="button"
              onClick={clearFilters}
              className="text-xs font-semibold text-[#0F8B83] hover:underline cursor-pointer"
            >
              Reset filters
            </button>
          )}
        </div>
      </FlatCard>

      {paginated.length === 0 ? (
        <EmptyState
          title="No payment transactions found"
          description="Try adjusting your filters or record a new rent payment."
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
              <table className="w-full min-w-[980px] text-xs">
                <thead className="bg-[#F5F8FC]/85 border-b border-[#E1EAF4]">
                  <tr className="text-left text-[10px] uppercase tracking-wider text-[#7186A5]">
                    <th className="px-4 py-3 font-bold">Transaction ID</th>
                    <th className="px-3 py-3 font-bold">Student Name</th>
                    <th className="px-3 py-3 font-bold">Room</th>
                    <th className="px-3 py-3 font-bold">Bill Number</th>
                    <th className="px-3 py-3 font-bold text-right">Amount</th>
                    <th className="px-3 py-3 font-bold">Method</th>
                    <th className="px-3 py-3 font-bold">Date</th>
                    <th className="px-3 py-3 font-bold">Status</th>
                    <th className="px-4 py-3 font-bold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDF2F7] tabular-nums">
                  {paginated.map((tx) => (
                    <tr
                      key={tx.id}
                      className="hover:bg-[#F5F8FC]/35 transition-colors"
                    >
                      <td className="px-4 py-3 font-mono font-bold text-[#102A56]">
                        {tx.transactionId}
                      </td>
                      <td className="px-3 py-3 font-semibold text-[#102A56]">
                        {tx.studentName}
                      </td>
                      <td className="px-3 py-3 text-[#7186A5]">
                        {tx.roomNumber}
                      </td>
                      <td className="px-3 py-3 font-mono text-[11px] text-[#7186A5]">
                        {tx.billNumber}
                      </td>
                      <td className="px-3 py-3 text-right font-bold text-[#15803D]">
                        {formatINR(tx.amount)}
                      </td>
                      <td className="px-3 py-3">
                        <MethodPill method={tx.method} />
                      </td>
                      <td className="px-3 py-3 text-[#7186A5] whitespace-nowrap">
                        {formatDisplayDate(tx.paymentDate)}
                      </td>
                      <td className="px-3 py-3">
                        <StatusPill status={tx.status} />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => onViewPayment(tx)}
                            className="p-1.5 rounded-lg border border-[#E1EAF4] text-[#7186A5] hover:text-[#102A56] hover:bg-[#F5F8FC] cursor-pointer"
                            title="View payment details"
                            aria-label="View payment details"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onViewReceipt(tx)}
                            className="p-1.5 rounded-lg border border-[#E1EAF4] text-[#0F8B83] hover:bg-[#F5F8FC] cursor-pointer"
                            title="View receipt"
                            aria-label="View receipt"
                          >
                            <ReceiptText className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </FlatCard>

          {/* Mobile App-Style Transaction Feed (Desktop table untouched) */}
          <div className="md:hidden bg-white border border-[#E1EAF4] rounded-3xl shadow-[0_2px_10px_rgba(16,42,86,0.04)] overflow-hidden divide-y divide-[#EDF2F7]">
            {paginated.map((tx) => (
              <div key={tx.id} className="p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 text-xs font-black ${
                        tx.status === "Success"
                          ? "bg-[#ECFDF5] text-[#15803D]"
                          : tx.status === "Failed"
                          ? "bg-[#FFF1F2] text-[#E11D48]"
                          : "bg-[#FFFBEB] text-[#B45309]"
                      }`}
                    >
                      <IndianRupee className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#102A56] truncate">
                        {tx.studentName}
                      </p>
                      <p className="text-[11px] text-[#7186A5] truncate">
                        Room {tx.roomNumber} · {formatDisplayDate(tx.paymentDate)}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p
                      className={`text-sm font-black tabular-nums ${
                        tx.status === "Success"
                          ? "text-[#15803D]"
                          : tx.status === "Failed"
                          ? "text-[#BE123C]"
                          : "text-[#102A56]"
                      }`}
                    >
                      {tx.status === "Success" ? "+" : ""}
                      {formatINR(tx.amount)}
                    </p>
                    <div className="mt-1">
                      <StatusPill status={tx.status} />
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pl-[52px]">
                  <MethodPill method={tx.method} />
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onViewPayment(tx)}
                      className="h-8 px-3 rounded-lg border border-[#E1EAF4] bg-[#F5F8FC] text-[11px] font-bold text-[#102A56]"
                    >
                      Details
                    </button>
                    <button
                      type="button"
                      onClick={() => onViewReceipt(tx)}
                      className="h-8 px-3 rounded-lg bg-[#0F8B83] text-[11px] font-bold text-white"
                    >
                      Receipt
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <Pagination
            page={page}
            totalItems={filtered.length}
            pageSize={PAGE_SIZE}
            onChange={setPage}
            label="payments"
          />
        </>
      )}
    </div>
  );
}
