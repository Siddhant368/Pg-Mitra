"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import { fetchApi } from "@/lib/api";
import {
  AlertCircle,
  BedDouble,
  Building2,
  DoorClosed,
  Edit,
  Eye,
  LayoutGrid,
  List,
  MapPin,
  PlusCircle,
  RefreshCw,
  Search,
  Trash2,
  X,
} from "lucide-react";

interface Pg {
  _id: string;
  name: string;
  address: string;
  city: string;
  state: string;
  type: string;
  totalRooms: number;
  totalBeds: number;
  rentRange?: string;
  status?: string;
}

const EXTERIOR_IMAGES = [
  "/images/pg-exterior-1.jpg",
  "/images/pg-exterior-2.jpg",
  "/images/pgs-hero.jpg",
];

function getPgImage(pg: Pg, index: number): { src: string; alt: string } {
  const type = (pg.type || "").toUpperCase();
  if (type === "GIRLS") {
    return {
      src: "/images/pg-exterior-2.jpg",
      alt: `${pg.name} property exterior`,
    };
  }
  if (type === "COED") {
    return {
      src: "/images/pgs-hero.jpg",
      alt: `${pg.name} property exterior`,
    };
  }
  return {
    src: EXTERIOR_IMAGES[index % EXTERIOR_IMAGES.length],
    alt: `${pg.name} property exterior`,
  };
}

function getTypeStyle(type?: string): {
  label: string;
  badgeOverlay: string;
  badgeLight: string;
  dot: string;
} {
  const norm = (type || "BOYS").toUpperCase();
  if (norm === "GIRLS") {
    return {
      label: "Girls",
      badgeOverlay: "bg-rose-950/75 text-rose-200 ring-1 ring-rose-400/45",
      badgeLight: "bg-rose-50 text-rose-700 ring-1 ring-rose-200",
      dot: "bg-rose-400",
    };
  }
  if (norm === "COED" || norm === "CO-ED") {
    return {
      label: "Co-ed",
      badgeOverlay: "bg-violet-950/75 text-violet-200 ring-1 ring-violet-400/45",
      badgeLight: "bg-violet-50 text-violet-700 ring-1 ring-violet-200",
      dot: "bg-violet-300",
    };
  }
  return {
    label: "Boys",
    badgeOverlay: "bg-[#04241E]/75 text-[#6EE7B7] ring-1 ring-[#34D399]/40",
    badgeLight: "bg-[#E8F7F5] text-[#0F8B83] ring-1 ring-[#0F8B83]/25",
    dot: "bg-[#34D399]",
  };
}

