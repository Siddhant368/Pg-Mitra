"use client";

import React, { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import {
  BedDouble,
  Building2,
  CreditCard,
  LayoutDashboard,
  LogOut,
  MapPin,
  Pin,
  PinOff,
  Plus,
  Settings,
  UserPlus,
  UsersRound,
  Wallet,
  X,
  type LucideIcon,
} from "lucide-react";
import { fetchApi } from "@/lib/api";

interface UserProfile {
  name: string;
  email: string;
  role?: string;
}

interface OwnerSidebarProps {
  user: UserProfile | null;
  logout: () => void | Promise<void>;
  isMobileOpen?: boolean;
  onCloseMobile?: () => void;
}

interface NavItemConfig {
  name: string;
  href: string;
  icon: LucideIcon;
  badgeKey?: "pgs" | "students" | "payments";
}

interface NavGroupConfig {
  label: string;
  items: NavItemConfig[];
}

export const navItems: { name: string; href: string; icon: LucideIcon }[] = [
  { name: "Overview", href: "/owner/dashboard", icon: LayoutDashboard },
  { name: "PGs / Hostels", href: "/owner/pgs", icon: Building2 },
  { name: "Rooms", href: "/owner/rooms", icon: BedDouble },
  { name: "Students", href: "/owner/students", icon: UsersRound },
  { name: "Payments", href: "/owner/payments", icon: CreditCard },
  { name: "Settings", href: "/owner/settings", icon: Settings },
];

const NAV_GROUPS: NavGroupConfig[] = [
  {
    label: "Workspace",
    items: [
      { name: "Dashboard", href: "/owner/dashboard", icon: LayoutDashboard },
    ],
  },
  {
    label: "Property",
    items: [
      { name: "PGs / Hostels", href: "/owner/pgs", icon: Building2, badgeKey: "pgs" },
      { name: "Rooms", href: "/owner/rooms", icon: BedDouble },
      { name: "Students", href: "/owner/students", icon: UsersRound, badgeKey: "students" },
    ],
  },
  {
    label: "Finance",
    items: [
      { name: "Payments", href: "/owner/payments", icon: CreditCard, badgeKey: "payments" },
    ],
  },
  {
    label: "System",
    items: [
      { name: "Settings", href: "/owner/settings", icon: Settings },
    ],
  },
];

const QUICK_ACTIONS = [
  { label: "Add PG", href: "/owner/pgs/add", icon: Plus },
  { label: "Add Room", href: "/owner/rooms", icon: BedDouble },
  { label: "Students", href: "/owner/students", icon: UserPlus },
  { label: "Record Pay", href: "/owner/payments", icon: Wallet },
];

const STORAGE_KEY = "pgmitra_sidebar_pinned";

const sidebarListeners = new Set<() => void>();

function subscribeSidebar(callback: () => void) {
  sidebarListeners.add(callback);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) callback();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    sidebarListeners.delete(callback);
    window.removeEventListener("storage", onStorage);
  };
}

