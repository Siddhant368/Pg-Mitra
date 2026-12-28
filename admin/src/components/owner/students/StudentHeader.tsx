"use client";

import React, { useState, useRef, useEffect } from "react";
import Image from "next/image";
import {
  ChevronDown,
  Download,
  FileSpreadsheet,
  LayoutGrid,
  MoreHorizontal,
  RefreshCw,
  Table as TableIcon,
  Upload,
  UserPlus,
  Users,
} from "lucide-react";

interface StudentHeaderProps {
  totalCount: number;
  filteredCount: number;
  onOpenAddModal: () => void;
  onOpenImportModal: () => void;
  onExportAll: () => void;
  onExportFiltered: () => void;
  onRefresh: () => void;
  isRefreshing?: boolean;
  viewMode?: "table" | "grid";
  onViewModeChange?: (mode: "table" | "grid") => void;
}

export default function StudentHeader({
  totalCount,
  filteredCount,
  onOpenAddModal,
  onOpenImportModal,
  onExportAll,
  onExportFiltered,
  onRefresh,
  isRefreshing = false,
  viewMode = "table",
  onViewModeChange,
}: StudentHeaderProps) {
  const [exportDropdownOpen, setExportDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const mobileMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setExportDropdownOpen(false);
      }
      if (mobileMenuRef.current && !mobileMenuRef.current.contains(e.target as Node)) {
        setMobileMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <section className="relative rounded-[24px] overflow-hidden shadow-[0_12px_34px_rgba(4,36,30,0.18)] border border-[#0F8B83]/20 min-h-[140px] sm:min-h-[178px]">
      {/* Sunlit Emerald-Teal Study Room Banner */}
      <Image
        src="/images/login_image.png"
        alt="PG Mitra resident workspace"
        fill
        sizes="(max-width: 1280px) 100vw, 1216px"
        priority
        className="object-cover object-[72%_52%]"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-r from-[#04241E]/95 via-[#063A32]/82 to-[#04241E]/38"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-[#04241E]/75 via-transparent to-transparent"
      />

      {/* 1. Mobile Header (sm:hidden) */}
      <div className="sm:hidden relative z-10 p-4 flex flex-col justify-between gap-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#04241E]/65 backdrop-blur-xs shadow-[inset_0_0_0_1px_rgba(52,211,153,0.35)] text-[10px] font-bold text-[#A7F3D0] tabular-nums">
              <Users className="w-3 h-3 text-[#34D399]" />
              {totalCount} Residents
            </span>
            {filteredCount !== totalCount && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-white/12 text-white">
                {filteredCount} shown
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {onViewModeChange && (
              <div className="inline-flex items-center p-0.5 rounded-xl bg-[#04241E]/65 backdrop-blur-xs shadow-[inset_0_0_0_1px_rgba(255,255,255,0.14)]">
                <button
                  type="button"
                  onClick={() => onViewModeChange("table")}
                  className={`p-1.5 rounded-lg transition-all cursor-pointer ${
                    viewMode === "table"
                      ? "bg-[#34D399] text-[#04241E]"
                      : "text-[#CBE7DF]"
                  }`}
                  title="Table View"
                  aria-label="Table View"
                >
                  <TableIcon className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onViewModeChange("grid")}
                  className={`p-1.5 rounded-lg transition-all cursor-pointer ${
                    viewMode === "grid"
                      ? "bg-[#34D399] text-[#04241E]"
                      : "text-[#CBE7DF]"
                  }`}
                  title="Grid View"
                  aria-label="Grid View"
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <div className="relative" ref={mobileMenuRef}>
              <button
                type="button"
                onClick={() => setMobileMenuOpen((v) => !v)}
                className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.16)] text-white flex items-center justify-center cursor-pointer"
                title="Tools & Export"
                aria-label="Tools and Export"
              >
                <MoreHorizontal className="w-4 h-4" />
              </button>

              {mobileMenuOpen && (
                <div className="absolute right-0 top-10 w-52 rounded-2xl bg-white border border-[#E1EAF4] shadow-2xl py-1.5 z-40 text-[#102A56] animate-in fade-in zoom-in-95 duration-150">
                  <button
                    type="button"
                    onClick={() => {
                      onRefresh();
                      setMobileMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 text-xs font-semibold hover:bg-[#F5F8FC] cursor-pointer"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 text-[#0F8B83] ${isRefreshing ? "animate-spin" : ""}`}
                    />
                    <span>Sync / Refresh Data</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onOpenImportModal();
                      setMobileMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 text-xs font-semibold hover:bg-[#F5F8FC] cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5 text-sky-600" />
                    <span>Import CSV</span>
                  </button>
                  <div className="h-px bg-[#EFF4FA] my-1" />
                  <button
                    type="button"
                    onClick={() => {
                      onExportFiltered();
                      setMobileMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 text-xs font-semibold hover:bg-[#F5F8FC] cursor-pointer"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5 text-[#0F8B83]" />
                    <span>Export View ({filteredCount})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onExportAll();
                      setMobileMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 text-xs font-semibold hover:bg-[#F5F8FC] cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Export All ({totalCount})</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-end justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-xl font-black tracking-tight text-white truncate">
              Resident Management
            </h1>
            <p className="text-[11px] text-[#CBE7DF] truncate mt-0.5">
              Profiles, room allocation, KYC & rent status
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenAddModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#34D399] hover:bg-[#6EE7B7] text-[#04241E] text-xs font-extrabold shadow-lg shadow-black/25 shrink-0 cursor-pointer active:scale-95"
          >
            <UserPlus className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>Admit</span>
          </button>
        </div>
      </div>

      {/* 2. Desktop Hero Header (hidden sm:flex) */}
      <div className="hidden sm:flex relative z-10 h-full p-6 lg:p-7 flex-col justify-between gap-5">
        {/* Top Row: Live Status Pills & View Mode Switch */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#04241E]/65 backdrop-blur-xs shadow-[inset_0_0_0_1px_rgba(52,211,153,0.35)] text-[11px] font-bold text-[#A7F3D0] tabular-nums">
              <span className="w-1.5 h-1.5 rounded-full bg-[#34D399]" />
              {totalCount} {totalCount === 1 ? "Resident" : "Residents"}
            </span>
            {filteredCount !== totalCount && (
              <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-white/12 backdrop-blur-xs shadow-[inset_0_0_0_1px_rgba(255,255,255,0.16)] text-[11px] font-semibold text-white tabular-nums">
                Showing {filteredCount} filtered
              </span>
            )}
          </div>

          {onViewModeChange && (
            <div className="inline-flex items-center p-1 rounded-xl bg-[#04241E]/65 backdrop-blur-md shadow-[inset_0_0_0_1px_rgba(255,255,255,0.14)]">
              <button
                type="button"
                onClick={() => onViewModeChange("table")}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  viewMode === "table"
                    ? "bg-[#34D399] text-[#04241E] shadow-xs"
                    : "text-[#CBE7DF] hover:text-white"
                }`}
                title="Table View"
              >
                <TableIcon className="w-3.5 h-3.5" />
                <span>Table</span>
              </button>
              <button
                type="button"
                onClick={() => onViewModeChange("grid")}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  viewMode === "grid"
                    ? "bg-[#34D399] text-[#04241E] shadow-xs"
                    : "text-[#CBE7DF] hover:text-white"
                }`}
                title="Card Grid View"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>Grid</span>
              </button>
            </div>
          )}
        </div>

        {/* Bottom Row: Title & Subtitle + Action Buttons */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-2xl lg:text-3xl font-black tracking-tight text-white leading-tight">
              Resident Management
            </h1>
            <p className="text-xs sm:text-sm text-[#CBE7DF] mt-1 max-w-xl font-medium">
              Manage resident profiles, KYC verification, room allocations, and rent tracking in one clean view.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing}
              className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 backdrop-blur-xs shadow-[inset_0_0_0_1px_rgba(255,255,255,0.16)] text-white flex items-center justify-center transition-all disabled:opacity-50 cursor-pointer"
              title="Refresh records"
              aria-label="Refresh"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? "animate-spin text-[#34D399]" : ""}`} />
            </button>

            <button
              type="button"
              onClick={onOpenImportModal}
              className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl bg-white/10 hover:bg-white/20 backdrop-blur-xs shadow-[inset_0_0_0_1px_rgba(255,255,255,0.16)] text-xs font-bold text-white transition-all cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5 text-[#34D399]" />
              <span>Import</span>
            </button>

            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setExportDropdownOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl bg-white/10 hover:bg-white/20 backdrop-blur-xs shadow-[inset_0_0_0_1px_rgba(255,255,255,0.16)] text-xs font-bold text-white transition-all cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-[#34D399]" />
                <span>Export</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-[#A7F3D0] transition-transform ${
                    exportDropdownOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {exportDropdownOpen && (
                <div className="absolute right-0 mt-2 w-60 rounded-2xl bg-white border border-[#E1EAF4] shadow-[0_18px_45px_rgba(4,36,30,0.18)] py-2 z-40 text-[#102A56] animate-in fade-in zoom-in-95 duration-150">
                  <div className="px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#7186A5]">
                    Export Data (CSV)
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onExportFiltered();
                      setExportDropdownOpen(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-semibold hover:bg-[#E8F7F5] transition-colors text-left cursor-pointer"
                  >
                    <FileSpreadsheet className="w-4 h-4 text-[#0F8B83] shrink-0" />
                    <div>
                      <div className="font-bold">Filtered View ({filteredCount})</div>
                      <div className="text-[10px] text-[#7186A5]">Active search & filter rows</div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onExportAll();
                      setExportDropdownOpen(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-semibold hover:bg-[#E8F7F5] transition-colors text-left cursor-pointer"
                  >
                    <Download className="w-4 h-4 text-emerald-600 shrink-0" />
                    <div>
                      <div className="font-bold">All Residents ({totalCount})</div>
                      <div className="text-[10px] text-[#7186A5]">Complete CSV export</div>
                    </div>
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={onOpenAddModal}
              className="inline-flex items-center gap-2 h-10 px-4 sm:px-5 rounded-xl bg-[#34D399] hover:bg-[#6EE7B7] text-[#04241E] text-xs sm:text-sm font-extrabold shadow-lg shadow-black/25 transition-all active:scale-[0.98] cursor-pointer"
            >
              <UserPlus className="w-4 h-4 stroke-[2.5]" />
              <span>Admit Resident</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