export default function PgsListPage() {
  const [pgs, setPgs] = useState<Pg[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [refreshIndex, setRefreshIndex] = useState(0);

  // Search, Filter & View Mode
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  useEffect(() => {
    let ignore = false;
    const fetchPgs = async () => {
      try {
        setLoading(true);
        setError("");
        const data = await fetchApi("/owner/pgs");
        if (!ignore) {
          setPgs(Array.isArray(data) ? data : []);
        }
      } catch (err: unknown) {
        if (!ignore) {
          setError(err instanceof Error ? err.message : "Failed to load PGs");
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    fetchPgs();
    return () => {
      ignore = true;
    };
  }, [refreshIndex]);

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete ${name}? This action cannot be undone.`)) {
      return;
    }

    setDeletingId(id);
    try {
      await fetchApi(`/owner/pgs/${id}`, { method: "DELETE" });
      setPgs((prev) => prev.filter((pg) => pg._id !== id));
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Failed to delete PG");
    } finally {
      setDeletingId(null);
    }
  };

  // Portfolio totals calculated strictly from real fetched PGs
  const portfolio = useMemo(() => {
    let totalRooms = 0;
    let totalBeds = 0;
    let boys = 0;
    let girls = 0;
    let coed = 0;

    pgs.forEach((pg) => {
      totalRooms += Number(pg.totalRooms || 0);
      totalBeds += Number(pg.totalBeds || 0);
      const t = (pg.type || "BOYS").toUpperCase();
      if (t === "GIRLS") girls += 1;
      else if (t === "COED" || t === "CO-ED") coed += 1;
      else boys += 1;
    });

    return { totalPgs: pgs.length, totalRooms, totalBeds, boys, girls, coed };
  }, [pgs]);

  const filteredPgs = useMemo(() => {
    return pgs.filter((pg) => {
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase().trim();
        const matchesName = pg.name?.toLowerCase().includes(query);
        const matchesCity = pg.city?.toLowerCase().includes(query);
        const matchesAddress = pg.address?.toLowerCase().includes(query);
        const matchesState = pg.state?.toLowerCase().includes(query);
        if (!matchesName && !matchesCity && !matchesAddress && !matchesState) {
          return false;
        }
      }

      if (typeFilter !== "ALL") {
        const norm = (pg.type || "").toUpperCase().replace("-", "");
        if (norm !== typeFilter) return false;
      }

      return true;
    });
  }, [pgs, searchQuery, typeFilter]);

  const hasActiveFilters = searchQuery.trim() !== "" || typeFilter !== "ALL";

  const resetFilters = () => {
    setSearchQuery("");
    setTypeFilter("ALL");
  };

  if (loading) {
    return (
      <div className="p-3.5 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-5 animate-pulse">
        <div className="h-44 bg-slate-200 rounded-[24px]" />
        <div className="h-14 bg-slate-200 rounded-2xl w-full" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-80 bg-white border border-[#E1EAF4] rounded-2xl overflow-hidden">
              <div className="h-44 bg-slate-200" />
              <div className="p-4 space-y-3">
                <div className="h-4 bg-slate-200 rounded w-2/3" />
                <div className="h-12 bg-slate-100 rounded-xl" />
                <div className="h-9 bg-slate-200 rounded-xl" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 sm:p-8 max-w-4xl mx-auto">
        <div className="bg-white border border-rose-200 rounded-3xl p-6 sm:p-10 flex flex-col items-center justify-center text-center shadow-xs">
          <div className="w-14 h-14 rounded-2xl bg-rose-50 text-rose-500 flex items-center justify-center mb-4">
            <AlertCircle className="w-7 h-7" />
          </div>
          <h3 className="text-lg font-bold text-[#102A56] mb-2">Error Loading Properties</h3>
          <p className="text-sm text-[#7186A5] mb-6 max-w-md">{error}</p>
          <button
            onClick={() => setRefreshIndex((k) => k + 1)}
            className="flex items-center px-5 py-2.5 bg-[#0F8B83] text-white rounded-xl hover:bg-[#08756E] transition-colors font-semibold text-sm shadow-sm min-h-[44px] cursor-pointer"
          >
            <RefreshCw className="mr-2 h-4 w-4" />
            <span>Try Again</span>
          </button>
        </div>
      </div>
    );
  }

  const filterTabs = [
    { label: "All", value: "ALL", count: portfolio.totalPgs },
    { label: "Boys", value: "BOYS", count: portfolio.boys },
    { label: "Girls", value: "GIRLS", count: portfolio.girls },
    { label: "Co-ed", value: "COED", count: portfolio.coed },
  ];

  return (
    <div className="p-3.5 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-5 sm:space-y-6">
      {/* 1. Executive Twilight Hero Banner */}
      <section className="relative rounded-[24px] overflow-hidden shadow-[0_12px_34px_rgba(4,36,30,0.20)] border border-[#0F8B83]/20 min-h-[168px] sm:min-h-[188px]">
        <Image
          src="/images/pgs-hero.jpg"
          alt="Modern PG Mitra co-living residence at twilight"
          fill
          sizes="(max-width: 1280px) 100vw, 1216px"
          priority
          className="object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#04241E]/95 via-[#063A32]/78 to-[#04241E]/30"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#04241E]/75 via-transparent to-transparent"
        />

        <div className="relative z-10 h-full p-5 sm:p-7 flex flex-col justify-between gap-5">
          {/* Top Portfolio Pills (real counts only) */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#04241E]/65 backdrop-blur-xs shadow-[inset_0_0_0_1px_rgba(52,211,153,0.35)] text-[11px] font-bold text-[#A7F3D0] tabular-nums">
              <Building2 className="w-3.5 h-3.5 text-[#34D399]" />
              {portfolio.totalPgs} {portfolio.totalPgs === 1 ? "Property" : "Properties"}
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 backdrop-blur-xs shadow-[inset_0_0_0_1px_rgba(255,255,255,0.16)] text-[11px] font-semibold text-white tabular-nums">
              <DoorClosed className="w-3.5 h-3.5 text-[#A7F3D0]" />
              {portfolio.totalRooms} Rooms
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 backdrop-blur-xs shadow-[inset_0_0_0_1px_rgba(255,255,255,0.16)] text-[11px] font-semibold text-white tabular-nums">
              <BedDouble className="w-3.5 h-3.5 text-[#A7F3D0]" />
              {portfolio.totalBeds} Beds
            </span>
          </div>

          {/* Bottom Title + Add PG CTA */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="min-w-0">
              <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight leading-tight">
                Your PGs & Hostels
              </h1>
              <p className="text-xs sm:text-sm text-[#CBE7DF] mt-1 font-medium">
                Manage your properties, room inventory, and total bed capacities in one place.
              </p>
            </div>

            <Link
              href="/owner/pgs/add"
              className="inline-flex items-center justify-center gap-1.5 px-4 sm:px-5 py-2.5 bg-[#34D399] hover:bg-[#6EE7B7] text-[#04241E] rounded-xl transition-all font-extrabold text-xs sm:text-sm shadow-lg shadow-black/25 min-h-[42px] self-start sm:self-auto active:scale-[0.98]"
            >
              <PlusCircle className="h-4 w-4 stroke-[2.5]" />
              <span>Add PG</span>
            </Link>
          </div>
        </div>
      </section>

      {/* 2. Search, Type Filter Tabs & View Toggle */}
      {pgs.length > 0 && (
        <div className="bg-white p-3 sm:p-4 rounded-2xl border border-[#E1EAF4] shadow-[0_2px_10px_rgba(16,42,86,0.04)] flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
          {/* Quick Type Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {filterTabs.map((tab) => {
              const active = typeFilter === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => setTypeFilter(tab.value)}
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

          {/* Search + Clear + Grid/List Toggle */}
          <div className="flex items-center gap-2">
            <div className="relative flex-1 lg:w-64 lg:flex-none">
              <Search className="w-4 h-4 text-[#7186A5] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search PG name, city, address..."
                className="w-full pl-9 pr-8 py-2 text-xs bg-[#F5F8FC] border border-[#E1EAF4] rounded-xl text-[#102A56] placeholder-[#7186A5] focus:outline-none focus:ring-2 focus:ring-[#0F8B83]/20 focus:border-[#0F8B83] min-h-[38px]"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-[#7186A5] hover:text-[#102A56] p-1 cursor-pointer"
                  aria-label="Clear search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {hasActiveFilters && (
              <button
                onClick={resetFilters}
                className="px-2.5 py-2 text-xs font-bold text-[#0F8B83] hover:underline shrink-0 cursor-pointer"
              >
                Reset
              </button>
            )}

            <div className="hidden sm:flex items-center p-0.5 rounded-xl bg-[#F5F8FC] border border-[#E1EAF4] shrink-0">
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
      )}

      {/* 3. Empty State / Filtered Empty / Grid & List Views */}
      {pgs.length === 0 ? (
        <div className="bg-white rounded-3xl border border-[#E1EAF4] shadow-[0_4px_20px_rgba(16,42,86,0.05)] overflow-hidden grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-5 relative min-h-[220px] sm:min-h-[260px]">
            <Image
              src="/images/pg-exterior-1.jpg"
              alt="Modern PG building exterior"
              fill
              sizes="(max-width: 1024px) 100vw, 42vw"
              className="object-cover"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t lg:bg-gradient-to-r from-[#04241E]/70 via-[#04241E]/20 to-transparent"
            />
          </div>
          <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-center">
            <h3 className="text-xl sm:text-2xl font-extrabold text-[#102A56] tracking-tight">
              No properties added yet
            </h3>
            <p className="text-xs sm:text-sm text-[#7186A5] mt-2 max-w-lg leading-relaxed">
              Add your first PG or hostel building to start configuring rooms, bed capacities,
              resident records, and monthly rent billing.
            </p>
            <div className="mt-6">
              <Link
                href="/owner/pgs/add"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-[#08756E] to-[#0F8B83] hover:from-[#065E58] hover:to-[#08756E] text-white rounded-xl transition-all font-bold text-xs sm:text-sm shadow-md shadow-[#0F8B83]/20 min-h-[44px]"
              >
                <PlusCircle className="h-4 w-4 stroke-[2.5]" />
                <span>Add Your First PG</span>
              </Link>
            </div>
          </div>
        </div>
      ) : filteredPgs.length === 0 ? (
        <div className="p-8 sm:p-10 border border-[#E1EAF4] rounded-2xl bg-white text-center">
          <p className="text-sm font-bold text-[#102A56] mb-1">
            No properties matched your search or filter.
          </p>
          <p className="text-xs text-[#7186A5] mb-4">
            Try clearing the search query or switching to the All tab.
          </p>
          <button
            onClick={resetFilters}
            className="px-4 py-2 bg-[#0F8B83] text-white rounded-xl text-xs font-bold hover:bg-[#08756E] transition-all min-h-[38px] cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : viewMode === "grid" ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {filteredPgs.map((pg, idx) => {
            const img = getPgImage(pg, idx);
            const typeStyle = getTypeStyle(pg.type);
            const locationText = pg.city
              ? `${pg.city}${pg.state ? `, ${pg.state}` : ""}`
              : pg.address || "Location not set";

            return (
              <div
                key={pg._id}
                className="bg-white rounded-2xl border border-[#E1EAF4] shadow-[0_2px_12px_rgba(16,42,86,0.05)] hover:shadow-[0_14px_30px_rgba(6,58,50,0.12)] hover:border-[#0F8B83]/35 transition-all duration-200 overflow-hidden flex flex-col group"
              >
                {/* Exterior Photo Header */}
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
                    className="absolute inset-0 bg-gradient-to-t from-[#04241E]/85 via-[#04241E]/20 to-[#04241E]/30"
                  />

                  {/* Top Overlay Pills */}
                  <div className="relative z-10 flex items-start justify-between gap-2 p-3">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/90 backdrop-blur-xs text-[10px] font-bold text-[#102A56] shadow-xs">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                      Active
                    </span>

                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full backdrop-blur-xs text-[10px] font-bold uppercase tracking-wider ${typeStyle.badgeOverlay}`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${typeStyle.dot}`} />
                      {typeStyle.label}
                    </span>
                  </div>

                  {/* Bottom Overlay PG Identity */}
                  <div className="absolute bottom-0 left-0 right-0 z-10 p-3.5">
                    <h3
                      className="text-lg font-extrabold text-white tracking-tight leading-tight drop-shadow-xs truncate"
                      title={pg.name}
                    >
                      {pg.name}
                    </h3>
                    <p className="text-[11px] font-medium text-[#CBE7DF] mt-0.5 flex items-center gap-1 truncate">
                      <MapPin className="w-3 h-3 text-[#34D399] shrink-0" />
                      <span className="truncate">{locationText}</span>
                    </p>
                  </div>
                </div>

                {/* Card Body */}
                <div className="p-4 flex-1 flex flex-col justify-between gap-3.5">
                  <div className="space-y-3">
                    {pg.address && (
                      <p className="text-[11.5px] text-[#7186A5] line-clamp-1 font-medium">
                        {pg.address}
                      </p>
                    )}

                    {/* Compact Metric Tiles */}
                    <div className="grid grid-cols-2 gap-2">
                      <div className="rounded-xl bg-[#F5F8FC] border border-[#E1EAF4] p-2.5">
                        <span className="text-[10px] font-semibold text-[#7186A5] uppercase tracking-wider block">
                          Rooms
                        </span>
                        <span className="text-base font-black text-[#102A56] tabular-nums">
                          {pg.totalRooms || 0}
                        </span>
                      </div>
                      <div className="rounded-xl bg-[#F5F8FC] border border-[#E1EAF4] p-2.5">
                        <span className="text-[10px] font-semibold text-[#7186A5] uppercase tracking-wider block">
                          Beds
                        </span>
                        <span className="text-base font-black text-[#102A56] tabular-nums">
                          {pg.totalBeds || 0}
                        </span>
                      </div>
                    </div>

                    {pg.rentRange && (
                      <div className="flex items-center justify-between text-xs px-0.5">
                        <span className="text-[#7186A5] font-semibold">Monthly Rent</span>
                        <span className="font-extrabold text-[#0F8B83] tabular-nums">
                          ₹{pg.rentRange}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Action Row */}
                  <div className="pt-3 border-t border-[#EFF4FA] flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 flex-1 min-w-0">
                      <Link
                        href={`/owner/rooms?pgId=${pg._id}`}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold text-white bg-gradient-to-r from-[#08756E] to-[#0F8B83] hover:from-[#065E58] hover:to-[#08756E] rounded-xl transition-all shadow-sm shadow-[#0F8B83]/20 flex-1 min-h-[40px] truncate"
                      >
                        <BedDouble className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">Manage Rooms</span>
                      </Link>

                      <Link
                        href={`/owner/pgs/${pg._id}`}
                        className="inline-flex items-center justify-center gap-1 px-2.5 py-2 text-xs font-semibold text-[#102A56] bg-[#F5F8FC] hover:bg-[#E8F7F5] hover:text-[#0F8B83] border border-[#E1EAF4] rounded-xl transition-all min-h-[40px] shrink-0"
                        title="View Details"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span className="hidden min-[380px]:inline">Details</span>
                      </Link>
                    </div>

                    <div className="flex items-center gap-0.5 shrink-0">
                      <Link
                        href={`/owner/pgs/${pg._id}/edit`}
                        className="p-2 text-[#7186A5] hover:text-sky-600 hover:bg-sky-50 rounded-xl transition-colors min-h-[40px] min-w-[38px] flex items-center justify-center"
                        title="Edit PG"
                        aria-label={`Edit ${pg.name}`}
                      >
                        <Edit className="h-4 w-4" />
                      </Link>

                      <button
                        onClick={() => handleDelete(pg._id, pg.name)}
                        disabled={deletingId === pg._id}
                        className="p-2 text-[#7186A5] hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors disabled:opacity-50 min-h-[40px] min-w-[38px] flex items-center justify-center cursor-pointer"
                        title="Delete PG"
                        aria-label={`Delete ${pg.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Compact List View with Exterior Thumbnails */
        <div className="bg-white rounded-2xl border border-[#E1EAF4] shadow-[0_2px_10px_rgba(16,42,86,0.04)] overflow-hidden divide-y divide-[#EFF4FA]">
          {filteredPgs.map((pg, idx) => {
            const img = getPgImage(pg, idx);
            const typeStyle = getTypeStyle(pg.type);
            const locationText = pg.city
              ? `${pg.city}${pg.state ? `, ${pg.state}` : ""}`
              : pg.address || "Location not set";

            return (
              <div
                key={pg._id}
                className="flex items-center gap-4 p-3.5 hover:bg-[#F8FBFD] transition-colors"
              >
                <div className="relative w-24 h-16 rounded-xl overflow-hidden shrink-0 bg-[#063A32] border border-[#E1EAF4]">
                  <Image
                    src={img.src}
                    alt={img.alt}
                    fill
                    sizes="96px"
                    className="object-cover"
                  />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-extrabold text-[#102A56] truncate">
                      {pg.name}
                    </h3>
                    <span
                      className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${typeStyle.badgeLight}`}
                    >
                      {typeStyle.label}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#7186A5] font-medium mt-0.5 flex items-center gap-1 truncate">
                    <MapPin className="w-3 h-3 text-[#0F8B83] shrink-0" />
                    <span className="truncate">{locationText}</span>
                  </p>
                </div>

                <div className="hidden md:flex items-center gap-5 shrink-0 text-right tabular-nums">
                  <div>
                    <p className="text-sm font-extrabold text-[#102A56]">{pg.totalRooms || 0}</p>
                    <p className="text-[10px] text-[#7186A5] font-medium">Rooms</p>
                  </div>
                  <div>
                    <p className="text-sm font-extrabold text-[#102A56]">{pg.totalBeds || 0}</p>
                    <p className="text-[10px] text-[#7186A5] font-medium">Beds</p>
                  </div>
                  {pg.rentRange && (
                    <div className="w-24">
                      <p className="text-xs font-extrabold text-[#0F8B83]">₹{pg.rentRange}</p>
                      <p className="text-[10px] text-[#7186A5] font-medium">Rent</p>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <Link
                    href={`/owner/rooms?pgId=${pg._id}`}
                    className="inline-flex items-center gap-1 px-3 h-9 rounded-xl text-xs font-bold text-white bg-[#0F8B83] hover:bg-[#08756E] transition-colors"
                  >
                    <BedDouble className="w-3.5 h-3.5" />
                    <span>Rooms</span>
                  </Link>
                  <Link
                    href={`/owner/pgs/${pg._id}`}
                    className="inline-flex items-center justify-center w-9 h-9 rounded-xl text-[#102A56] bg-[#F5F8FC] hover:bg-[#E8F7F5] hover:text-[#0F8B83] border border-[#E1EAF4] transition-colors"
                    title="View Details"
                    aria-label={`View details for ${pg.name}`}
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </Link>
                  <Link
                    href={`/owner/pgs/${pg._id}/edit`}
                    className="inline-flex items-center justify-center w-9 h-9 rounded-xl text-[#7186A5] hover:text-sky-600 hover:bg-sky-50 transition-colors"
                    title="Edit PG"
                    aria-label={`Edit ${pg.name}`}
                  >
                    <Edit className="w-3.5 h-3.5" />
                  </Link>
                  <button
                    onClick={() => handleDelete(pg._id, pg.name)}
                    disabled={deletingId === pg._id}
                    className="inline-flex items-center justify-center w-9 h-9 rounded-xl text-[#7186A5] hover:text-rose-600 hover:bg-rose-50 transition-colors disabled:opacity-50 cursor-pointer"
                    title="Delete PG"
                    aria-label={`Delete ${pg.name}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
