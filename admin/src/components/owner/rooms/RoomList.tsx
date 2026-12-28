"use client";

import { useState, useMemo } from "react";
import Image from "next/image";
import {
  BedDouble,
  Edit3,
  LayoutGrid,
  List,
  Plus,
  Search,
  Trash2,
  X,
  Layers,
} from "lucide-react";
import { Room } from "@/types";

interface RoomListProps {
  rooms: Room[];
  onAddRoom: () => void;
  onViewBeds: (room: Room) => void;
  onEditRoom: (room: Room) => void;
  onDeleteRoom?: (room: Room) => void;
  canDelete?: boolean;
}

function formatFloor(floor?: number | string): string {
  if (floor === undefined || floor === null || floor === "") return "Ground Floor";
  const num = Number(floor);
  if (isNaN(num)) return `Floor ${floor}`;
  if (num === 0) return "Ground Floor";
  if (num === 1) return "1st Floor";
  if (num === 2) return "2nd Floor";
  if (num === 3) return "3rd Floor";
  return `${num}th Floor`;
}

function formatSharing(capacity: number, roomType?: string): string {
  if (roomType) {
    const norm = roomType.toUpperCase();
    if (norm === "SINGLE") return "Single Sharing";
    if (norm === "DOUBLE") return "Double Sharing";
    if (norm === "TRIPLE") return "Triple Sharing";
    if (norm === "FOUR_SHARING") return "4 Sharing";
  }
  if (capacity === 1) return "Single Sharing";
  if (capacity === 2) return "Double Sharing";
  if (capacity === 3) return "Triple Sharing";
  return `${capacity} Sharing`;
}

function getRoomImage(capacity: number, roomType?: string): {
  src: string;
  alt: string;
} {
  const norm = roomType?.toUpperCase();
  if (norm === "SINGLE" || capacity <= 1) {
    return {
      src: "/images/room-single.jpg",
      alt: "Single sharing PG room preview",
    };
  }
  if (norm === "DOUBLE" || capacity === 2) {
    return {
      src: "/images/room-double.jpg",
      alt: "Double sharing PG room preview",
    };
  }
  return {
    src: "/images/room-triple.jpg",
    alt: "Multi sharing PG room preview",
  };
}

function getRoomCapacity(room: Room): number {
  return (
    room.bedCapacity ||
    room.sharing ||
    room.totalBeds ||
    (room.beds ? room.beds.length : 1)
  );
}

function getRoomOccupied(room: Room): number {
  return (
    room.occupiedBeds ??
    (room.beds ? room.beds.filter((b) => b.isOccupied).length : 0)
  );
}