function getSidebarSnapshot(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

function getSidebarServerSnapshot(): boolean {
  return false;
}

function writeSidebarPinned(next: boolean) {
  try {
    localStorage.setItem(STORAGE_KEY, next ? "1" : "0");
  } catch {}
  sidebarListeners.forEach((fn) => fn());
}

interface WorkspaceMeta {
  primaryPgName: string;
  primaryPgCity: string;
  pgCount: number;
  activeStudents: number;
  unpaidBills: number;
  overdueBills: number;
}

function getInitials(name?: string): string {
  if (!name) return "O";
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("");
}

function formatRole(role?: string): string {
  if (role === "SUPER_ADMIN") return "Super Admin";
  return "PG Owner";
}

export default function OwnerSidebar({
  user,
  logout,
  isMobileOpen = false,
  onCloseMobile,
}: OwnerSidebarProps) {
  const pathname = usePathname();
  const pinned = useSyncExternalStore(
    subscribeSidebar,
    getSidebarSnapshot,
    getSidebarServerSnapshot
  );
  const [hovered, setHovered] = useState(false);
  const leaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [meta, setMeta] = useState<WorkspaceMeta>({
    primaryPgName: "",
    primaryPgCity: "",
    pgCount: 0,
    activeStudents: 0,
    unpaidBills: 0,
    overdueBills: 0,
  });

  const isDesktopOpen = pinned || hovered;

  const clearLeaveTimer = () => {
    if (leaveTimerRef.current) {
      clearTimeout(leaveTimerRef.current);
      leaveTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearLeaveTimer();
  }, []);

  const handleDesktopMouseEnter = () => {
    clearLeaveTimer();
    setHovered(true);
  };

  const handleDesktopMouseLeave = () => {
    clearLeaveTimer();
    leaveTimerRef.current = setTimeout(() => {
      setHovered(false);
      setConfirmLogout(false);
    }, 100);
  };

  const handleDesktopFocus = () => {
    clearLeaveTimer();
    setHovered(true);
  };

  const handleDesktopBlur = (e: React.FocusEvent<HTMLElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
      clearLeaveTimer();
      setHovered(false);
      setConfirmLogout(false);
    }
  };

  const handleCloseMobile = useCallback(() => {
    setConfirmLogout(false);
    onCloseMobile?.();
  }, [onCloseMobile]);

  useEffect(() => {
    if (!isMobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleCloseMobile();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isMobileOpen, handleCloseMobile]);

  // Fetch real live workspace data & counts (zero hardcoded numbers)
  useEffect(() => {
    let active = true;
    const loadMeta = async () => {
      try {
        const cachedPgsRaw = sessionStorage.getItem("cached_owner_pgs");
        const cachedStudentsRaw = sessionStorage.getItem(
          "cached_active_students_count"
        );
        if (cachedPgsRaw) {
          const parsed = JSON.parse(cachedPgsRaw);
          if (Array.isArray(parsed) && parsed.length > 0 && active) {
            setMeta((prev) => ({
              ...prev,
              primaryPgName: String(parsed[0]?.name || ""),
              primaryPgCity: String(parsed[0]?.city || ""),
              pgCount: parsed.length,
            }));
          }
        }
        if (cachedStudentsRaw && active) {
          setMeta((prev) => ({
            ...prev,
            activeStudents: Number(cachedStudentsRaw) || 0,
          }));
        }
      } catch {}

      const [pgsRes, stuRes, payRes] = await Promise.allSettled([
        fetchApi("/owner/pgs"),
        fetchApi("/owner/students/stats"),
        fetchApi("/payments/dashboard/summary"),
      ]);

      if (!active) return;

      setMeta((prev) => {
        const next = { ...prev };
        if (pgsRes.status === "fulfilled" && Array.isArray(pgsRes.value)) {
          next.pgCount = pgsRes.value.length;
          next.primaryPgName = String(pgsRes.value[0]?.name || "");
          next.primaryPgCity = String(pgsRes.value[0]?.city || "");
        }
        if (
          stuRes.status === "fulfilled" &&
          stuRes.value &&
          typeof stuRes.value.activeStudents === "number"
        ) {
          next.activeStudents = stuRes.value.activeStudents;
        }
        if (payRes.status === "fulfilled" && payRes.value?.data) {
          const d = payRes.value.data;
          next.unpaidBills =
            Number(d.unpaidResidents || 0) +
            Number(d.partiallyPaidResidents || 0);
          next.overdueBills = Number(d.overdueResidents || 0);
        }
        return next;
      });
    };

    loadMeta();
    return () => {
      active = false;
    };
  }, [pathname]);

  const togglePinned = () => {
    clearLeaveTimer();
    setConfirmLogout(false);
    const nextPinned = !pinned;
    writeSidebarPinned(nextPinned);
    if (!nextPinned) setHovered(false);
  };

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await logout();
    } finally {
      setLoggingOut(false);
    }
  };

  const getBadge = (
    key?: NavItemConfig["badgeKey"]
  ): { count: number; cls: string; title: string } | null => {
    if (key === "pgs" && meta.pgCount > 0) {
      return {
        count: meta.pgCount,
        cls: "bg-white/10 text-[#D7F0E9] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.12)]",
        title: `${meta.pgCount} PG properties`,
      };
    }
    if (key === "students" && meta.activeStudents > 0) {
      return {
        count: meta.activeStudents,
        cls: "bg-[#34D399]/18 text-[#6EE7B7] shadow-[inset_0_0_0_1px_rgba(52,211,153,0.28)]",
        title: `${meta.activeStudents} active residents`,
      };
    }
    if (key === "payments") {
      if (meta.overdueBills > 0) {
        return {
          count: meta.overdueBills,
          cls: "bg-rose-500/22 text-rose-200 shadow-[inset_0_0_0_1px_rgba(251,113,133,0.35)]",
          title: `${meta.overdueBills} overdue bills`,
        };
      }
      if (meta.unpaidBills > 0) {
        return {
          count: meta.unpaidBills,
          cls: "bg-amber-400/18 text-amber-200 shadow-[inset_0_0_0_1px_rgba(252,211,77,0.3)]",
          title: `${meta.unpaidBills} unpaid or partial bills`,
        };
      }
    }
    return null;
  };

  const isRouteActive = (href: string) =>
    href === "/owner/dashboard"
      ? pathname === href
      : pathname === href || pathname.startsWith(`${href}/`);

  /**
   * Fixed-geometry sidebar body:
   * Icons, logo, photo card, nav items, and avatar NEVER move vertically or
   * wrap text while the sidebar glides smoothly between 78px and 268px.
   */
  const renderSidebarBody = (expanded: boolean, isDrawer: boolean) => (
    <div
      className={`relative flex flex-col h-full w-full overflow-hidden bg-gradient-to-b from-[#04241E] via-[#063A32] to-[#084C42] text-white select-none rounded-r-[24px] ${
        isDrawer
          ? "shadow-[12px_0_40px_rgba(4,36,30,0.45)]"
          : "shadow-[8px_0_32px_rgba(4,36,30,0.20)]"
      }`}
    >
      {/* Subtle Ambient Room Backdrop Texture */}
      <Image
        src="/images/login_image.png"
        alt=""
        fill
        sizes="290px"
        priority
        className="object-cover object-[75%_50%] opacity-[0.08] pointer-events-none select-none"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-[#04241E]/80 via-[#052E26]/65 to-[#04241E]/90 pointer-events-none"
      />
      {/* Luminous Right-Edge Hairline */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-6 bottom-6 right-0 w-px bg-gradient-to-b from-transparent via-[#34D399]/50 to-transparent z-20"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20 rounded-r-[24px] shadow-[inset_-1px_0_0_rgba(255,255,255,0.08),inset_0_1px_0_rgba(255,255,255,0.08)]"
      />

      {/* 1. Brand Header (Fixed h-16; logo locked at x=21px center of 78px rail) */}
      <div className="relative z-10 h-16 flex items-center justify-between pl-[21px] pr-3.5 shrink-0">
        <Link
          href="/owner/dashboard"
          onClick={isDrawer ? handleCloseMobile : undefined}
          className="flex items-center gap-3 min-w-0 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399]/60 rounded-xl"
        >
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#0F8B83] to-[#34D399] flex items-center justify-center text-[#04241E] shrink-0 shadow-lg shadow-black/25 transition-transform duration-200 group-hover:scale-105">
            <Building2 className="w-4.5 h-4.5 stroke-[2.2]" />
          </div>
          <div
            className={`flex flex-col whitespace-nowrap transition-opacity duration-200 ${
              expanded ? "opacity-100 delay-75" : "opacity-0 pointer-events-none"
            }`}
          >
            <span className="text-[17px] font-extrabold tracking-tight leading-none">
              <span className="text-white">PG</span>
              <span className="text-[#34D399]">Mitra</span>
            </span>
            <span className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-[#A7F3D0]/85 mt-1">
              Owner Workspace
            </span>
          </div>
        </Link>

        {isDrawer ? (
          <button
            type="button"
            onClick={handleCloseMobile}
            className="w-9 h-9 rounded-xl flex items-center justify-center text-[#CBE7DF] hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
            aria-label="Close navigation menu"
          >
            <X className="w-5 h-5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={togglePinned}
            tabIndex={expanded ? 0 : -1}
            className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all duration-200 cursor-pointer shrink-0 ${
              expanded ? "opacity-100 delay-75" : "opacity-0 pointer-events-none"
            } ${
              pinned
                ? "bg-[#34D399]/20 text-[#34D399] shadow-[inset_0_0_0_1px_rgba(52,211,153,0.35)]"
                : "text-[#9FD5C7] hover:text-white hover:bg-white/10"
            }`}
            title={pinned ? "Unpin (hover to expand)" : "Pin sidebar open"}
            aria-label={pinned ? "Unpin sidebar" : "Pin sidebar open"}
            aria-pressed={pinned}
          >
            {pinned ? <PinOff className="w-3.5 h-3.5" /> : <Pin className="w-3.5 h-3.5" />}
          </button>
        )}
      </div>

      {/* Header Gradient Divider */}
      <div
        aria-hidden="true"
        className="relative z-10 mx-4 h-px bg-gradient-to-r from-transparent via-[#34D399]/30 to-transparent shrink-0"
      />

      {/* 2. Featured Workspace Photo Card (FIXED height h-[72px] — zero vertical shift!) */}
      <div className="relative z-10 px-3 pt-3 shrink-0">
        <div className="p-[1px] rounded-2xl bg-gradient-to-br from-[#34D399]/55 via-white/15 to-[#0F8B83]/30 shadow-[0_8px_20px_rgba(0,0,0,0.28)]">
          <Link
            href="/owner/pgs"
            onClick={isDrawer ? handleCloseMobile : undefined}
            className="relative block h-[64px] rounded-[15px] overflow-hidden group"
          >
            <Image
              src="/images/login_image.png"
              alt="PG Mitra workspace preview"
              fill
              sizes="240px"
              priority
              className="object-cover object-[72%_45%] transition-transform duration-500 ease-out group-hover:scale-105"
            />
            <div
              aria-hidden="true"
              className={`absolute inset-0 transition-opacity duration-200 ${
                expanded
                  ? "bg-gradient-to-r from-[#04241E]/95 via-[#052E26]/72 to-[#04241E]/25 opacity-100"
                  : "bg-[#04241E]/25 opacity-100"
              }`}
            />

            {/* Text fades smoothly without changing card height */}
            <div
              className={`relative z-10 flex flex-col justify-between h-full px-3 py-2 w-[240px] transition-opacity duration-200 ${
                expanded ? "opacity-100 delay-75" : "opacity-0 pointer-events-none"
              }`}
            >
              <div className="flex items-center justify-between gap-2 whitespace-nowrap">
                <span className="inline-flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-[0.1em] text-[#A7F3D0]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#34D399] shadow-[0_0_8px_#34D399]" />
                  Active Workspace
                </span>
                {meta.pgCount > 0 && (
                  <span className="text-[9.5px] font-bold text-[#A7F3D0] bg-[#04241E]/65 shadow-[inset_0_0_0_1px_rgba(52,211,153,0.3)] px-1.5 py-0.5 rounded-md leading-none">
                    {meta.pgCount} PG{meta.pgCount === 1 ? "" : "s"}
                  </span>
                )}
              </div>

              <div className="whitespace-nowrap overflow-hidden">
                <p className="text-[12.5px] font-bold text-white truncate leading-tight">
                  {meta.primaryPgName || "My Properties"}
                </p>
                <p className="text-[10px] text-[#CBE7DF] mt-0.5 flex items-center gap-1 truncate leading-tight">
                  <MapPin className="w-2.5 h-2.5 text-[#34D399] shrink-0" />
                  <span className="truncate">
                    {meta.primaryPgCity ||
                      (meta.pgCount === 0
                        ? "Add your first PG"
                        : "Live workspace")}
                  </span>
                </p>
              </div>
            </div>
          </Link>
        </div>
      </div>

      {/* 3. Navigation (FIXED vertical rhythm, icons locked at exact x=30px!) */}
      <nav
        aria-label="Primary navigation"
        className="relative z-10 flex-1 overflow-y-auto overflow-x-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden py-3 px-3 space-y-2.5"
      >
        {NAV_GROUPS.map((group) => (
          <div key={group.label} className="space-y-1">
            {/* Fixed-height group label row (fades into thin divider when collapsed) */}
            <div className="relative h-4 flex items-center px-[18px]">
              <p
                className={`text-[9.5px] font-bold uppercase tracking-[0.12em] text-[#7EB9AC] whitespace-nowrap transition-opacity duration-200 ${
                  expanded ? "opacity-100 delay-75" : "opacity-0"
                }`}
              >
                {group.label}
              </p>
              <div
                aria-hidden="true"
                className={`absolute left-2.5 right-2.5 h-px bg-gradient-to-r from-transparent via-white/15 to-transparent transition-opacity duration-200 ${
                  expanded ? "opacity-0" : "opacity-100"
                }`}
              />
            </div>

            {group.items.map((item) => {
              const Icon = item.icon;
              const active = isRouteActive(item.href);
              const badge = getBadge(item.badgeKey);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={isDrawer ? handleCloseMobile : undefined}
                  aria-current={active ? "page" : undefined}
                  className={`relative group flex items-center h-[38px] pl-[18px] pr-2.5 rounded-xl overflow-hidden transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399]/60 ${
                    active
                      ? "bg-gradient-to-r from-[#34D399]/24 via-[#34D399]/10 to-transparent text-white font-semibold shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]"
                      : "text-[#CBE7DF] hover:bg-white/[0.07] hover:text-white font-medium"
                  }`}
                >
                  {/* Glowing Left Active Indicator */}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r-full bg-[#34D399] shadow-[0_0_8px_#34D399]"
                    />
                  )}

                  {/* Icon stays 100% motionless at x=30px */}
                  <Icon
                    className={`w-[18px] h-[18px] shrink-0 transition-colors duration-150 ${
                      active
                        ? "text-[#34D399]"
                        : "text-[#7CC2B2] group-hover:text-[#A7F3D0]"
                    }`}
                  />

                  {/* Collapsed dot on Payments icon */}
                  {!expanded && badge && item.badgeKey === "payments" && (
                    <span
                      className={`absolute top-1.5 left-[34px] w-2 h-2 rounded-full ring-2 ring-[#052E26] ${
                        meta.overdueBills > 0 ? "bg-rose-400" : "bg-amber-300"
                      }`}
                    />
                  )}

                  {/* Label + Badge fade smoothly without wrapping */}
                  <div
                    className={`flex items-center justify-between flex-1 min-w-0 ml-3 gap-2 whitespace-nowrap transition-opacity duration-200 ${
                      expanded ? "opacity-100 delay-75" : "opacity-0 pointer-events-none"
                    }`}
                  >
                    <span className="text-[13px] truncate">{item.name}</span>
                    {badge && (
                      <span
                        title={badge.title}
                        className={`px-1.5 py-0.5 rounded-full text-[9.5px] font-bold leading-none tabular-nums shrink-0 ${badge.cls}`}
                      >
                        {badge.count}
                      </span>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        ))}

        {/* 4. Quick Actions (FIXED vertical slot, fades smoothly) */}
        <div className="pt-1 space-y-1.5">
          <div className="relative h-4 flex items-center px-[18px]">
            <p
              className={`text-[9.5px] font-bold uppercase tracking-[0.12em] text-[#7EB9AC] whitespace-nowrap transition-opacity duration-200 ${
                expanded ? "opacity-100 delay-75" : "opacity-0"
              }`}
            >
              Quick Actions
            </p>
            <div
              aria-hidden="true"
              className={`absolute left-2.5 right-2.5 h-px bg-gradient-to-r from-transparent via-white/15 to-transparent transition-opacity duration-200 ${
                expanded ? "opacity-0" : "opacity-100"
              }`}
            />
          </div>

          <div
            className={`grid grid-cols-2 gap-1.5 transition-opacity duration-200 w-[244px] ${
              expanded ? "opacity-100 delay-75" : "opacity-0 pointer-events-none"
            }`}
          >
            {QUICK_ACTIONS.map(({ label, href, icon: Icon }) => (
              <Link
                key={label}
                href={href}
                onClick={isDrawer ? handleCloseMobile : undefined}
                tabIndex={expanded ? 0 : -1}
                className="flex items-center gap-1.5 px-2.5 h-8 rounded-xl bg-white/[0.05] shadow-[inset_0_1px_0_rgba(255,255,255,0.09),inset_0_0_0_1px_rgba(255,255,255,0.07)] hover:bg-gradient-to-br hover:from-[#34D399]/20 hover:to-[#0F8B83]/10 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.16),inset_0_0_0_1px_rgba(52,211,153,0.38)] text-[11px] font-semibold text-[#E8F7F3] hover:text-white whitespace-nowrap transition-all active:scale-[0.98]"
              >
                <Icon className="w-3.5 h-3.5 text-[#34D399] shrink-0" />
                <span>{label}</span>
              </Link>
            ))}
          </div>
        </div>
      </nav>

      {/* Footer Gradient Divider */}
      <div
        aria-hidden="true"
        className="relative z-10 mx-4 h-px bg-gradient-to-r from-transparent via-[#34D399]/28 to-transparent shrink-0"
      />

      {/* 5. Bottom Profile & Logout (Fixed geometry — avatar locked at x=21px!) */}
      <div className="relative z-10 py-3 bg-[#04241E]/45 backdrop-blur-xs shrink-0 space-y-2">
        {/* Profile Row */}
        <div className="flex items-center gap-2.5 pl-[21px] pr-3 h-10">
          <Link
            href="/owner/settings"
            onClick={isDrawer ? handleCloseMobile : undefined}
            className="relative shrink-0"
            aria-label="Open settings"
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#0F8B83] to-[#34D399] text-[#04241E] flex items-center justify-center text-xs font-extrabold shadow-xs hover:opacity-90 transition-opacity">
              {getInitials(user?.name)}
            </div>
            <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#34D399] ring-2 ring-[#052E26]" />
          </Link>

          <div
            className={`flex items-center justify-between flex-1 min-w-0 gap-2 whitespace-nowrap transition-opacity duration-200 ${
              expanded ? "opacity-100 delay-75" : "opacity-0 pointer-events-none"
            }`}
          >
            <div className="min-w-0">
              <p className="text-xs font-bold text-white truncate leading-tight">
                {user?.name || "Owner"}
              </p>
              <p className="text-[10px] font-semibold text-[#6EE7B7] truncate mt-0.5 leading-none">
                {formatRole(user?.role)}
              </p>
            </div>
            <Link
              href="/owner/settings"
              onClick={isDrawer ? handleCloseMobile : undefined}
              tabIndex={expanded ? 0 : -1}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-[#9FD5C7] hover:text-white hover:bg-white/10 transition-colors shrink-0"
              title="Settings"
              aria-label="Open settings"
            >
              <Settings className="w-4 h-4" />
            </Link>
          </div>
        </div>

        {/* Logout Row */}
        {expanded && confirmLogout ? (
          <div className="mx-3 rounded-xl shadow-[inset_0_0_0_1px_rgba(251,113,133,0.3)] bg-rose-950/60 p-2 space-y-1.5">
            <p className="text-[11px] font-semibold text-rose-100 text-center whitespace-nowrap">
              Sign out of PG Mitra?
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => setConfirmLogout(false)}
                disabled={loggingOut}
                className="h-7 rounded-lg shadow-[inset_0_0_0_1px_rgba(255,255,255,0.14)] bg-white/10 text-[11px] font-semibold text-white hover:bg-white/20 cursor-pointer disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                aria-busy={loggingOut}
                className="h-7 rounded-lg bg-rose-600 hover:bg-rose-500 text-[11px] font-bold text-white cursor-pointer disabled:opacity-70"
              >
                {loggingOut ? "Signing out..." : "Logout"}
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={expanded ? () => setConfirmLogout(true) : handleLogout}
            disabled={loggingOut}
            aria-busy={loggingOut}
            aria-label="Logout"
            className="flex items-center w-full h-9 pl-[30px] pr-3 text-rose-200 hover:bg-rose-500/20 hover:text-rose-100 transition-colors cursor-pointer disabled:opacity-60 overflow-hidden"
          >
            <LogOut className="w-[18px] h-[18px] shrink-0" />
            <span
              className={`ml-3 text-xs font-semibold whitespace-nowrap transition-opacity duration-200 ${
                expanded ? "opacity-100 delay-75" : "opacity-0 pointer-events-none"
              }`}
            >
              Logout
            </span>
          </button>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Hover-to-Expand Sidebar (with optional Pin lock) */}
      <div
        className={`hidden md:block shrink-0 h-dvh sticky top-0 z-40 transition-[width] duration-250 ease-out ${
          pinned ? "w-[268px]" : "w-[78px]"
        }`}
      >
        <aside
          aria-label="Admin sidebar navigation"
          onMouseEnter={handleDesktopMouseEnter}
          onMouseLeave={handleDesktopMouseLeave}
          onFocus={handleDesktopFocus}
          onBlur={handleDesktopBlur}
          className={`absolute left-0 top-0 bottom-0 h-dvh flex flex-col transition-[width,box-shadow] duration-250 ease-out rounded-r-[24px] ${
            isDesktopOpen
              ? pinned
                ? "w-[268px]"
                : "w-[268px] shadow-[18px_0_48px_rgba(4,36,30,0.34)]"
              : "w-[78px]"
          }`}
        >
          {renderSidebarBody(isDesktopOpen, false)}
        </aside>
      </div>

      {/* Mobile Drawer Backdrop */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 bg-[#04241E]/55 backdrop-blur-xs z-[45] md:hidden animate-in fade-in duration-200"
          onClick={handleCloseMobile}
        />
      )}

      {/* Mobile Slide-In Navigation Drawer */}
      <aside
        aria-label="Mobile navigation menu"
        aria-hidden={!isMobileOpen}
        className={`fixed top-0 bottom-0 left-0 w-[min(290px,85vw)] h-dvh bg-[#04241E] rounded-r-[24px] z-50 flex flex-col md:hidden transform transition-[transform,visibility] duration-300 ease-out shadow-2xl pb-[env(safe-area-inset-bottom,0px)] ${
          isMobileOpen
            ? "translate-x-0 visible pointer-events-auto"
            : "-translate-x-full invisible pointer-events-none"
        }`}
      >
        {renderSidebarBody(true, true)}
      </aside>
    </>
  );
}
