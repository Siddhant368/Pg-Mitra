"use client";

import React, { useCallback, useEffect, useState, useSyncExternalStore } from "react";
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
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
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
  { name: "Complaints", href: "/owner/complaints", icon: MessageSquare },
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
      { name: "Complaints", href: "/owner/complaints", icon: MessageSquare },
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

const STORAGE_KEY = "pgmitra_sidebar_collapsed";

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

function writeSidebarCollapsed(next: boolean) {
  try {
    localStorage.setItem(STORAGE_KEY, next ? "1" : "0");
  } catch {}
  sidebarListeners.forEach((fn) => fn());
}

interface FloatingTooltip {
  label: string;
  top: number;
  left: number;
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
  const collapsed = useSyncExternalStore(
    subscribeSidebar,
    getSidebarSnapshot,
    getSidebarServerSnapshot
  );
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [floatingTooltip, setFloatingTooltip] = useState<FloatingTooltip | null>(null);
  const [meta, setMeta] = useState<WorkspaceMeta>({
    primaryPgName: "",
    primaryPgCity: "",
    pgCount: 0,
    activeStudents: 0,
    unpaidBills: 0,
    overdueBills: 0,
  });

  const handleCloseMobile = useCallback(() => {
    setConfirmLogout(false);
    setFloatingTooltip(null);
    onCloseMobile?.();
  }, [onCloseMobile]);

  const showTooltip = (
    e: React.MouseEvent<HTMLElement> | React.FocusEvent<HTMLElement>,
    label: string,
    isCollapsedView: boolean
  ) => {
    if (!isCollapsedView) return;
    const rect = e.currentTarget.getBoundingClientRect();
    setFloatingTooltip({
      label,
      top: rect.top + rect.height / 2,
      left: rect.right + 10,
    });
  };

  const hideTooltip = () => setFloatingTooltip(null);

  // Close mobile drawer on Escape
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
      // Seed immediately from cached session values if available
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

