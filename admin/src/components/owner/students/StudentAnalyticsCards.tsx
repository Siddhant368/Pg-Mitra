"use client";

import React from "react";
import {
  BedDouble,
  CalendarClock,
  CreditCard,
  ShieldAlert,
  UserCheck,
  Users,
} from "lucide-react";
import { StudentStats, StudentNavTab, QuickFilter } from "@/types/student";

interface StudentAnalyticsCardsProps {
  stats: StudentStats;
  activeTab: StudentNavTab;
  onSelectTab: (tab: StudentNavTab) => void;
  onSelectQuickFilter: (filter: QuickFilter | null) => void;
}

export default function StudentAnalyticsCards({
  stats,
  activeTab,
  onSelectTab,
  onSelectQuickFilter,
}: StudentAnalyticsCardsProps) {
  const activeRatio =
    stats.totalStudents > 0
      ? Math.min(100, Math.round((stats.activeStudents / stats.totalStudents) * 100))
      : 0;

  const cards = [
    {
      id: "total",
      label: "Total Residents",
      value: stats.totalStudents.toLocaleString("en-IN"),
      subtext: "Registered records",
      icon: Users,
      accentBar: "from-[#0F8B83] via-[#34D399] to-[#0F8B83]/20",
      iconWrap: "bg-[#E8F7F5] text-[#0F8B83] ring-1 ring-[#0F8B83]/20",
      activeRing: "ring-2 ring-[#0F8B83]/45 border-[#0F8B83]",
      active: activeTab === "ALL",
      onClick: () => {
        onSelectTab("ALL");
        onSelectQuickFilter(null);
      },
    },
    {
      id: "active",
      label: "Active In-House",
      value: stats.activeStudents.toLocaleString("en-IN"),
      subtext: `${activeRatio}% of total`,
      icon: UserCheck,
      accentBar: "from-emerald-500 via-[#34D399] to-emerald-500/20",
      iconWrap: "bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200/80",
      activeRing: "ring-2 ring-emerald-500/45 border-emerald-500",
      active: activeTab === "ACTIVE",
      onClick: () => {
        onSelectTab("ACTIVE");
        onSelectQuickFilter(null);
      },
    },
    {
      id: "verification",
      label: "KYC Pending",
      value: stats.pendingVerification.toLocaleString("en-IN"),
      subtext: stats.pendingVerification > 0 ? "Needs review" : "All clear",
      icon: ShieldAlert,
      accentBar: "from-amber-500 via-yellow-400 to-amber-500/20",
      iconWrap: "bg-amber-50 text-amber-600 ring-1 ring-amber-200/80",
      activeRing: "ring-2 ring-amber-500/45 border-amber-500",
      active: activeTab === "PENDING_VERIFICATION",
      onClick: () => {
        onSelectTab("PENDING_VERIFICATION");
        onSelectQuickFilter("DOCS_PENDING");
      },
    },
    {
      id: "pending_rent",
      label: "Pending Rent",
      value: stats.pendingRentCount.toLocaleString("en-IN"),
      subtext:
        stats.pendingRentAmount > 0
          ? `₹${stats.pendingRentAmount.toLocaleString("en-IN")} due`
          : "No dues",
      icon: CreditCard,
      accentBar: "from-rose-500 via-red-400 to-rose-500/20",
      iconWrap: "bg-rose-50 text-rose-600 ring-1 ring-rose-200/80",
      activeRing: "ring-2 ring-rose-500/45 border-rose-500",
      active: activeTab === "PAYMENT_PENDING",
      onClick: () => {
        onSelectTab("PAYMENT_PENDING");
        onSelectQuickFilter("RENT_OVERDUE");
      },
    },
    {
      id: "vacant_beds",
      label: "Vacant Beds",
      value: stats.vacantRoomRequests.toLocaleString("en-IN"),
      subtext: "Open for move-in",
      icon: BedDouble,
      accentBar: "from-sky-500 via-cyan-400 to-sky-500/20",
      iconWrap: "bg-sky-50 text-sky-600 ring-1 ring-sky-200/80",
      activeRing: "ring-2 ring-sky-500/45 border-sky-500",
      active: false,
      onClick: () => {
        onSelectTab("ALL");
        onSelectQuickFilter(null);
      },
    },
    {
      id: "leaving_soon",
      label: "Leaving Soon",
      value: stats.studentsLeavingSoon.toLocaleString("en-IN"),
      subtext: "On notice period",
      icon: CalendarClock,
      accentBar: "from-orange-500 via-amber-400 to-orange-500/20",
      iconWrap: "bg-orange-50 text-orange-600 ring-1 ring-orange-200/80",
      activeRing: "ring-2 ring-orange-500/45 border-orange-500",
      active: false,
      onClick: () => {
        onSelectTab("ALL");
        onSelectQuickFilter("LEAVING_SOON");
      },
    },
  ];

  return (
    <div className="flex overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden snap-x snap-mandatory gap-2.5 pb-1 -mx-3 px-3 sm:mx-0 sm:px-0 sm:grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 sm:gap-3.5">
      {cards.map((c) => {
        const Icon = c.icon;
        return (
          <button
            key={c.id}
            type="button"
            onClick={c.onClick}
            className={`group relative text-left bg-white rounded-2xl border overflow-hidden p-3.5 sm:p-4 transition-all duration-200 min-w-[150px] sm:min-w-0 snap-start shrink-0 sm:shrink flex flex-col justify-between cursor-pointer ${
              c.active
                ? c.activeRing
                : "border-[#E1EAF4] shadow-[0_2px_10px_rgba(16,42,86,0.04)] hover:border-[#0F8B83]/35 hover:shadow-[0_10px_22px_rgba(6,58,50,0.09)]"
            }`}
          >
            {/* Top Gradient Hairline */}
            <div
              aria-hidden="true"
              className={`absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r ${c.accentBar}`}
            />

            <div className="flex items-center justify-between gap-2 w-full mb-2.5">
              <span className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-[#7186A5] truncate">
                {c.label}
              </span>
              <div
                className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105 ${c.iconWrap}`}
              >
                <Icon className="w-4 h-4 stroke-[2.2]" />
              </div>
            </div>

            <div>
              <p className="text-2xl font-black text-[#102A56] tracking-tight tabular-nums leading-none">
                {c.value}
              </p>
              <p className="text-[11px] font-medium text-[#7186A5] mt-1 truncate">
                {c.subtext}
              </p>
            </div>
          </button>
        );
      })}
    </div>
  );
}