export default function RoomList({
  rooms,
  onAddRoom,
  onViewBeds,
  onEditRoom,
  onDeleteRoom,
  canDelete = false,
}: RoomListProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [floorFilter, setFloorFilter] = useState("ALL");
  const [sharingFilter, setSharingFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  // Extract distinct floors from rooms
  const availableFloors = useMemo(() => {
    const floors = new Set<string>();
    rooms.forEach((r) => {
      if (r.floor !== undefined && r.floor !== null) {
        floors.add(String(r.floor));
      }
    });
    return Array.from(floors).sort((a, b) => Number(a) - Number(b));
  }, [rooms]);

  // Live status counts from actual rooms
  const statusCounts = useMemo(() => {
    let vacant = 0;
    let partial = 0;
    let full = 0;
    rooms.forEach((room) => {
      const cap = getRoomCapacity(room);
      const occ = getRoomOccupied(room);
      if (occ === 0) vacant += 1;
      else if (occ >= cap && cap > 0) full += 1;
      else partial += 1;
    });
    return { all: rooms.length, vacant, partial, full };
  }, [rooms]);

  // Filtered rooms
  const filteredRooms = useMemo(() => {
    return rooms.filter((room) => {
      if (searchQuery.trim()) {
        const query = searchQuery.trim().toLowerCase();
        if (!room.roomNumber.toLowerCase().includes(query)) return false;
      }

      if (floorFilter !== "ALL" && String(room.floor) !== floorFilter) {
        return false;
      }

      const capacity = getRoomCapacity(room);
      if (sharingFilter !== "ALL") {
        if (sharingFilter === "4+" && capacity < 4) return false;
        if (sharingFilter !== "4+" && capacity !== parseInt(sharingFilter, 10)) {
          return false;
        }
      }

      const occupied = getRoomOccupied(room);
      const isVacant = occupied === 0;
      const isFull = occupied >= capacity && capacity > 0;
      const isPartial = occupied > 0 && occupied < capacity;

      if (statusFilter === "VACANT" && !isVacant) return false;
      if (statusFilter === "OCCUPIED" && !isFull) return false;
      if (statusFilter === "PARTIAL" && !isPartial) return false;

      return true;
    });
  }, [rooms, searchQuery, floorFilter, sharingFilter, statusFilter]);

  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    floorFilter !== "ALL" ||
    sharingFilter !== "ALL" ||
    statusFilter !== "ALL";

  const resetFilters = () => {
    setSearchQuery("");
    setFloorFilter("ALL");
    setSharingFilter("ALL");
    setStatusFilter("ALL");
  };

  const statusTabs = [
    { key: "ALL", label: "All", count: statusCounts.all },
    { key: "VACANT", label: "Vacant", count: statusCounts.vacant },
    { key: "PARTIAL", label: "Partial", count: statusCounts.partial },
    { key: "OCCUPIED", label: "Full", count: statusCounts.full },
  ];

  // Empty State: No Rooms Added Yet (Premium Visual Showcase)
  if (rooms.length === 0) {
    return (
      <div className="bg-white rounded-3xl border border-[#E1EAF4] shadow-[0_4px_20px_rgba(16,42,86,0.05)] overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-5 relative min-h-[220px] sm:min-h-[260px] overflow-hidden">
          <Image
            src="/images/room-double.jpg"
            alt="Modern PG bedroom interior"
            fill
            sizes="(max-width: 1024px) 100vw, 42vw"
            className="object-cover"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t lg:bg-gradient-to-r from-[#04241E]/75 via-[#04241E]/25 to-transparent"
          />
          <div className="relative z-10 h-full p-5 flex flex-col justify-end text-white">
            <span className="inline-flex w-fit items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-[#A7F3D0] bg-[#04241E]/60 backdrop-blur-xs px-2.5 py-1 rounded-full">
              Ready to configure
            </span>
          </div>
        </div>

        <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-center">
          <h3 className="text-xl sm:text-2xl font-extrabold text-[#102A56] tracking-tight">
            No rooms configured yet
          </h3>
          <p className="text-xs sm:text-sm text-[#7186A5] mt-2 max-w-lg leading-relaxed">
            Start building your property inventory by adding single, double, or triple-sharing
            rooms. Once added, each room automatically tracks beds, rent pricing, and real-time
            occupancy status.
          </p>

          <div className="mt-5 grid grid-cols-3 gap-2.5 max-w-md">
            {[
              { label: "Single", img: "/images/room-single.jpg" },
              { label: "Double", img: "/images/room-double.jpg" },
              { label: "Triple", img: "/images/room-triple.jpg" },
            ].map((item) => (
              <div
                key={item.label}
                className="relative h-16 rounded-xl overflow-hidden border border-[#E1EAF4]"
              >
                <Image
                  src={item.img}
                  alt={`${item.label} sharing room`}
                  fill
                  sizes="140px"
                  className="object-cover"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#04241E]/75 via-transparent to-transparent"
                />
                <span className="relative z-10 h-full flex items-end p-1.5 text-[10px] font-bold text-white">
                  {item.label}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-6">
            <button
              onClick={onAddRoom}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-gradient-to-r from-[#08756E] to-[#0F8B83] hover:from-[#065E58] hover:to-[#08756E] text-white rounded-xl transition-all font-bold text-xs sm:text-sm shadow-md shadow-[#0F8B83]/20 min-h-[44px] cursor-pointer"
            >
              <Plus className="h-4 w-4 stroke-[2.5]" />
              <span>Add First Room</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* 1. Modern Filter & View Mode Toolbar */}
      <div className="bg-white p-3 sm:p-4 rounded-2xl border border-[#E1EAF4] shadow-[0_2px_10px_rgba(16,42,86,0.04)] space-y-3">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
          {/* Status Quick Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {statusTabs.map((tab) => {
              const active = statusFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setStatusFilter(tab.key)}
                  className={`inline-flex items-center gap-1.5 px-3 min-h-[38px] rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                    active
                      ? "bg-[#063A32] text-white shadow-sm"
                      : "bg-[#F5F8FC] text-[#556B8A] hover:bg-[#E8F7F5] hover:text-[#0F8B83]"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold leading-none tabular-nums ${
                      active
                        ? "bg-[#34D399]/25 text-[#A7F3D0]"
                        : "bg-white text-[#7186A5] border border-[#E1EAF4]"
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Search + Dropdowns + Grid/List Toggle */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[180px] sm:flex-none sm:w-52">
              <Search className="w-4 h-4 text-[#7186A5] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search room no..."
                className="w-full pl-9 pr-8 py-2 text-xs bg-[#F5F8FC] border border-[#E1EAF4] rounded-xl text-[#102A56] placeholder-[#7186A5] focus:outline-none focus:ring-2 focus:ring-[#0F8B83]/20 focus:border-[#0F8B83] min-h-[38px]"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-[#7186A5] hover:text-[#102A56] p-1 cursor-pointer"
                  aria-label="Clear room search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {availableFloors.length > 0 && (
              <select
                value={floorFilter}
                onChange={(e) => setFloorFilter(e.target.value)}
                className="px-2.5 py-2 text-xs bg-[#F5F8FC] border border-[#E1EAF4] rounded-xl text-[#102A56] font-semibold outline-none focus:border-[#0F8B83] min-h-[38px] cursor-pointer"
                aria-label="Filter by floor"
              >
                <option value="ALL">All Floors</option>
                {availableFloors.map((f) => (
                  <option key={f} value={f}>
                    Floor {f}
                  </option>
                ))}
              </select>
            )}

            <select
              value={sharingFilter}
              onChange={(e) => setSharingFilter(e.target.value)}
              className="px-2.5 py-2 text-xs bg-[#F5F8FC] border border-[#E1EAF4] rounded-xl text-[#102A56] font-semibold outline-none focus:border-[#0F8B83] min-h-[38px] cursor-pointer"
              aria-label="Filter by sharing"
            >
              <option value="ALL">All Sharing</option>
              <option value="1">1 Bed (Single)</option>
              <option value="2">2 Beds (Double)</option>
              <option value="3">3 Beds (Triple)</option>
              <option value="4+">4+ Beds</option>
            </select>

            {hasActiveFilters && (
              <button
                onClick={resetFilters}
                className="px-2.5 py-2 text-xs text-[#0F8B83] hover:text-[#08756E] hover:underline font-bold cursor-pointer"
              >
                Reset
              </button>
            )}

            {/* Grid / List View Switcher */}
            <div className="hidden sm:flex items-center p-0.5 rounded-xl bg-[#F5F8FC] border border-[#E1EAF4]">
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                  viewMode === "grid"
                    ? "bg-white text-[#0F8B83] shadow-xs"
                    : "text-[#7186A5] hover:text-[#102A56]"
                }`}
                aria-label="Grid view"
                title="Grid view"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode("list")}
                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                  viewMode === "list"
                    ? "bg-white text-[#0F8B83] shadow-xs"
                    : "text-[#7186A5] hover:text-[#102A56]"
                }`}
                aria-label="List view"
                title="List view"
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Empty Filter Result */}
      {filteredRooms.length === 0 ? (
        <div className="p-8 sm:p-10 border border-[#E1EAF4] rounded-2xl bg-white text-center">
          <p className="text-sm font-bold text-[#102A56] mb-1">
            No rooms match your search or filters.
          </p>
          <p className="text-xs text-[#7186A5] mb-3">
            Try switching the status tab or clearing your search query.
          </p>
          <button
            onClick={resetFilters}
            className="text-xs font-bold text-[#0F8B83] hover:underline cursor-pointer"
          >
            Reset All Filters
          </button>
        </div>
      ) : viewMode === "grid" ? (
        /* 3. Image-Rich Property Showcase Room Cards */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {filteredRooms.map((room) => {
            const roomId = room._id || room.id || room.roomNumber;
            const capacity = getRoomCapacity(room);
            const occupied = getRoomOccupied(room);
            const available = Math.max(0, capacity - occupied);
            const rent = room.monthlyRent || room.rentPerBed || 0;
            const floorText = formatFloor(room.floor);
            const sharingText = formatSharing(capacity, room.roomType);
            const img = getRoomImage(capacity, room.roomType);
            const occupancyPct =
              capacity > 0 ? Math.min(100, Math.round((occupied / capacity) * 100)) : 0;

            let statusLabel = "Vacant";
            let statusBadge = "bg-[#04241E]/75 text-[#6EE7B7] ring-1 ring-[#34D399]/40";
            let statusDot = "bg-[#34D399]";

            if (occupied >= capacity && capacity > 0) {
              statusLabel = "Fully Occupied";
              statusBadge = "bg-rose-950/75 text-rose-200 ring-1 ring-rose-400/45";
              statusDot = "bg-rose-400";
            } else if (occupied > 0) {
              statusLabel = "Partial";
              statusBadge = "bg-amber-950/75 text-amber-200 ring-1 ring-amber-300/45";
              statusDot = "bg-amber-300";
            }

            const visibleSlots = Math.min(capacity, 8);
            const extraSlots = Math.max(0, capacity - visibleSlots);

            return (
              <div
                key={roomId}
                className="bg-white rounded-2xl border border-[#E1EAF4] shadow-[0_2px_12px_rgba(16,42,86,0.05)] hover:shadow-[0_14px_30px_rgba(6,58,50,0.12)] hover:border-[#0F8B83]/35 transition-all duration-200 overflow-hidden flex flex-col group"
              >
                {/* Room Interior Photo Header */}
                <div className="relative h-44 w-full overflow-hidden bg-[#063A32]">
                  <Image
                    src={img.src}
                    alt={img.alt}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-[#04241E]/85 via-[#04241E]/20 to-[#04241E]/35"
                  />

                  {/* Top Overlay Pills */}
                  <div className="relative z-10 flex items-start justify-between gap-2 p-3">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/90 backdrop-blur-xs text-[10px] font-bold text-[#102A56] shadow-xs">
                      <Layers className="w-3 h-3 text-[#0F8B83]" />
                      {sharingText}
                    </span>

                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full backdrop-blur-xs text-[10px] font-bold uppercase tracking-wider ${statusBadge}`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${statusDot}`} />
                      {statusLabel}
                    </span>
                  </div>

                  {/* Bottom Overlay Room Identity */}
                  <div className="absolute bottom-0 left-0 right-0 z-10 p-3.5 flex items-end justify-between gap-2">
                    <div className="min-w-0">
                      <h4 className="text-lg font-extrabold text-white tracking-tight leading-tight drop-shadow-xs truncate">
                        Room {room.roomNumber}
                      </h4>
                      <p className="text-[11px] font-medium text-[#CBE7DF] mt-0.5 truncate">
                        {floorText}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-base font-black text-white leading-tight drop-shadow-xs tabular-nums">
                        {rent > 0 ? `₹${rent.toLocaleString()}` : "—"}
                      </p>
                      <p className="text-[10px] font-semibold text-[#A7F3D0]">
                        {rent > 0 ? "per month" : "Not set"}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Card Body: Visual Bed Slots & Occupancy */}
                <div className="p-4 flex-1 flex flex-col justify-between gap-3.5">
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[#102A56] tabular-nums">
                        {capacity} {capacity === 1 ? "Bed" : "Beds"} Total
                      </span>
                      <div className="flex items-center gap-2 text-[11px] font-semibold tabular-nums">
                        <span className="text-amber-700">{occupied} occ.</span>
                        <span className="text-[#C7D5E6]">•</span>
                        <span className="text-emerald-700">{available} free</span>
                      </div>
                    </div>

                    {/* Visual Bed Slots */}
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {Array.from({ length: visibleSlots }).map((_, idx) => {
                        const isBedOccupied = idx < occupied;
                        return (
                          <div
                            key={idx}
                            title={isBedOccupied ? "Occupied bed" : "Available bed"}
                            className={`h-7 flex-1 min-w-[26px] max-w-[44px] rounded-lg flex items-center justify-center transition-colors ${
                              isBedOccupied
                                ? "bg-amber-50 text-amber-600 ring-1 ring-amber-200"
                                : "bg-[#E8F7F5] text-[#0F8B83] ring-1 ring-[#0F8B83]/25"
                            }`}
                          >
                            <BedDouble className="w-3.5 h-3.5" />
                          </div>
                        );
                      })}
                      {extraSlots > 0 && (
                        <span className="text-[10px] font-bold text-[#7186A5] bg-[#F5F8FC] px-2 py-1 rounded-lg border border-[#E1EAF4]">
                          +{extraSlots}
                        </span>
                      )}
                    </div>

                    {/* Occupancy Bar */}
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-1.5 rounded-full bg-emerald-100 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            occupancyPct >= 100
                              ? "bg-rose-500"
                              : occupancyPct > 0
                              ? "bg-amber-500"
                              : "bg-emerald-500"
                          }`}
                          style={{ width: `${occupancyPct}%` }}
                        />
                      </div>
                      <span className="text-[10px] font-bold text-[#7186A5] tabular-nums w-8 text-right">
                        {occupancyPct}%
                      </span>
                    </div>

                    {room.description && (
                      <p className="text-[11px] text-[#7186A5] line-clamp-1 italic">
                        &ldquo;{room.description}&rdquo;
                      </p>
                    )}
                  </div>

                  {/* Card Actions */}
                  <div className="pt-3 border-t border-[#EFF4FA] flex items-center gap-2">
                    <button
                      onClick={() => onViewBeds(room)}
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-[#08756E] to-[#0F8B83] hover:from-[#065E58] hover:to-[#08756E] transition-all shadow-sm shadow-[#0F8B83]/20 flex-1 min-h-[40px] cursor-pointer"
                    >
                      <BedDouble className="w-3.5 h-3.5" />
                      <span>View Beds</span>
                    </button>

                    <button
                      onClick={() => onEditRoom(room)}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-[#102A56] bg-[#F5F8FC] hover:bg-[#E8F7F5] hover:text-[#0F8B83] border border-[#E1EAF4] transition-all min-h-[40px] cursor-pointer"
                      title="Edit Room"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>

                    {canDelete && onDeleteRoom && (
                      <button
                        onClick={() => onDeleteRoom(room)}
                        className="p-2 rounded-xl text-[#7186A5] hover:text-rose-600 hover:bg-rose-50 transition-colors min-h-[40px] min-w-[40px] flex items-center justify-center cursor-pointer"
                        title="Delete Room"
                        aria-label={`Delete Room ${room.roomNumber}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* 4. Compact List View with Photo Thumbnails */
        <div className="bg-white rounded-2xl border border-[#E1EAF4] shadow-[0_2px_10px_rgba(16,42,86,0.04)] overflow-hidden divide-y divide-[#EFF4FA]">
          {filteredRooms.map((room) => {
            const roomId = room._id || room.id || room.roomNumber;
            const capacity = getRoomCapacity(room);
            const occupied = getRoomOccupied(room);
            const available = Math.max(0, capacity - occupied);
            const rent = room.monthlyRent || room.rentPerBed || 0;
            const floorText = formatFloor(room.floor);
            const sharingText = formatSharing(capacity, room.roomType);
            const img = getRoomImage(capacity, room.roomType);
            const occupancyPct =
              capacity > 0 ? Math.min(100, Math.round((occupied / capacity) * 100)) : 0;

            let statusLabel = "Vacant";
            let statusCls = "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200";
            if (occupied >= capacity && capacity > 0) {
              statusLabel = "Full";
              statusCls = "bg-rose-50 text-rose-700 ring-1 ring-rose-200";
            } else if (occupied > 0) {
              statusLabel = "Partial";
              statusCls = "bg-amber-50 text-amber-800 ring-1 ring-amber-200";
            }

            return (
              <div
                key={roomId}
                className="flex items-center gap-4 p-3.5 hover:bg-[#F8FBFD] transition-colors"
              >
                <div className="relative w-20 h-14 rounded-xl overflow-hidden shrink-0 bg-[#063A32] border border-[#E1EAF4]">
                  <Image
                    src={img.src}
                    alt={img.alt}
                    fill
                    sizes="80px"
                    className="object-cover"
                  />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h4 className="text-sm font-extrabold text-[#102A56] truncate">
                      Room {room.roomNumber}
                    </h4>
                    <span
                      className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${statusCls}`}
                    >
                      {statusLabel}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#7186A5] font-medium mt-0.5 truncate">
                    {floorText} · {sharingText} · {occupied}/{capacity} occupied ({available} free)
                  </p>
                </div>

                <div className="hidden lg:flex items-center gap-2 w-28">
                  <div className="flex-1 h-1.5 rounded-full bg-emerald-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        occupancyPct >= 100
                          ? "bg-rose-500"
                          : occupancyPct > 0
                          ? "bg-amber-500"
                          : "bg-emerald-500"
                      }`}
                      style={{ width: `${occupancyPct}%` }}
                    />
                  </div>
                  <span className="text-[10px] font-bold text-[#7186A5] tabular-nums w-8 text-right">
                    {occupancyPct}%
                  </span>
                </div>

                <div className="text-right shrink-0 w-24">
                  <p className="text-sm font-extrabold text-[#0F8B83] tabular-nums">
                    {rent > 0 ? `₹${rent.toLocaleString()}` : "—"}
                  </p>
                  <p className="text-[10px] text-[#7186A5] font-medium">per month</p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => onViewBeds(room)}
                    className="inline-flex items-center gap-1 px-3 h-9 rounded-xl text-xs font-bold text-white bg-[#0F8B83] hover:bg-[#08756E] transition-colors cursor-pointer"
                  >
                    <BedDouble className="w-3.5 h-3.5" />
                    <span>Beds</span>
                  </button>
                  <button
                    onClick={() => onEditRoom(room)}
                    className="inline-flex items-center justify-center w-9 h-9 rounded-xl text-[#102A56] bg-[#F5F8FC] hover:bg-[#E8F7F5] hover:text-[#0F8B83] border border-[#E1EAF4] transition-colors cursor-pointer"
                    title="Edit Room"
                    aria-label={`Edit Room ${room.roomNumber}`}
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  {canDelete && onDeleteRoom && (
                    <button
                      onClick={() => onDeleteRoom(room)}
                      className="inline-flex items-center justify-center w-9 h-9 rounded-xl text-[#7186A5] hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                      title="Delete Room"
                      aria-label={`Delete Room ${room.roomNumber}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
