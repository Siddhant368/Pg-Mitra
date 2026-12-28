"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  CalendarClock,
  ChevronDown,
  FileCheck2,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from "lucide-react";
import { StudentNavTab, QuickFilter } from "@/types/student";

interface FilterCounts {
  all: number;
  active: number;
  pendingVerification: number;
  paymentPending: number;
  checkedOut: number;
  blacklisted: number;
}

interface StudentTabsAndFiltersProps {
  activeTab: StudentNavTab;
  onSelectTab: (tab: StudentNavTab) => void;
  counts: FilterCounts;

  searchQuery: string;
  onSearchChange: (q: string) => void;

  quickFilter: QuickFilter | null;
  onQuickFilterChange: (f: QuickFilter | null) => void;

  selectedPg: string;
  onPgChange: (pg: string) => void;
  pgList: string[];

  selectedRoom: string;
  onRoomChange: (room: string) => void;
  roomList: string[];

  selectedRentStatus: string;
  onRentStatusChange: (status: string) => void;

  selectedVerificationStatus: string;
  onVerificationStatusChange: (status: string) => void;

  selectedAccountStatus: string;
  onAccountStatusChange: (status: string) => void;

  onResetFilters: () => void;
  hasActiveFilters: boolean;
}

export default function StudentTabsAndFilters({
  activeTab,
  onSelectTab,
  counts,
  searchQuery,
  onSearchChange,
  quickFilter,
  onQuickFilterChange,
  selectedPg,
  onPgChange,
  pgList,
  selectedRoom,
  onRoomChange,
  roomList,
  selectedRentStatus,
  onRentStatusChange,
  selectedVerificationStatus,
  onVerificationStatusChange,
  selectedAccountStatus,
  onAccountStatusChange,
  onResetFilters,
  hasActiveFilters,
}: StudentTabsAndFiltersProps) {
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const tabs: { id: StudentNavTab; label: string; count: number; dotColor?: string }[] = [
    { id: "ALL", label: "All", count: counts.all },
    { id: "ACTIVE", label: "Active", count: counts.active, dotColor: "bg-emerald-500" },
    {
      id: "PENDING_VERIFICATION",
      label: "KYC Pending",
      count: counts.pendingVerification,
      dotColor: "bg-amber-500",
    },
    {
      id: "PAYMENT_PENDING",
      label: "Rent Due",
      count: counts.paymentPending,
      dotColor: "bg-rose-500",
    },
    { id: "CHECKED_OUT", label: "Checked Out", count: counts.checkedOut },
    { id: "BLACKLISTED", label: "Blacklisted", count: counts.blacklisted, dotColor: "bg-slate-600" },
  ];

  const quickFilterChips: {
    id: QuickFilter;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: "RENT_OVERDUE", label: "Overdue Rent", icon: AlertTriangle },
    { id: "DOCS_PENDING", label: "KYC Required", icon: FileCheck2 },
    { id: "LEAVING_SOON", label: "Leaving Soon", icon: CalendarClock },
    { id: "THIS_MONTH", label: "New This Month", icon: Sparkles },
  ];

  const activeFiltersCount = [
    Boolean(searchQuery),
    Boolean(quickFilter),
    Boolean(selectedPg),
    Boolean(selectedRoom),
    Boolean(selectedRentStatus),
    Boolean(selectedVerificationStatus),
    Boolean(selectedAccountStatus),
    activeTab !== "ALL",
  ].filter(Boolean).length;

  return (
    <>
      {/* Unified Command Bar Card */}
      <div className="bg-white rounded-2xl border border-[#E1EAF4] shadow-[0_2px_12px_rgba(16,42,86,0.04)] overflow-hidden">
        {/* Row 1: Status Navigation Tabs */}
        <div className="px-2.5 sm:px-3.5 pt-2.5 pb-2 border-b border-[#EFF4FA] flex items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3 h-9 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer shrink-0 ${
                  isActive
                    ? "bg-[#063A32] text-white shadow-xs"
                    : "text-[#556B8A] hover:bg-[#E8F7F5] hover:text-[#063A32]"
                }`}
              >
                {tab.dotColor && !isActive && (
                  <span className={`w-1.5 h-1.5 rounded-full ${tab.dotColor}`} />
                )}
                <span>{tab.label}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold leading-none tabular-nums ${
                    isActive
                      ? "bg-[#34D399]/25 text-[#A7F3D0]"
                      : "bg-[#F2F6F5] text-[#556B8A]"
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Row 2: Search + Filter Dropdowns */}
        <div className="p-2.5 sm:p-3.5 space-y-2.5">
          <div className="flex items-center gap-2">
            <div className="relative flex-1 min-w-0">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#7186A5] pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search resident name, room, phone, or ID..."
                className="w-full pl-9 pr-8 h-10 bg-[#F5F8FC] border border-[#E1EAF4] rounded-xl text-xs sm:text-sm font-medium text-[#102A56] placeholder-[#7186A5] focus:outline-none focus:ring-2 focus:ring-[#0F8B83]/20 focus:border-[#0F8B83] focus:bg-white transition-all"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#7186A5] hover:text-[#102A56] cursor-pointer"
                  aria-label="Clear search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Mobile Filter Button */}
            <button
              type="button"
              onClick={() => setMobileFilterOpen(true)}
              className={`sm:hidden inline-flex items-center gap-1.5 px-3 h-10 rounded-xl border text-xs font-bold transition-all shrink-0 cursor-pointer ${
                activeFiltersCount > 0
                  ? "bg-[#063A32] text-white border-[#063A32]"
                  : "bg-[#F5F8FC] text-[#102A56] border-[#E1EAF4]"
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Filters</span>
              {activeFiltersCount > 0 && (
                <span className="w-4 h-4 rounded-full bg-[#34D399] text-[#04241E] flex items-center justify-center text-[10px] font-black">
                  {activeFiltersCount}
                </span>
              )}
            </button>

            {/* Desktop Inline Dropdowns */}
            <div className="hidden sm:flex items-center gap-2 shrink-0 flex-wrap">
              <div className="relative">
                <select
                  value={selectedPg}
                  onChange={(e) => onPgChange(e.target.value)}
                  className="appearance-none h-10 bg-[#F5F8FC] hover:bg-white border border-[#E1EAF4] text-[#102A56] rounded-xl pl-3 pr-7 text-xs font-semibold focus:outline-none focus:border-[#0F8B83] transition-colors cursor-pointer"
                  aria-label="Filter by PG"
                >
                  <option value="">All PGs</option>
                  {pgList.map((pg) => (
                    <option key={pg} value={pg}>
                      {pg}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-[#7186A5] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>

              <div className="relative">
                <select
                  value={selectedRoom}
                  onChange={(e) => onRoomChange(e.target.value)}
                  className="appearance-none h-10 bg-[#F5F8FC] hover:bg-white border border-[#E1EAF4] text-[#102A56] rounded-xl pl-3 pr-7 text-xs font-semibold focus:outline-none focus:border-[#0F8B83] transition-colors cursor-pointer"
                  aria-label="Filter by Room"
                >
                  <option value="">All Rooms</option>
                  {roomList.map((r) => (
                    <option key={r} value={r}>
                      Room {r}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-[#7186A5] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>

              <div className="relative">
                <select
                  value={selectedRentStatus}
                  onChange={(e) => onRentStatusChange(e.target.value)}
                  className="appearance-none h-10 bg-[#F5F8FC] hover:bg-white border border-[#E1EAF4] text-[#102A56] rounded-xl pl-3 pr-7 text-xs font-semibold focus:outline-none focus:border-[#0F8B83] transition-colors cursor-pointer"
                  aria-label="Filter by Rent Status"
                >
                  <option value="">Rent: All</option>
                  <option value="PAID">Paid</option>
                  <option value="PENDING">Pending</option>
                  <option value="OVERDUE">Overdue</option>
                  <option value="PARTIAL">Partial</option>
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-[#7186A5] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>

              <div className="relative">
                <select
                  value={selectedVerificationStatus}
                  onChange={(e) => onVerificationStatusChange(e.target.value)}
                  className="appearance-none h-10 bg-[#F5F8FC] hover:bg-white border border-[#E1EAF4] text-[#102A56] rounded-xl pl-3 pr-7 text-xs font-semibold focus:outline-none focus:border-[#0F8B83] transition-colors cursor-pointer"
                  aria-label="Filter by KYC Status"
                >
                  <option value="">KYC: All</option>
                  <option value="VERIFIED">Verified</option>
                  <option value="PENDING">Pending</option>
                  <option value="REJECTED">Rejected</option>
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-[#7186A5] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={onResetFilters}
                  className="inline-flex items-center gap-1.5 h-10 px-3 rounded-xl text-xs font-bold text-[#0F8B83] bg-[#E8F7F5] hover:bg-[#D7EFEA] transition-colors cursor-pointer"
                  title="Reset filters"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
              )}
            </div>
          </div>

          {/* Row 3: Clean Icon Smart Chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#8C9FB8] mr-1 hidden sm:inline shrink-0">
              Quick Filter:
            </span>
            {quickFilterChips.map((chip) => {
              const Icon = chip.icon;
              const isSelected = quickFilter === chip.id;
              return (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => onQuickFilterChange(isSelected ? null : chip.id)}
                  className={`inline-flex items-center gap-1.5 px-2.5 h-7 rounded-full text-[11px] font-semibold transition-all shrink-0 cursor-pointer ${
                    isSelected
                      ? "bg-[#0F8B83] text-white shadow-xs"
                      : "bg-[#F5F8FC] text-[#556B8A] hover:bg-[#E8F7F5] hover:text-[#063A32] border border-[#E1EAF4]"
                  }`}
                >
                  <Icon className="w-3 h-3" />
                  <span>{chip.label}</span>
                  {isSelected && <X className="w-3 h-3" />}
                </button>
              );
            })}

            {hasActiveFilters && (
              <button
                type="button"
                onClick={onResetFilters}
                className="sm:hidden text-[11px] font-bold text-[#0F8B83] hover:underline shrink-0 ml-1 cursor-pointer"
              >
                Clear all
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Filter Bottom Sheet */}
      {mobileFilterOpen && (
        <div className="fixed inset-0 z-50 overflow-hidden sm:hidden animate-in fade-in duration-200">
          <div
            className="fixed inset-0 bg-[#04241E]/60 backdrop-blur-xs"
            onClick={() => setMobileFilterOpen(false)}
          />

          <div className="fixed inset-x-0 bottom-0 bg-white rounded-t-3xl shadow-2xl border-t border-[#E1EAF4] p-5 pb-8 space-y-4 max-h-[85dvh] overflow-y-auto z-10 animate-in slide-in-from-bottom duration-300">
            <div className="w-10 h-1 bg-slate-200 rounded-full mx-auto -mt-1" />

            <div className="flex items-center justify-between border-b border-[#EFF4FA] pb-3">
              <div>
                <h3 className="text-base font-black text-[#102A56]">Filter Residents</h3>
                <p className="text-xs text-[#7186A5]">Refine by property, room, rent & KYC</p>
              </div>
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                className="p-1.5 rounded-xl text-[#7186A5] hover:text-[#102A56] hover:bg-[#F5F8FC] cursor-pointer"
                aria-label="Close filters"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3.5 text-xs">
              <div>
                <label className="font-bold text-[#102A56] block mb-1">PG / Hostel</label>
                <select
                  value={selectedPg}
                  onChange={(e) => onPgChange(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-[#E1EAF4] bg-[#F5F8FC] text-xs font-semibold text-[#102A56]"
                >
                  <option value="">All PGs / Hostels</option>
                  {pgList.map((pg) => (
                    <option key={pg} value={pg}>
                      {pg}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-bold text-[#102A56] block mb-1">Room Number</label>
                <select
                  value={selectedRoom}
                  onChange={(e) => onRoomChange(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-[#E1EAF4] bg-[#F5F8FC] text-xs font-semibold text-[#102A56]"
                >
                  <option value="">All Rooms</option>
                  {roomList.map((r) => (
                    <option key={r} value={r}>
                      Room {r}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-bold text-[#102A56] block mb-1">Rent Payment Status</label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: "", label: "All Statuses" },
                    { id: "PAID", label: "Paid" },
                    { id: "PENDING", label: "Pending" },
                    { id: "OVERDUE", label: "Overdue" },
                  ].map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onRentStatusChange(item.id)}
                      className={`p-2.5 rounded-xl border text-xs font-bold transition-all text-left cursor-pointer ${
                        selectedRentStatus === item.id
                          ? "bg-[#063A32] text-white border-[#063A32]"
                          : "bg-[#F5F8FC] text-[#556B8A] border-[#E1EAF4]"
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="font-bold text-[#102A56] block mb-1">KYC Verification</label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: "", label: "All" },
                    { id: "VERIFIED", label: "Verified" },
                    { id: "PENDING", label: "Pending" },
                  ].map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onVerificationStatusChange(item.id)}
                      className={`p-2.5 rounded-xl border text-xs font-bold transition-all text-center cursor-pointer ${
                        selectedVerificationStatus === item.id
                          ? "bg-[#063A32] text-white border-[#063A32]"
                          : "bg-[#F5F8FC] text-[#556B8A] border-[#E1EAF4]"
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="font-bold text-[#102A56] block mb-1">Account State</label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: "", label: "All" },
                    { id: "ACTIVE", label: "Active" },
                    { id: "NOTICE", label: "Notice" },
                  ].map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onAccountStatusChange(item.id)}
                      className={`p-2.5 rounded-xl border text-xs font-bold transition-all text-center cursor-pointer ${
                        selectedAccountStatus === item.id
                          ? "bg-[#063A32] text-white border-[#063A32]"
                          : "bg-[#F5F8FC] text-[#556B8A] border-[#E1EAF4]"
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-[#EFF4FA] flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onResetFilters();
                  setMobileFilterOpen(false);
                }}
                className="flex-1 py-2.5 rounded-xl border border-[#E1EAF4] text-xs font-bold text-[#556B8A] text-center cursor-pointer"
              >
                Reset All
              </button>
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-[#063A32] to-[#0F8B83] text-white text-xs font-bold shadow-md text-center cursor-pointer"
              >
                Apply Filters
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
