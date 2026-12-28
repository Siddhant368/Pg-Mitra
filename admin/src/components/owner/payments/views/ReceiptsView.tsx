"use client";

import React, { useMemo, useState } from "react";
import { Download, Eye, Printer, Search, X } from "lucide-react";
import {
  PAYMENT_METHODS,
  PaymentMethod,
  PaymentTransaction,
  formatDisplayDate,
  formatINR,
} from "../paymentData";
import {
  EmptyState,
  FlatCard,
  MethodPill,
  Pagination,
  SecondaryButton,
} from "../ui";

const PAGE_SIZE = 8;

interface ReceiptsViewProps {
  payments: PaymentTransaction[];
  onViewReceipt: (payment: PaymentTransaction) => void;
  onDownloadPdf: (payment: PaymentTransaction) => void;
  onPrintReceipt: (payment: PaymentTransaction) => void;
}

export default function ReceiptsView({
  payments,
  onViewReceipt,
  onDownloadPdf,
  onPrintReceipt,
}: ReceiptsViewProps) {
  const [search, setSearch] = useState("");
  const [methodFilter, setMethodFilter] = useState<"All" | PaymentMethod>(
    "All"
  );
  const [page, setPage] = useState(1);

  const receipts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return payments
      .filter((p) => p.status === "Success")
      .filter((p) => {
        if (methodFilter !== "All" && p.method !== methodFilter) return false;
        if (
          q &&
          ![
            p.receiptNumber,
            p.studentName,
            p.roomNumber,
            p.billNumber,
          ].some((v) => v.toLowerCase().includes(q))
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => b.paymentDate.localeCompare(a.paymentDate));
  }, [payments, search, methodFilter]);

  const paginated = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return receipts.slice(start, start + PAGE_SIZE);
  }, [receipts, page]);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-[#102A56] tracking-tight">
          Receipts
        </h1>
        <p className="text-xs sm:text-sm text-[#7186A5] mt-0.5">
          Preview, print, or download payment receipts for completed transactions.
        </p>
      </div>

      {/* Filters */}
      <FlatCard className="p-3.5 sm:p-4 flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#7186A5] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search receipt #, student name or room..."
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
          aria-label="Filter receipts by payment method"
          className="h-10 px-3 rounded-xl border border-[#E1EAF4] bg-white text-xs sm:text-sm font-medium text-[#102A56] outline-none focus:border-[#0F8B83] sm:w-48"
        >
          <option value="All">All Methods</option>
          {PAYMENT_METHODS.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
      </FlatCard>

      {paginated.length === 0 ? (
        <EmptyState
          title="No receipts found"
          description="Receipts are automatically issued when a rent payment is recorded successfully."
          action={
            <SecondaryButton
              onClick={() => {
                setSearch("");
                setMethodFilter("All");
                setPage(1);
              }}
            >
              Clear filters
            </SecondaryButton>
          }
        />
      ) : (
        <>
          <FlatCard className="hidden md:block overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-xs">
                <thead className="bg-[#F5F8FC]/85 border-b border-[#E1EAF4]">
                  <tr className="text-left text-[10px] uppercase tracking-wider text-[#7186A5]">
                    <th className="px-4 py-3 font-bold">Receipt Number</th>
                    <th className="px-3 py-3 font-bold">Student Name</th>
                    <th className="px-3 py-3 font-bold">Room</th>
                    <th className="px-3 py-3 font-bold text-right">
                      Amount Received
                    </th>
                    <th className="px-3 py-3 font-bold">Payment Method</th>
                    <th className="px-3 py-3 font-bold">Payment Date</th>
                    <th className="px-4 py-3 font-bold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDF2F7] tabular-nums">
                  {paginated.map((tx) => (
                    <tr
                      key={tx.id}
                      className="hover:bg-[#F5F8FC]/35 transition-colors"
                    >
                      <td className="px-4 py-3 font-mono font-bold text-[#0F8B83]">
                        {tx.receiptNumber}
                      </td>
                      <td className="px-3 py-3 font-semibold text-[#102A56]">
                        {tx.studentName}
                      </td>
                      <td className="px-3 py-3 text-[#7186A5]">
                        {tx.roomNumber}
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
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => onViewReceipt(tx)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#F5F8FC] hover:bg-[#0F8B83] text-[#0F8B83] hover:text-[#F5F8FC] border border-[#E1EAF4] text-[11px] font-semibold transition-colors cursor-pointer"
                          >
                            <Eye className="w-3 h-3" />
                            View
                          </button>
                          <button
                            type="button"
                            onClick={() => onDownloadPdf(tx)}
                            className="p-1.5 rounded-lg border border-[#E1EAF4] text-[#7186A5] hover:text-[#102A56] hover:bg-[#F5F8FC] cursor-pointer"
                            title="Download PDF"
                            aria-label="Download PDF receipt"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onPrintReceipt(tx)}
                            className="p-1.5 rounded-lg border border-[#E1EAF4] text-[#7186A5] hover:text-[#102A56] hover:bg-[#F5F8FC] cursor-pointer"
                            title="Print receipt"
                            aria-label="Print receipt"
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </FlatCard>

          {/* Mobile App-Style Receipts List (Desktop table untouched) */}
          <div className="md:hidden bg-white border border-[#E1EAF4] rounded-3xl shadow-[0_2px_10px_rgba(16,42,86,0.04)] overflow-hidden divide-y divide-[#EDF2F7]">
            {paginated.map((tx) => (
              <div key={tx.id} className="p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2.5">
                  <div className="min-w-0">
                    <span className="inline-block px-2 py-0.5 rounded-md bg-[#E8F7F5] text-[#0F8B83] font-mono text-[10px] font-bold">
                      {tx.receiptNumber}
                    </span>
                    <p className="text-sm font-bold text-[#102A56] mt-1 truncate">
                      {tx.studentName}
                    </p>
                    <p className="text-[11px] text-[#7186A5]">
                      Room {tx.roomNumber} · {formatDisplayDate(tx.paymentDate)}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-base font-black text-[#15803D] tabular-nums">
                      {formatINR(tx.amount)}
                    </p>
                    <div className="mt-1">
                      <MethodPill method={tx.method} />
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onViewReceipt(tx)}
                    className="flex-1 h-9 rounded-xl bg-[#0F8B83] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Preview
                  </button>
                  <button
                    type="button"
                    onClick={() => onDownloadPdf(tx)}
                    className="flex-1 h-9 rounded-xl border border-[#E1EAF4] bg-[#F5F8FC] text-[#102A56] text-xs font-bold inline-flex items-center justify-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5 text-[#0F8B83]" />
                    PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => onPrintReceipt(tx)}
                    className="h-9 w-9 rounded-xl border border-[#E1EAF4] bg-white text-[#102A56] inline-flex items-center justify-center shrink-0"
                    aria-label="Print receipt"
                  >
                    <Printer className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <Pagination
            page={page}
            totalItems={receipts.length}
            pageSize={PAGE_SIZE}
            onChange={setPage}
            label="receipts"
          />
        </>
      )}
    </div>
  );
}
