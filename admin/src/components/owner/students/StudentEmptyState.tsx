"use client";

import React from "react";
import Image from "next/image";
import { FilterX, RotateCcw, UserPlus } from "lucide-react";

interface StudentEmptyStateProps {
  searchQuery: string;
  hasActiveFilters: boolean;
  onResetFilters: () => void;
  onOpenAddModal: () => void;
}

export default function StudentEmptyState({
  searchQuery,
  hasActiveFilters,
  onResetFilters,
  onOpenAddModal,
}: StudentEmptyStateProps) {
  const isSearchEmpty = Boolean(searchQuery || hasActiveFilters);

  if (isSearchEmpty) {
    return (
      <div className="bg-white rounded-3xl border border-[#E1EAF4] p-8 sm:p-12 text-center shadow-[0_2px_12px_rgba(16,42,86,0.04)] flex flex-col items-center justify-center max-w-lg mx-auto my-4 space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-[#E8F7F5] ring-1 ring-[#0F8B83]/25 text-[#0F8B83] flex items-center justify-center">
          <FilterX className="w-7 h-7" />
        </div>
        <div className="space-y-1.5">
          <h3 className="text-lg font-extrabold text-[#102A56] tracking-tight">
            No matching residents found
          </h3>
          <p className="text-xs sm:text-sm text-[#7186A5] leading-relaxed max-w-sm mx-auto">
            No residents match your current search or filters. Clear active filters to see all records.
          </p>
        </div>
        <button
          type="button"
          onClick={onResetFilters}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#063A32] to-[#0F8B83] hover:from-[#04241E] hover:to-[#08756E] text-white text-xs sm:text-sm font-bold shadow-sm transition-all active:scale-95 cursor-pointer min-h-[42px]"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Reset All Filters</span>
        </button>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-3xl border border-[#E1EAF4] shadow-[0_4px_20px_rgba(16,42,86,0.05)] overflow-hidden grid grid-cols-1 lg:grid-cols-12">
      <div className="lg:col-span-5 relative min-h-[210px] sm:min-h-[250px]">
        <Image
          src="/images/room-single.jpg"
          alt="Sunlit PG student room"
          fill
          sizes="(max-width: 1024px) 100vw, 42vw"
          className="object-cover"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t lg:bg-gradient-to-r from-[#04241E]/75 via-[#04241E]/25 to-transparent"
        />
      </div>

      <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-center">
        <h3 className="text-xl sm:text-2xl font-extrabold text-[#102A56] tracking-tight">
          No residents registered yet
        </h3>
        <p className="text-xs sm:text-sm text-[#7186A5] mt-2 max-w-lg leading-relaxed">
          Admit your first resident to start tracking room assignments, KYC documents, monthly
          rent status, and payment history from one dashboard.
        </p>
        <div className="mt-6">
          <button
            type="button"
            onClick={onOpenAddModal}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-[#063A32] to-[#0F8B83] hover:from-[#04241E] hover:to-[#08756E] text-white text-xs sm:text-sm font-bold shadow-md shadow-[#0F8B83]/20 transition-all active:scale-95 cursor-pointer min-h-[44px]"
          >
            <UserPlus className="w-4 h-4" />
            <span>Admit First Resident</span>
          </button>
        </div>
      </div>
    </div>
  );
}
