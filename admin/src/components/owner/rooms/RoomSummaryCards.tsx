"use client";

import { DoorClosed, BedDouble, Users, CheckCircle2 } from "lucide-react";

interface RoomSummaryCardsProps {
  totalRooms: number;
  totalBeds: number;
  occupiedBeds: number;
  availableBeds: number;
}

export default function RoomSummaryCards({
  totalRooms,
  totalBeds,
  occupiedBeds,
  availableBeds,
}: RoomSummaryCardsProps) {
  const occupancyPct =
    totalBeds > 0 ? Math.min(100, Math.round((occupiedBeds / totalBeds) * 100)) : 0;

  const cards = [
    {
      label: "Total Rooms",
      value: totalRooms,
      supportingText: "Configured in property",
      icon: DoorClosed,
      accentBar: "from-[#0F8B83] via-[#34D399] to-[#0F8B83]/20",
      iconWrap: "bg-[#E8F7F5] text-[#0F8B83] ring-1 ring-[#0F8B83]/20",
    },
    {
      label: "Total Beds",
      value: totalBeds,
      supportingText: "Full bed capacity",
      icon: BedDouble,
      accentBar: "from-sky-500 via-cyan-400 to-sky-500/20",
      iconWrap: "bg-sky-50 text-sky-600 ring-1 ring-sky-200/70",
    },
    {
      label: "Occupied Beds",
      value: occupiedBeds,
      supportingText: `${occupancyPct}% occupancy rate`,
      icon: Users,
      accentBar: "from-amber-500 via-orange-400 to-amber-500/20",
      iconWrap: "bg-amber-50 text-amber-600 ring-1 ring-amber-200/70",
      progress: occupancyPct,
    },
    {
      label: "Available Beds",
      value: availableBeds,
      supportingText: "Ready to assign",
      icon: CheckCircle2,
      accentBar: "from-emerald-500 via-[#34D399] to-emerald-500/20",
      iconWrap: "bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200/70",
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
      {cards.map((c) => {
        const Icon = c.icon;
        return (
          <div
            key={c.label}
            className="group relative bg-white rounded-2xl border border-[#E1EAF4] shadow-[0_2px_10px_rgba(16,42,86,0.04)] hover:shadow-[0_10px_24px_rgba(15,139,131,0.10)] hover:border-[#0F8B83]/30 transition-all duration-200 overflow-hidden p-4 sm:p-5 flex flex-col justify-between"
          >
            {/* Top Gradient Accent Hairline */}
            <div
              aria-hidden="true"
              className={`absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r ${c.accentBar}`}
            />

            <div className="flex items-start justify-between gap-2 mb-3">
              <span className="text-[11px] sm:text-xs font-bold uppercase tracking-[0.06em] text-[#7186A5] truncate pt-0.5">
                {c.label}
              </span>
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105 ${c.iconWrap}`}
              >
                <Icon className="w-4 h-4 stroke-[2.2]" />
              </div>
            </div>

            <div>
              <p className="text-2xl sm:text-3xl font-black text-[#102A56] tracking-tight tabular-nums leading-none">
                {c.value}
              </p>
              <p className="text-[11px] text-[#7186A5] mt-1.5 font-medium truncate">
                {c.supportingText}
              </p>

              {typeof c.progress === "number" && (
                <div className="mt-2.5 h-1.5 w-full rounded-full bg-amber-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-amber-500 to-orange-400 transition-all duration-500"
                    style={{ width: `${c.progress}%` }}
                  />
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