  const toggleCollapsed = () => {
    setConfirmLogout(false);
    setFloatingTooltip(null);
    writeSidebarCollapsed(!collapsed);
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

  const renderSidebarBody = (isCollapsedView: boolean, isDrawer: boolean) => (
    <div
      className={`relative flex flex-col h-full overflow-hidden bg-gradient-to-b from-[#04241E] via-[#063A32] to-[#084C42] text-white select-none ${
        isDrawer
          ? "rounded-r-[24px] shadow-[12px_0_40px_rgba(4,36,30,0.45)]"
          : "md:rounded-r-[24px] shadow-[8px_0_32px_rgba(4,36,30,0.2)]"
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
      {/* Luminous Right-Edge Hairline Accent */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-6 bottom-6 right-0 w-px bg-gradient-to-b from-transparent via-[#34D399]/50 to-transparent z-20"
      />
      {/* Subtle Inner Edge Highlight */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 z-20 shadow-[inset_-1px_0_0_rgba(255,255,255,0.08),inset_0_1px_0_rgba(255,255,255,0.08)] ${
          isDrawer ? "rounded-r-[24px]" : "md:rounded-r-[24px]"
        }`}
      />

      {/* 1. Brand Header + Collapse Toggle */}
      <div
        className={`relative z-10 h-14 flex items-center shrink-0 ${
          isCollapsedView ? "justify-center px-2" : "justify-between px-4"
        }`}
      >
        <Link
          href="/owner/dashboard"
          onClick={isDrawer ? handleCloseMobile : undefined}
          onMouseEnter={(e) => showTooltip(e, "PG Mitra Dashboard", isCollapsedView)}
          onMouseLeave={hideTooltip}
          onFocus={(e) => showTooltip(e, "PG Mitra Dashboard", isCollapsedView)}
          onBlur={hideTooltip}
          className={`flex items-center gap-2.5 group min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399]/60 rounded-xl ${
            isCollapsedView ? "justify-center" : ""
          }`}
          aria-label={isCollapsedView ? "PG Mitra Dashboard" : undefined}
        >
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#0F8B83] to-[#34D399] flex items-center justify-center text-[#04241E] shrink-0 shadow-lg shadow-black/25 transition-transform duration-200 group-hover:scale-105">
            <Building2 className="w-4.5 h-4.5 stroke-[2.2]" />
          </div>
          {!isCollapsedView && (
            <div className="flex flex-col min-w-0">
              <span className="text-[17px] font-extrabold tracking-tight leading-none">
                <span className="text-white">PG</span>
                <span className="text-[#34D399]">Mitra</span>
              </span>
              <span className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-[#A7F3D0]/85 mt-1">
                Owner Workspace
              </span>
            </div>
          )}
        </Link>

        {isDrawer ? (
          <button
            type="button"
            onClick={handleCloseMobile}
            className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-[#CBE7DF] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Close navigation menu"
          >
            <X className="w-5 h-5" />
          </button>
        ) : (
          !isCollapsedView && (
            <button
              type="button"
              onClick={toggleCollapsed}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-[#9FD5C7] hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
              title="Collapse sidebar"
              aria-label="Collapse sidebar"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          )
        )}
      </div>

      {/* Soft Gradient Header Divider */}
      <div
        aria-hidden="true"
        className="relative z-10 mx-4 h-px bg-gradient-to-r from-transparent via-[#34D399]/30 to-transparent shrink-0"
      />

      {/* Expand Toggle when Collapsed */}
      {isCollapsedView && !isDrawer && (
        <div className="relative z-10 flex justify-center pt-2.5">
          <button
            type="button"
            onClick={toggleCollapsed}
            onMouseEnter={(e) => showTooltip(e, "Expand sidebar", true)}
            onMouseLeave={hideTooltip}
            onFocus={(e) => showTooltip(e, "Expand sidebar", true)}
            onBlur={hideTooltip}
            className="w-9 h-9 rounded-xl bg-white/[0.06] shadow-[inset_0_1px_0_rgba(255,255,255,0.14),inset_0_0_0_1px_rgba(255,255,255,0.1)] flex items-center justify-center text-[#CBE7DF] hover:text-[#34D399] hover:bg-[#34D399]/15 hover:shadow-[inset_0_0_0_1px_rgba(52,211,153,0.45)] transition-all cursor-pointer"
            aria-label="Expand sidebar"
          >
            <PanelLeftOpen className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 2. Featured Workspace Identity Card with Gradient-Border Frame */}
      {!isCollapsedView ? (
        <div className="relative z-10 px-3 pt-2.5 shrink-0">
          <div className="p-[1px] rounded-2xl bg-gradient-to-br from-[#34D399]/55 via-white/15 to-[#0F8B83]/30 shadow-[0_10px_24px_rgba(0,0,0,0.3)] hover:from-[#34D399]/80 hover:to-[#34D399]/35 transition-all">
            <Link
              href="/owner/pgs"
              onClick={isDrawer ? handleCloseMobile : undefined}
              className="relative block h-[72px] rounded-[15px] overflow-hidden group"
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
                className="absolute inset-0 bg-gradient-to-r from-[#04241E]/95 via-[#052E26]/72 to-[#04241E]/25"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#04241E]/85 via-transparent to-transparent"
              />

              <div className="relative z-10 flex flex-col justify-between h-full px-3 py-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-[0.1em] text-[#A7F3D0]">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#34D399] shadow-[0_0_8px_#34D399]" />
                    Active Workspace
                  </span>
                  {meta.pgCount > 0 && (
                    <span className="text-[9.5px] font-bold text-[#A7F3D0] bg-[#04241E]/65 backdrop-blur-xs shadow-[inset_0_0_0_1px_rgba(52,211,153,0.3)] px-1.5 py-0.5 rounded-md shrink-0 leading-none">
                      {meta.pgCount} PG{meta.pgCount === 1 ? "" : "s"}
                    </span>
                  )}
                </div>

                <div className="min-w-0">
                  <p className="text-[12.5px] font-bold text-white truncate drop-shadow-xs leading-tight">
                    {meta.primaryPgName || "My Properties"}
                  </p>
                  <p className="text-[10px] text-[#CBE7DF] mt-0.5 flex items-center gap-1 truncate leading-tight">
                    <MapPin className="w-2.5 h-2.5 text-[#34D399] shrink-0" />
                    <span className="truncate">
                      {meta.primaryPgCity ||
                        (meta.pgCount === 0
                          ? "Add your first PG property"
                          : "Live property dashboard")}
                    </span>
                  </p>
                </div>
              </div>
            </Link>
          </div>
        </div>
      ) : (
        <div className="relative z-10 flex justify-center pt-2.5 shrink-0">
          <div className="p-[1.5px] rounded-xl bg-gradient-to-br from-[#34D399]/70 via-white/20 to-[#0F8B83]/40 shadow-[0_6px_16px_rgba(0,0,0,0.3)]">
            <Link
              href="/owner/pgs"
              onMouseEnter={(e) =>
                showTooltip(e, meta.primaryPgName || "My Properties", true)
              }
              onMouseLeave={hideTooltip}
              onFocus={(e) =>
                showTooltip(e, meta.primaryPgName || "My Properties", true)
              }
              onBlur={hideTooltip}
              aria-label={meta.primaryPgName || "My Properties"}
              className="relative block w-9 h-9 rounded-[10.5px] overflow-hidden transition-transform hover:scale-105"
            >
              <Image
                src="/images/login_image.png"
                alt="PG preview"
                fill
                sizes="40px"
                className="object-cover object-[72%_45%]"
              />
            </Link>
          </div>
        </div>
      )}

      {/* 3. Grouped Navigation (compact so no scrollbar on standard laptops) */}
      <div
        onScroll={hideTooltip}
        className="relative z-10 flex-1 overflow-y-auto overflow-x-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden py-2 px-2.5 space-y-2"
      >
        {NAV_GROUPS.map((group) => (
          <div key={group.label} className="space-y-0.5">
            {!isCollapsedView ? (
              <p className="px-2.5 pt-0.5 pb-0.5 text-[9.5px] font-bold uppercase tracking-[0.12em] text-[#7EB9AC] leading-none">
                {group.label}
              </p>
            ) : (
              <div className="mx-3 my-1 h-px bg-gradient-to-r from-transparent via-white/15 to-transparent" />
            )}

            {group.items.map((item) => {
              const Icon = item.icon;
              const active = isRouteActive(item.href);
              const badge = getBadge(item.badgeKey);
              const tooltipLabel = badge
                ? `${item.name} (${badge.count})`
                : item.name;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={isDrawer ? handleCloseMobile : undefined}
                  onMouseEnter={(e) => showTooltip(e, tooltipLabel, isCollapsedView)}
                  onMouseLeave={hideTooltip}
                  onFocus={(e) => showTooltip(e, tooltipLabel, isCollapsedView)}
                  onBlur={hideTooltip}
                  aria-current={active ? "page" : undefined}
                  aria-label={isCollapsedView ? tooltipLabel : undefined}
                  className={`relative group flex items-center rounded-xl transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399]/60 ${
                    isCollapsedView
                      ? "justify-center w-10 h-10 mx-auto"
                      : "gap-2.5 px-3 min-h-[34px]"
                  } ${
                    active
                      ? "bg-gradient-to-r from-[#34D399]/24 via-[#34D399]/10 to-transparent text-white font-semibold shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]"
                      : "text-[#CBE7DF] hover:bg-white/[0.06] hover:text-white font-medium"
                  }`}
                >
                  {/* Glowing Left Active Indicator Bar */}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r-full bg-[#34D399] shadow-[0_0_8px_#34D399]"
                    />
                  )}

                  <Icon
                    className={`w-[16px] h-[16px] shrink-0 transition-transform duration-150 group-hover:scale-105 ${
                      active
                        ? "text-[#34D399]"
                        : "text-[#7CC2B2] group-hover:text-[#A7F3D0]"
                    }`}
                  />

                  {!isCollapsedView && (
                    <>
                      <span className="flex-1 text-[12.5px] truncate">
                        {item.name}
                      </span>
                      {badge && (
                        <span
                          title={badge.title}
                          className={`px-1.5 py-0.5 rounded-full text-[9.5px] font-bold leading-none tabular-nums ${badge.cls}`}
                        >
                          {badge.count}
                        </span>
                      )}
                    </>
                  )}

                  {/* Collapsed Badge Dot */}
                  {isCollapsedView && badge && item.badgeKey === "payments" && (
                    <span
                      className={`absolute top-1.5 right-1.5 w-2 h-2 rounded-full ring-2 ring-[#052E26] ${
                        meta.overdueBills > 0 ? "bg-rose-400" : "bg-amber-300"
                      }`}
                    />
                  )}
                </Link>
              );
            })}
          </div>
        ))}

        {/* 4. Quick Actions Section */}
        <div className="pt-0.5">
          {!isCollapsedView ? (
            <div className="space-y-1.5">
              <p className="px-2.5 text-[9.5px] font-bold uppercase tracking-[0.12em] text-[#7EB9AC] leading-none">
                Quick Actions
              </p>
              <div className="grid grid-cols-2 gap-1.5 px-0.5">
                {QUICK_ACTIONS.map(({ label, href, icon: Icon }) => (
                  <Link
                    key={label}
                    href={href}
                    onClick={isDrawer ? handleCloseMobile : undefined}
                    className="flex items-center gap-1.5 px-2.5 h-8 rounded-xl bg-white/[0.05] shadow-[inset_0_1px_0_rgba(255,255,255,0.09),inset_0_0_0_1px_rgba(255,255,255,0.07)] hover:bg-gradient-to-br hover:from-[#34D399]/20 hover:to-[#0F8B83]/10 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.16),inset_0_0_0_1px_rgba(52,211,153,0.38)] text-[11px] font-semibold text-[#E8F7F3] hover:text-white transition-all active:scale-[0.98]"
                  >
                    <Icon className="w-3.5 h-3.5 text-[#34D399] shrink-0" />
                    <span className="truncate">{label}</span>
                  </Link>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-1.5 pt-2">
              <div className="mx-3 mb-2 h-px bg-gradient-to-r from-transparent via-white/15 to-transparent" />
              <Link
                href="/owner/pgs/add"
                onMouseEnter={(e) => showTooltip(e, "Add PG", true)}
                onMouseLeave={hideTooltip}
                onFocus={(e) => showTooltip(e, "Add PG", true)}
                onBlur={hideTooltip}
                aria-label="Add PG"
                className="flex items-center justify-center w-10 h-10 mx-auto rounded-xl bg-[#34D399]/18 text-[#6EE7B7] shadow-[inset_0_1px_0_rgba(255,255,255,0.16),inset_0_0_0_1px_rgba(52,211,153,0.35)] hover:bg-[#34D399] hover:text-[#04241E] transition-all"
              >
                <Plus className="w-4 h-4" />
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Soft Gradient Footer Divider */}
      <div
        aria-hidden="true"
        className="relative z-10 mx-4 h-px bg-gradient-to-r from-transparent via-[#34D399]/28 to-transparent shrink-0"
      />

      {/* 5. Bottom Admin Profile & Logout Section */}
      <div className="relative z-10 p-2.5 bg-[#04241E]/45 backdrop-blur-xs shrink-0 space-y-1.5">
        {!isCollapsedView ? (
          <>
            <div className="p-[1px] rounded-xl bg-gradient-to-br from-white/20 via-white/5 to-[#34D399]/30">
              <div className="flex items-center gap-2 p-1.5 rounded-[11px] bg-[#06332C]/85">
              <div className="relative shrink-0">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-[#0F8B83] to-[#34D399] text-[#04241E] flex items-center justify-center text-[11px] font-extrabold shadow-xs">
                  {getInitials(user?.name)}
                </div>
                <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#34D399] ring-2 ring-[#052E26]" />
              </div>
              <div className="flex-1 min-w-0">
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
                className="w-7 h-7 rounded-lg flex items-center justify-center text-[#9FD5C7] hover:text-white hover:bg-white/10 transition-colors shrink-0"
                title="Settings"
                aria-label="Open settings"
              >
                <Settings className="w-3.5 h-3.5" />
              </Link>
              </div>
            </div>

            {confirmLogout ? (
              <div className="rounded-xl shadow-[inset_0_0_0_1px_rgba(251,113,133,0.3)] bg-rose-950/60 p-2 space-y-1.5">
                <p className="text-[11px] font-semibold text-rose-100 text-center">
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
                onClick={() => setConfirmLogout(true)}
                className="flex items-center justify-center gap-2 w-full min-h-[34px] px-3 rounded-xl text-xs font-semibold text-rose-200 hover:bg-rose-500/20 hover:shadow-[inset_0_0_0_1px_rgba(251,113,133,0.28)] transition-all cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Logout</span>
              </button>
            )}
          </>
        ) : (
          <div className="flex flex-col items-center gap-2">
            <Link
              href="/owner/settings"
              onMouseEnter={(e) =>
                showTooltip(
                  e,
                  `${user?.name || "Owner"} · ${formatRole(user?.role)}`,
                  true
                )
              }
              onMouseLeave={hideTooltip}
              onFocus={(e) =>
                showTooltip(
                  e,
                  `${user?.name || "Owner"} · ${formatRole(user?.role)}`,
                  true
                )
              }
              onBlur={hideTooltip}
              aria-label="Open settings"
              className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#0F8B83] to-[#34D399] text-[#04241E] flex items-center justify-center text-xs font-extrabold relative hover:opacity-90 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399]/60"
            >
              {getInitials(user?.name)}
              <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#34D399] ring-2 ring-[#052E26]" />
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              aria-busy={loggingOut}
              onMouseEnter={(e) => showTooltip(e, loggingOut ? "Signing out..." : "Logout", true)}
              onMouseLeave={hideTooltip}
              onFocus={(e) => showTooltip(e, loggingOut ? "Signing out..." : "Logout", true)}
              onBlur={hideTooltip}
              aria-label="Logout"
              className="w-9 h-9 rounded-xl flex items-center justify-center text-rose-200 hover:bg-rose-500/20 transition-colors cursor-pointer disabled:opacity-60"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Collapsible Sidebar */}
      <aside
        aria-label="Admin sidebar navigation"
        className={`hidden md:flex flex-col shrink-0 h-dvh sticky top-0 z-20 transition-[width] duration-200 ease-out ${
          collapsed ? "w-[78px]" : "w-[268px]"
        }`}
      >
        {renderSidebarBody(collapsed, false)}
      </aside>

      {/* Viewport-anchored Floating Tooltip for Collapsed Desktop Mode */}
      {collapsed && floatingTooltip && (
        <div
          role="tooltip"
          style={{
            top: floatingTooltip.top,
            left: floatingTooltip.left,
          }}
          className="hidden md:block fixed -translate-y-1/2 z-50 pointer-events-none whitespace-nowrap rounded-lg bg-[#04241E] text-white px-2.5 py-1.5 text-[11px] font-semibold shadow-[0_10px_28px_rgba(0,0,0,0.4),inset_0_0_0_1px_rgba(52,211,153,0.35)]"
        >
          {floatingTooltip.label}
        </div>
      )}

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
        className={`fixed top-0 bottom-0 left-0 w-[min(290px,85vw)] h-dvh bg-[#04241E] z-50 flex flex-col md:hidden transform transition-[transform,visibility] duration-300 ease-out shadow-2xl pb-[env(safe-area-inset-bottom,0px)] ${
          isMobileOpen
            ? "translate-x-0 visible pointer-events-auto"
            : "-translate-x-full invisible pointer-events-none"
        }`}
      >
        {renderSidebarBody(false, true)}
      </aside>
    </>
  );
}
