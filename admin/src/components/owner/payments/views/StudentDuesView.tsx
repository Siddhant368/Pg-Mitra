"use client";

import React, { useMemo, useState } from "react";
import { Eye, IndianRupee, Search, X } from "lucide-react";
import {
  BillStatus,
  ComputedBill,
  StudentRecord,
  formatDisplayDate,
  formatINR,
  getInitials,
} from "../paymentData";
import {
  EmptyState,
  FlatCard,
  Pagination,
  SecondaryButton,
  StatusPill,
} from "../ui";

const PAGE_SIZE = 8;

interface StudentDuesViewProps {
  students: StudentRecord[];
  bills: ComputedBill[];
  billingMonth: string;
  onViewStudentDetails: (student: StudentRecord) => void;
  onRecordPayment: (student: StudentRecord, bill?: ComputedBill) => void;
}

interface StudentDueSummary {
  student: StudentRecord;
  currentBill: ComputedBill | null;
  totalBill: number;
  paidAmount: number;
  remainingAmount: number;
  dueDate: string;
  status: BillStatus;
}

export default function StudentDuesView({
  students,
  bills,
  billingMonth,
  onViewStudentDetails,
  onRecordPayment,
}: StudentDuesViewProps) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"All" | BillStatus>("All");
  const [page, setPage] = useState(1);

  const rows = useMemo<StudentDueSummary[]>(() => {
    return students.map((student) => {
      const studentBills = bills.filter((b) => b.studentId === student.id);
      const currentBill =
        studentBills.find((b) => b.billingMonth === billingMonth) ||
        studentBills[0] ||
        null;
      const totalBill = studentBills.reduce((s, b) => s + b.totalBill, 0);
      const paidAmount = studentBills.reduce((s, b) => s + b.paidAmount, 0);
      const remainingAmount = studentBills.reduce(
        (s, b) => s + b.remainingAmount,
        0
      );

      let status: BillStatus = "Unpaid";
      if (studentBills.length === 0) {
        status = "Unpaid";
      } else if (remainingAmount === 0) {
        status = "Paid";
      } else if (studentBills.some((b) => b.status === "Overdue")) {
        status = "Overdue";
      } else if (paidAmount > 0) {
        status = "Partially Paid";
      }

      const unpaidSorted = studentBills
        .filter((b) => b.remainingAmount > 0)
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
      const dueDate =
        unpaidSorted[0]?.dueDate || currentBill?.dueDate || "";

      return {
        student,
        currentBill,
        totalBill,
        paidAmount,
        remainingAmount,
        dueDate,
        status,
      };
    });
  }, [students, bills, billingMonth]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (statusFilter !== "All" && r.status !== statusFilter) return false;
      if (
        q &&
        ![r.student.name, r.student.roomNumber, r.student.studentCode].some(
          (v) => v.toLowerCase().includes(q)
        )
      ) {
        return false;
      }
      return true;
    });
  }, [rows, search, statusFilter]);

  const paginated = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, page]);

  const totalPendingBalance = useMemo(
    () => rows.reduce((s, r) => s + r.remainingAmount, 0),
    [rows]
  );

  const tabs: ("All" | BillStatus)[] = [
    "All",
    "Paid",
    "Unpaid",
    "Partially Paid",
    "Overdue",
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#102A56] tracking-tight">
            Student Dues
          </h1>
          <p className="text-xs sm:text-sm text-[#7186A5] mt-0.5">
            Consolidated rent balance, due dates, and payment history per resident.
          </p>
        </div>
        <div className="bg-[#F5F8FC] border border-[#E1EAF4] rounded-xl px-4 py-2 text-right">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#7186A5]">
            Total Pending Balance
          </p>
          <p className="text-lg font-bold text-[#0F8B83] tabular-nums leading-tight">
            {formatINR(totalPendingBalance)}
          </p>
        </div>
      </div>

      {/* Tabs + Search */}
      <FlatCard className="p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 flex-wrap">
          {tabs.map((tab) => {
            const count =
              tab === "All"
                ? rows.length
                : rows.filter((r) => r.status === tab).length;
            const active = statusFilter === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => {
                  setStatusFilter(tab);
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                  active
                    ? "bg-[#0F8B83] text-[#F5F8FC] border-[#0F8B83]"
                    : "bg-[#F5F8FC]/50 text-[#7186A5] border-[#E1EAF4] hover:text-[#102A56]"
                }`}
              >
                {tab} ({count})
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="w-4 h-4 text-[#7186A5] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search student or room..."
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
      </FlatCard>

      {paginated.length === 0 ? (
        <EmptyState
          title="No residents match this filter"
          description="Try selecting a different payment status or clearing your search."
          action={
            <SecondaryButton
              onClick={() => {
                setSearch("");
                setStatusFilter("All");
                setPage(1);
              }}
            >
              Reset filters
            </SecondaryButton>
          }
        />
      ) : (
        <>
          {/* Desktop Table */}
          <FlatCard className="hidden md:block overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[960px] text-xs">
                <thead className="bg-[#F5F8FC]/85 border-b border-[#E1EAF4]">
                  <tr className="text-left text-[10px] uppercase tracking-wider text-[#7186A5]">
                    <th className="px-4 py-3 font-bold">Student Name</th>
                    <th className="px-3 py-3 font-bold">Room</th>
                    <th className="px-3 py-3 font-bold text-right">
                      Monthly Rent
                    </th>
                    <th className="px-3 py-3 font-bold text-right">
                      Total Bill
                    </th>
                    <th className="px-3 py-3 font-bold text-right">
                      Paid Amount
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
                  {paginated.map((row) => (
                    <tr
                      key={row.student.id}
                      className="hover:bg-[#F5F8FC]/35 transition-colors"
                    >
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => onViewStudentDetails(row.student)}
                          className="flex items-center gap-2.5 text-left cursor-pointer group"
                        >
                          <div className="w-8 h-8 rounded-lg bg-[#F5F8FC] border border-[#E1EAF4] text-[#0F8B83] text-[10px] font-bold flex items-center justify-center shrink-0">
                            {getInitials(row.student.name)}
                          </div>
                          <div>
                            <p className="font-bold text-[#102A56] group-hover:text-[#0F8B83] transition-colors">
                              {row.student.name}
                            </p>
                            <p className="text-[10px] font-mono text-[#7186A5]">
                              {row.student.studentCode}
                            </p>
                          </div>
                        </button>
                      </td>
                      <td className="px-3 py-3 font-semibold text-[#102A56]">
                        {row.student.roomNumber} ({row.student.bedNumber})
                      </td>
                      <td className="px-3 py-3 text-right text-[#7186A5]">
                        {formatINR(row.student.monthlyRent)}
                      </td>
                      <td className="px-3 py-3 text-right font-semibold text-[#102A56]">
                        {formatINR(row.totalBill)}
                      </td>
                      <td className="px-3 py-3 text-right font-semibold text-[#15803D]">
                        {formatINR(row.paidAmount)}
                      </td>
                      <td
                        className={`px-3 py-3 text-right font-bold ${
                          row.remainingAmount > 0
                            ? "text-[#0F8B83]"
                            : "text-[#15803D]"
                        }`}
                      >
                        {formatINR(row.remainingAmount)}
                      </td>
                      <td className="px-3 py-3 text-[#7186A5] whitespace-nowrap">
                        {formatDisplayDate(row.dueDate)}
                      </td>
                      <td className="px-3 py-3">
                        <StatusPill status={row.status} />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          {row.remainingAmount > 0 && (
                            <button
                              type="button"
                              onClick={() =>
                                onRecordPayment(
                                  row.student,
                                  row.currentBill || undefined
                                )
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0F8B83] hover:bg-[#08756E] text-[#F5F8FC] text-[11px] font-semibold cursor-pointer"
                            >
                              <IndianRupee className="w-3 h-3" />
                              Pay
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onViewStudentDetails(row.student)}
                            className="p-1.5 rounded-lg border border-[#E1EAF4] text-[#7186A5] hover:text-[#102A56] hover:bg-[#F5F8FC] cursor-pointer"
                            title="View student payment history"
                            aria-label={`View ${row.student.name} payment details`}
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </FlatCard>

          {/* Mobile App-Style Resident Due Cards (Desktop table untouched) */}
          <div className="md:hidden space-y-3">
            {paginated.map((row) => {
              const paidPct =
                row.totalBill > 0
                  ? Math.min(100, Math.round((row.paidAmount / row.totalBill) * 100))
                  : 0;
              return (
                <div
                  key={row.student.id}
                  className="bg-white border border-[#E1EAF4] rounded-2xl p-4 shadow-[0_2px_10px_rgba(16,42,86,0.04)] space-y-3"
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-2xl bg-[#102A56] text-white text-xs font-black flex items-center justify-center shrink-0">
                        {getInitials(row.student.name)}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#102A56] truncate">
                          {row.student.name}
                        </p>
                        <p className="text-[11px] text-[#7186A5] truncate">
                          Room {row.student.roomNumber} · {formatINR(row.student.monthlyRent)}/mo
                        </p>
                      </div>
                    </div>
                    <StatusPill status={row.status} />
                  </div>

                  <div className="space-y-1.5 tabular-nums">
                    <div className="flex items-baseline justify-between">
                      <span className="text-xs text-[#7186A5]">
                        Paid {formatINR(row.paidAmount)} of{" "}
                        <strong className="text-[#102A56]">{formatINR(row.totalBill)}</strong>
                      </span>
                      <span
                        className={`text-sm font-black ${
                          row.remainingAmount > 0 ? "text-[#BE123C]" : "text-[#15803D]"
                        }`}
                      >
                        {row.remainingAmount > 0
                          ? `${formatINR(row.remainingAmount)} due`
                          : "Clear"}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[#F1F5F9] overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          row.status === "Paid"
                            ? "bg-[#15803D]"
                            : row.status === "Overdue"
                            ? "bg-[#E11D48]"
                            : "bg-[#0F8B83]"
                        }`}
                        style={{ width: `${paidPct}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-[#EDF2F7]">
                    <button
                      type="button"
                      onClick={() => onViewStudentDetails(row.student)}
                      className="flex-1 h-10 rounded-xl border border-[#E1EAF4] bg-[#F5F8FC] text-xs font-bold text-[#102A56]"
                    >
                      View History
                    </button>
                    {row.remainingAmount > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          onRecordPayment(row.student, row.currentBill || undefined)
                        }
                        className="flex-1 h-10 rounded-xl bg-[#0F8B83] text-xs font-bold text-white inline-flex items-center justify-center gap-1"
                      >
                        <IndianRupee className="w-3.5 h-3.5" />
                        Collect
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <Pagination
            page={page}
            totalItems={filtered.length}
            pageSize={PAGE_SIZE}
            onChange={setPage}
            label="residents"
          />
        </>
      )}
    </div>
  );
}
