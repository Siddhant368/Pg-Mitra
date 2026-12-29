import {
  ArrowRight,
  BedDouble,
  CheckCircle2,
  Home,
  UserCheck,
  Users,
  UsersRound,
} from "lucide-react";
import Link from "next/link";
import StatCard from "./StatCard";

interface DashboardStatsProps {
  totalPgs: number;
  totalRooms: number;
  totalBeds: number;
  occupiedBeds: number;
  availableBeds: number;
  totalTenants: number;
}

export default function DashboardStats({
  totalPgs,
  totalRooms,
  totalBeds,
  occupiedBeds,
  availableBeds,
  totalTenants,
}: DashboardStatsProps) {
  const occupancyPercentage =
    totalBeds > 0 ? Math.min(100, Math.round((occupiedBeds / totalBeds) * 100)) : 0;

  return (
    <div className="space-y-3.5 sm:space-y-5">
      {/* MOBILE ONLY LAYOUT (md:hidden) */}
      <div className="md:hidden space-y-3">
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#04241E] via-[#063A32] to-[#08756E] p-4 text-white shadow-[0_12px_28px_rgba(4,36,30,0.22)] ring-1 ring-[#34D399]/20">
          <div className="absolute -top-10 -right-10 w-36 h-36 rounded-full bg-[#34D399]/18 blur-2xl pointer-events-none" />
          <div className="absolute -bottom-8 -left-8 w-28 h-28 rounded-full bg-black/25 blur-xl pointer-events-none" />

          <div className="absolute top-3.5 right-3.5 z-20">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#34D399]/18 backdrop-blur-md shadow-[inset_0_0_0_1px_rgba(52,211,153,0.4)] text-[#A7F3D0] text-[10px] font-bold">
              <span className="w-1.5 h-1.5 rounded-full bg-[#34D399] animate-pulse" />
              <span>{totalPgs === 1 ? "Active" : "Active"}</span>
            </span>
          </div>

          <div className="relative z-10 space-y-3">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-white/12 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] flex items-center justify-center text-[#A7F3D0] shrink-0">
                <Home className="w-5 h-5 stroke-[2.2]" />
              </div>
              <div className="min-w-0 flex-1 pr-16">
                <span className="text-[10px] font-extrabold tracking-widest text-[#A7F3D0] uppercase block">
                  Total Properties
                </span>
                <h2 className="text-3xl font-black text-white leading-none mt-0.5 tabular-nums">
                  {totalPgs}
                </h2>
                <p className="text-xs text-white/80 mt-1 line-clamp-1">
                  {totalPgs > 0
                    ? `${totalRooms} rooms · ${occupancyPercentage}% occupied`
                    : "Add your first PG to get started."}
                </p>
              </div>
            </div>

            <Link
              href="/owner/pgs"
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-white text-[#063A32] hover:bg-[#E8F7F5] font-bold text-xs shadow-md transition-all active:scale-[0.98] min-h-[42px]"
            >
              <span>Manage Properties</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <Link
            href="/owner/rooms"
            className="group relative overflow-hidden bg-white border border-[#E1EAF4] rounded-2xl p-3.5 shadow-[0_2px_10px_rgba(16,42,86,0.04)] transition-all active:scale-[0.98] flex flex-col justify-between min-h-[112px]"
          >
            <div className="absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-[#0F8B83] to-[#34D399]" />
            <div>
              <div className="w-9 h-9 rounded-xl bg-[#E8F7F5] ring-1 ring-[#0F8B83]/20 flex items-center justify-center text-[#0F8B83] mb-2.5">
                <BedDouble className="w-4.5 h-4.5 stroke-[2]" />
              </div>
              <span className="text-[11px] font-bold text-[#7186A5] block">Total Rooms</span>
              <div className="text-2xl font-black text-[#102A56] tracking-tight mt-0.5 leading-none tabular-nums">
                {totalRooms}
              </div>
            </div>
            <span className="text-[11px] text-[#7186A5] font-medium mt-2 block">
              {totalPgs} {totalPgs === 1 ? "PG" : "PGs"}
            </span>
          </Link>

          <Link
            href="/owner/rooms"
            className="group relative overflow-hidden bg-white border border-[#E1EAF4] rounded-2xl p-3.5 shadow-[0_2px_10px_rgba(16,42,86,0.04)] transition-all active:scale-[0.98] flex flex-col justify-between min-h-[112px]"
          >
            <div className="absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-amber-500 to-orange-400" />
            <div>
              <div className="w-9 h-9 rounded-xl bg-amber-50 ring-1 ring-amber-200 flex items-center justify-center text-amber-600 mb-2.5">
                <Users className="w-4.5 h-4.5 stroke-[2]" />
              </div>
              <span className="text-[11px] font-bold text-[#7186A5] block">Occupied Beds</span>
              <div className="text-2xl font-black text-[#102A56] tracking-tight mt-0.5 leading-none tabular-nums">
                {occupiedBeds}
              </div>
            </div>
            <span className="text-[11px] text-[#7186A5] font-medium mt-2 block">
              {occupancyPercentage}% capacity
            </span>
          </Link>
        </div>
      </div>

      {/* DESKTOP LAYOUT (hidden md:block) — Original Structure, Polished Look */}
      <div className="hidden md:block space-y-5">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#04241E] via-[#063A32] to-[#08756E] p-6 lg:p-7 text-white shadow-[0_14px_36px_rgba(4,36,30,0.22)] ring-1 ring-[#34D399]/25">
          {/* Decorative Glows & Luminous Top Edge */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-10 right-10 h-px bg-gradient-to-r from-transparent via-[#34D399]/60 to-transparent"
          />
          <div className="absolute -top-16 -right-12 w-60 h-60 rounded-full bg-[#34D399]/16 blur-3xl pointer-events-none" />
          <div className="absolute -bottom-12 -left-10 w-44 h-44 rounded-full bg-black/25 blur-2xl pointer-events-none" />

          {/* Status Pill */}
          <div className="absolute top-5 right-6 z-20">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#34D399]/16 backdrop-blur-md shadow-[inset_0_0_0_1px_rgba(52,211,153,0.4)] text-[#A7F3D0] text-xs font-bold">
              <span className="w-1.5 h-1.5 rounded-full bg-[#34D399] animate-pulse" />
              <span>{totalPgs === 1 ? "Property Active" : "Properties Active"}</span>
            </span>
          </div>

          <div className="relative z-10 flex flex-row items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="w-14 h-14 rounded-2xl bg-white/10 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.22),inset_0_0_0_1px_rgba(255,255,255,0.12)] flex items-center justify-center text-[#A7F3D0] shrink-0">
                <Home className="w-7 h-7 stroke-[2]" />
              </div>
              <div className="min-w-0 pr-36">
                <span className="text-[11px] font-bold tracking-[0.14em] text-[#A7F3D0] uppercase block">
                  Total Properties
                </span>
                <div className="flex items-baseline gap-2.5 mt-1">
                  <h2 className="text-4xl lg:text-5xl font-black tracking-tight text-white leading-none tabular-nums">
                    {totalPgs}
                  </h2>
                </div>
                <p className="text-xs sm:text-sm text-[#CBE7DF] mt-1.5 font-medium max-w-md">
                  {totalPgs > 0
                    ? `Managing ${totalRooms} rooms and ${totalBeds} beds across your portfolio.`
                    : "No properties registered yet. Get started by adding your first PG."}
                </p>
              </div>
            </div>

            <Link
              href="/owner/pgs"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-white text-[#063A32] hover:bg-[#E8F7F5] font-extrabold text-sm shadow-lg shadow-black/20 transition-all hover:-translate-y-0.5 active:scale-95 min-h-[44px] shrink-0"
            >
              <span>Manage Properties</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="relative z-10 mt-5 pt-4 border-t border-white/12 grid grid-cols-2 gap-6 text-white">
            <div className="pr-4 border-r border-white/12">
              <span className="text-[10.5px] font-bold text-[#A7F3D0]/85 uppercase tracking-[0.1em] block">
                Total Inventory
              </span>
              <div className="flex items-baseline gap-2 mt-1 tabular-nums">
                <span className="text-xl font-black text-white">{totalRooms}</span>
                <span className="text-xs text-[#CBE7DF]">Rooms</span>
                <span className="text-white/30">·</span>
                <span className="text-xl font-black text-white">{totalBeds}</span>
                <span className="text-xs text-[#CBE7DF]">Beds</span>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10.5px] font-bold text-[#A7F3D0]/85 uppercase tracking-[0.1em]">
                  Occupancy Status
                </span>
                <span className="text-xs font-bold text-[#A7F3D0] tabular-nums">
                  {occupancyPercentage}%{" "}
                  <span className="font-normal text-[#CBE7DF]">
                    ({availableBeds} free)
                  </span>
                </span>
              </div>
              <div className="mt-2 h-2 w-full rounded-full bg-white/12 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#34D399] to-[#6EE7B7] shadow-[0_0_12px_rgba(52,211,153,0.6)] transition-all duration-500"
                  style={{ width: `${occupancyPercentage}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* 4-Column Metric Grid */}
        <div className="grid grid-cols-4 gap-4 md:gap-5">
          <StatCard
            label="Total Rooms"
            value={totalRooms}
            supportingText={
              totalPgs > 0 ? `${totalPgs} ${totalPgs === 1 ? "PG" : "PGs"}` : "All properties"
            }
            icon={BedDouble}
            accentColor="teal"
            href="/owner/rooms"
          />
          <StatCard
            label="Occupied Beds"
            value={occupiedBeds}
            supportingText={`${occupancyPercentage}% capacity`}
            icon={UsersRound}
            accentColor="amber"
            href="/owner/rooms"
          />
          <StatCard
            label="Available Beds"
            value={availableBeds}
            supportingText="Ready for booking"
            icon={CheckCircle2}
            accentColor="teal"
            href="/owner/rooms"
          />
          <StatCard
            label="Total Tenants"
            value={totalTenants}
            supportingText="Active residents"
            icon={UserCheck}
            accentColor="purple"
            href="/owner/students"
          />
        </div>
      </div>
    </div>
  );
}
