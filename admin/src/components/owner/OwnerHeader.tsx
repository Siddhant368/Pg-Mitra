"use client";

import { useState, useRef, useEffect, useMemo } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BedDouble,
  Bell,
  Building2,
  CheckCheck,
  ChevronDown,
  ChevronRight,
  Clock,
  CreditCard,
  ExternalLink,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageCircle,
  Plus,
  Search,
  Settings,
  User,
  UsersRound,
  X,
} from "lucide-react";

interface UserProfile {
  name: string;
  email: string;
  role?: string;
}

interface OwnerHeaderProps {
  user: UserProfile | null;
  logout: () => void | Promise<void>;
  onMobileMenuToggle?: () => void;
  breadcrumbs?: { label: string; href?: string }[];
}

interface NotificationItem {
  id: string;
  title: string;
  description: string;
  time: string;
  unread: boolean;
}

type MenuKey =
  | "profile"
  | "notif"
  | "whatsapp"
  | "help"
  | "mobileNotif"
  | "mobileProfile"
  | null;

const QUICK_JUMP_ROUTES = [
  { label: "Dashboard Overview", href: "/owner/dashboard", keywords: "home overview stats" },
  { label: "PGs & Hostels", href: "/owner/pgs", keywords: "properties building hostel" },
  { label: "Add New PG", href: "/owner/pgs/add", keywords: "create property new pg" },
  { label: "Rooms & Beds", href: "/owner/rooms", keywords: "bed sharing vacant occupied" },
  { label: "Students & Tenants", href: "/owner/students", keywords: "residents tenants boys girls" },
  { label: "Payments & Rent Bills", href: "/owner/payments", keywords: "rent bill dues receipt invoice" },
  { label: "Account Settings", href: "/owner/settings", keywords: "profile password preferences" },
];

const initialNotifications: NotificationItem[] = [
  {
    id: "1",
    title: "New student registration",
    description: "Rahul Sharma joined PG Tower 1",
    time: "10m ago",
    unread: true,
  },
  {
    id: "2",
    title: "Payment received",
    description: "₹8,500 received from Room 204",
    time: "1h ago",
    unread: true,
  },
  {
    id: "3",
    title: "Complaint resolved",
    description: "AC servicing marked completed",
    time: "1d ago",
    unread: false,
  },
];

const sampleWhatsAppNotifications = [
  {
    id: "w1",
    sender: "Rahul Sharma (Room 102)",
    message: "Sir, rent receipt submitted via WhatsApp.",
    time: "5m ago",
    unread: true,
  },
  {
    id: "w2",
    sender: "Aman Gupta (Room 305)",
    message: "Can we get guest permission for Saturday?",
    time: "25m ago",
    unread: true,
  },
  {
    id: "w3",
    sender: "Priya (Room 201)",
    message: "WiFi connection is working smoothly now. Thanks!",
    time: "3h ago",
    unread: false,
  },
];

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase() || "OW";
}

function formatRole(role?: string) {
  if (role === "SUPER_ADMIN") return "Super Admin";
  return "PG Owner";
}

export default function OwnerHeader({
  user,
  logout,
  onMobileMenuToggle,
  breadcrumbs,
}: OwnerHeaderProps) {
  const pathname = usePathname();
  const router = useRouter();

  const [menuState, setMenuState] = useState<{ key: MenuKey; path: string }>({
    key: null,
    path: pathname,
  });
  const [searchQuery, setSearchQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [notifications, setNotifications] =
    useState<NotificationItem[]>(initialNotifications);

  const openMenu: MenuKey = menuState.path === pathname ? menuState.key : null;

  const toggleMenu = (key: Exclude<MenuKey, null>) => {
    setMenuState((prev) =>
      prev.key === key && prev.path === pathname
        ? { key: null, path: pathname }
        : { key, path: pathname }
    );
  };

  const closeMenus = () => setMenuState({ key: null, path: pathname });

  const headerActionsRef = useRef<HTMLDivElement>(null);
  const mobileBarRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchWrapRef = useRef<HTMLDivElement>(null);

  // Close menus on outside click & Escape; Ctrl/Cmd+K focuses search
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      const target = event.target as Node;
      const inDesktopActions = headerActionsRef.current?.contains(target);
      const inMobileBar = mobileBarRef.current?.contains(target);
      if (!inDesktopActions && !inMobileBar) {
        setMenuState((prev) => (prev.key === null ? prev : { key: null, path: prev.path }));
      }
      if (!searchWrapRef.current?.contains(target)) {
        setSearchFocused(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchInputRef.current?.focus();
        setSearchFocused(true);
      } else if (event.key === "Escape") {
        setMenuState((prev) => (prev.key === null ? prev : { key: null, path: prev.path }));
        setSearchFocused(false);
        searchInputRef.current?.blur();
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const displayName = user?.name?.trim() || "Owner";
  const userInitials = getInitials(displayName);
  const unreadBellCount = notifications.filter((n) => n.unread).length;
  const unreadWhatsappCount = sampleWhatsAppNotifications.filter((w) => w.unread).length;

  const markAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
  };

  const quickResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return QUICK_JUMP_ROUTES.slice(0, 5);
    return QUICK_JUMP_ROUTES.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.keywords.includes(q)
    );
  }, [searchQuery]);

  const computedBreadcrumbs = useMemo(() => {
    if (breadcrumbs && breadcrumbs.length > 0 && breadcrumbs[0].label !== "Dashboard") {
      return breadcrumbs;
    }
    if (pathname === "/owner/dashboard") {
      return [{ label: "Dashboard", href: "/owner/dashboard" }, { label: "Overview" }];
    }
    if (pathname === "/owner/pgs") {
      return [{ label: "Dashboard", href: "/owner/dashboard" }, { label: "PGs & Hostels" }];
    }
    if (pathname === "/owner/pgs/add") {
      return [
        { label: "Dashboard", href: "/owner/dashboard" },
        { label: "PGs", href: "/owner/pgs" },
        { label: "Add New PG" },
      ];
    }
    if (pathname.startsWith("/owner/pgs/") && pathname.endsWith("/edit")) {
      return [
        { label: "Dashboard", href: "/owner/dashboard" },
        { label: "PGs", href: "/owner/pgs" },
        { label: "Edit Property" },
      ];
    }
    if (pathname.startsWith("/owner/pgs/") && pathname.endsWith("/rooms")) {
      return [
        { label: "Dashboard", href: "/owner/dashboard" },
        { label: "PGs", href: "/owner/pgs" },
        { label: "Rooms" },
      ];
    }
    if (pathname.startsWith("/owner/pgs/")) {
      return [
        { label: "Dashboard", href: "/owner/dashboard" },
        { label: "PGs", href: "/owner/pgs" },
        { label: "Property Details" },
      ];
    }
    if (pathname === "/owner/rooms") {
      return [{ label: "Dashboard", href: "/owner/dashboard" }, { label: "Rooms & Beds" }];
    }
    if (pathname === "/owner/students") {
      return [{ label: "Dashboard", href: "/owner/dashboard" }, { label: "Students & Tenants" }];
    }
    if (pathname === "/owner/payments") {
      return [{ label: "Dashboard", href: "/owner/dashboard" }, { label: "Payments & Revenue" }];
    }
    if (pathname === "/owner/settings") {
      return [{ label: "Dashboard", href: "/owner/dashboard" }, { label: "Account Settings" }];
    }
    return breadcrumbs || [{ label: "Dashboard", href: "/owner/dashboard" }, { label: "Overview" }];
  }, [pathname, breadcrumbs]);

  const currentTitle =
    computedBreadcrumbs[computedBreadcrumbs.length - 1]?.label || "Overview";

  return (
    <>
      {/* 1. Mobile Branded Top Bar (Seamless match with deep emerald sidebar) */}
      <div
        ref={mobileBarRef}
        className="md:hidden sticky top-0 z-30 bg-gradient-to-r from-[#04241E] via-[#063A32] to-[#084C42] text-white px-3.5 py-2.5 shadow-[0_8px_24px_rgba(4,36,30,0.22)]"
      >
        {/* Soft Bottom Mint Hairline */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-4 right-4 h-px bg-gradient-to-r from-transparent via-[#34D399]/35 to-transparent"
        />

        <div className="flex items-center justify-between gap-2 max-w-lg mx-auto">
          {/* Left: Hamburger + Brand */}
          <div className="flex items-center gap-2 min-w-0">
            {onMobileMenuToggle && (
              <button
                type="button"
                onClick={() => {
                  closeMenus();
                  onMobileMenuToggle();
                }}
                className="w-10 h-10 rounded-xl bg-white/[0.08] hover:bg-white/[0.15] active:scale-95 shadow-[inset_0_1px_0_rgba(255,255,255,0.12),inset_0_0_0_1px_rgba(255,255,255,0.10)] text-white transition-all flex items-center justify-center focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#34D399] cursor-pointer shrink-0"
                aria-label="Open navigation menu"
              >
                <Menu className="w-4.5 h-4.5" />
              </button>
            )}

            <Link href="/owner/dashboard" className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#0F8B83] to-[#34D399] flex items-center justify-center text-[#04241E] shadow-md shadow-black/25 shrink-0">
                <Building2 className="w-4 h-4 stroke-[2.3]" />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-[15px] font-extrabold tracking-tight text-white leading-none">
                  PG<span className="text-[#34D399]">Mitra</span>
                </span>
                <span className="text-[9px] uppercase tracking-[0.12em] text-[#A7F3D0]/85 font-semibold mt-0.5 truncate">
                  {currentTitle}
                </span>
              </div>
            </Link>
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => toggleMenu("mobileNotif")}
              className="relative w-10 h-10 rounded-xl bg-white/[0.08] hover:bg-white/[0.15] active:scale-95 shadow-[inset_0_1px_0_rgba(255,255,255,0.12),inset_0_0_0_1px_rgba(255,255,255,0.10)] text-white transition-all flex items-center justify-center focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#34D399] cursor-pointer"
              aria-label="View notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadBellCount > 0 && (
                <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-rose-400 ring-2 ring-[#063A32]" />
              )}
            </button>

            <button
              type="button"
              onClick={() => toggleMenu("mobileProfile")}
              className="flex items-center gap-1 p-1 pr-1.5 rounded-full bg-white/[0.08] hover:bg-white/[0.15] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.12)] transition-all active:scale-95 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#34D399] min-h-[40px] cursor-pointer"
              aria-label="Open user profile menu"
            >
              <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-[#0F8B83] to-[#34D399] text-[#04241E] font-extrabold text-[11px] flex items-center justify-center">
                {userInitials}
              </div>
              <ChevronDown
                className={`w-3.5 h-3.5 text-[#A7F3D0] transition-transform ${
                  openMenu === "mobileProfile" ? "rotate-180" : ""
                }`}
              />
            </button>
          </div>
        </div>

        {/* Mobile Notification Popover */}
        {openMenu === "mobileNotif" && (
          <div className="absolute top-[60px] left-3 right-3 z-50 bg-white rounded-2xl shadow-[0_20px_50px_rgba(4,36,30,0.22)] border border-[#E1EAF4] p-4 text-[#102A56] animate-in fade-in slide-in-from-top-2 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-[#EFF4FA]">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-[#E8F7F5] text-[#0F8B83] flex items-center justify-center">
                  <Bell className="w-3.5 h-3.5" />
                </div>
                <h3 className="font-bold text-sm text-[#102A56]">Notifications</h3>
                {unreadBellCount > 0 && (
                  <span className="text-[10px] bg-rose-50 text-rose-600 px-2 py-0.5 rounded-full font-bold">
                    {unreadBellCount} new
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={closeMenus}
                className="p-1.5 rounded-lg text-[#7186A5] hover:text-[#102A56] hover:bg-[#F5F8FC] cursor-pointer"
                aria-label="Close notifications"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="max-h-60 overflow-y-auto divide-y divide-[#F5F8FC] my-2">
              {notifications.map((n) => (
                <div
                  key={n.id}
                  className={`py-2.5 px-2 rounded-xl transition-colors ${
                    n.unread ? "bg-[#E8F7F5]/55" : "hover:bg-[#F5F8FC]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-[#102A56] truncate">{n.title}</p>
                    <span className="text-[10px] text-[#7186A5] shrink-0 flex items-center gap-1">
                      <Clock className="w-2.5 h-2.5" />
                      {n.time}
                    </span>
                  </div>
                  <p className="text-xs text-[#7186A5] mt-0.5 line-clamp-1">{n.description}</p>
                </div>
              ))}
            </div>

            <div className="pt-2 border-t border-[#EFF4FA] flex items-center justify-between">
              <button
                type="button"
                onClick={markAllRead}
                className="text-xs text-[#0F8B83] font-semibold hover:underline inline-flex items-center gap-1 min-h-[36px] cursor-pointer"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span>Mark all read</span>
              </button>
              <Link
                href="/owner/dashboard"
                onClick={closeMenus}
                className="text-xs text-[#7186A5] font-semibold hover:text-[#0F8B83]"
              >
                Dashboard
              </Link>
            </div>
          </div>
        )}

        {/* Mobile Profile Popover */}
        {openMenu === "mobileProfile" && (
          <div className="absolute top-[60px] right-3 left-3 sm:left-auto sm:w-72 z-50 bg-white rounded-2xl shadow-[0_20px_50px_rgba(4,36,30,0.22)] border border-[#E1EAF4] p-4 text-[#102A56] animate-in fade-in slide-in-from-top-2 duration-150">
            <div className="flex items-start justify-between pb-3 border-b border-[#EFF4FA]">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#063A32] to-[#0F8B83] text-white flex items-center justify-center font-bold text-sm shrink-0">
                  {userInitials}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#102A56] truncate">{displayName}</p>
                  <p className="text-[11px] text-[#7186A5] truncate">
                    {user?.email || "admin@pgmitra.com"}
                  </p>
                  <span className="inline-block mt-0.5 text-[9px] uppercase font-bold tracking-wider px-1.5 py-0.5 bg-[#E8F7F5] text-[#0F8B83] rounded">
                    {formatRole(user?.role)}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={closeMenus}
                className="p-1 rounded-lg text-[#7186A5] hover:text-[#102A56] hover:bg-[#F5F8FC] cursor-pointer"
                aria-label="Close profile menu"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="py-2 space-y-0.5">
              {[
                { label: "Dashboard Overview", href: "/owner/dashboard", icon: LayoutDashboard },
                { label: "Manage Properties", href: "/owner/pgs", icon: Building2 },
                { label: "Manage Rooms & Beds", href: "/owner/rooms", icon: BedDouble },
                { label: "Students & Tenants", href: "/owner/students", icon: UsersRound },
                { label: "Payments & Revenue", href: "/owner/payments", icon: CreditCard },
                { label: "Account & Settings", href: "/owner/settings", icon: Settings },
              ].map(({ label, href, icon: Icon }) => (
                <Link
                  key={href}
                  href={href}
                  onClick={closeMenus}
                  className="flex items-center justify-between px-2.5 rounded-xl text-xs font-semibold text-[#102A56] hover:bg-[#F5F8FC] hover:text-[#0F8B83] transition-colors min-h-[42px]"
                >
                  <div className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4 text-[#7186A5]" />
                    <span>{label}</span>
                  </div>
                  <ChevronRight className="w-3.5 h-3.5 text-[#7186A5]" />
                </Link>
              ))}
            </div>

            <div className="pt-2 border-t border-[#EFF4FA]">
              <button
                type="button"
                onClick={() => {
                  closeMenus();
                  logout();
                }}
                className="flex items-center justify-center gap-2 w-full p-2.5 rounded-xl text-xs font-bold text-rose-600 bg-rose-50/70 hover:bg-rose-50 transition-colors min-h-[42px] cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Logout</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 2. Desktop Sleek Glass Top Navbar (md+) */}
      <header className="hidden md:flex h-16 bg-white/85 backdrop-blur-md px-5 lg:px-7 items-center justify-between gap-4 sticky top-0 z-30 shadow-[0_4px_20px_rgba(4,36,30,0.04)] border-b border-[#E3ECEA]">
        {/* Left: Refined Breadcrumbs */}
        <div className="flex items-center gap-3 min-w-0">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-1.5 text-[13px] min-w-0"
          >
            {computedBreadcrumbs.map((crumb, idx) => {
              const isLast = idx === computedBreadcrumbs.length - 1;
              return (
                <div key={idx} className="flex items-center gap-1.5 min-w-0">
                  {idx > 0 && (
                    <ChevronRight className="w-3.5 h-3.5 text-[#A3B6B2] shrink-0" />
                  )}
                  {crumb.href && !isLast ? (
                    <Link
                      href={crumb.href}
                      className="text-[#6B7F7B] hover:text-[#0F8B83] font-medium transition-colors truncate"
                    >
                      {crumb.label}
                    </Link>
                  ) : (
                    <span
                      className={
                        isLast
                          ? "text-[#063A32] font-extrabold tracking-tight truncate"
                          : "text-[#6B7F7B] font-medium truncate"
                      }
                    >
                      {crumb.label}
                    </span>
                  )}
                </div>
              );
            })}
          </nav>
        </div>

        {/* Center/Right: Pill Search + Grouped Glass Icons + Quick Add + Profile Pill */}
        <div className="flex items-center gap-2.5 shrink-0">
          {/* Interactive Quick-Jump Search Bar */}
          <div ref={searchWrapRef} className="relative hidden lg:block w-64 xl:w-72">
            <div
              className={`flex items-center gap-2 h-10 pl-3.5 pr-2 rounded-full transition-all ${
                searchFocused
                  ? "bg-white ring-2 ring-[#0F8B83]/25 shadow-[inset_0_0_0_1px_rgba(15,139,131,0.45)]"
                  : "bg-[#F2F6F5] shadow-[inset_0_0_0_1px_rgba(227,236,234,1)] hover:bg-[#ECF3F1]"
              }`}
            >
              <Search className="w-3.5 h-3.5 text-[#6B7F7B] shrink-0" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onFocus={() => setSearchFocused(true)}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && quickResults.length > 0) {
                    setSearchFocused(false);
                    setSearchQuery("");
                    router.push(quickResults[0].href);
                  }
                }}
                placeholder="Jump to page..."
                className="flex-1 min-w-0 bg-transparent text-xs font-medium text-[#102A56] placeholder-[#7B8E8A] outline-none"
                aria-label="Quick navigation search"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="p-1 text-[#7186A5] hover:text-[#063A32] cursor-pointer"
                  aria-label="Clear search"
                >
                  <X className="w-3 h-3" />
                </button>
              ) : (
                <kbd className="hidden xl:inline-flex items-center px-1.5 py-0.5 text-[10px] font-bold text-[#6B7F7B] bg-white rounded-md shadow-[inset_0_0_0_1px_rgba(213,225,222,1)] shrink-0">
                  Ctrl K
                </kbd>
              )}
            </div>

            {searchFocused && (
              <div className="absolute left-0 right-0 mt-2 bg-white rounded-2xl border border-[#E1EAF4] shadow-[0_18px_45px_rgba(4,36,30,0.14)] p-1.5 z-50 animate-in fade-in slide-in-from-top-1 duration-150">
                <p className="px-2.5 pt-1.5 pb-1 text-[10px] font-bold uppercase tracking-[0.1em] text-[#7B8E8A]">
                  Quick Navigation
                </p>
                {quickResults.length === 0 ? (
                  <p className="px-2.5 py-3 text-xs text-[#7186A5] text-center">
                    No matching pages found
                  </p>
                ) : (
                  quickResults.map((item) => (
                    <button
                      key={item.href}
                      type="button"
                      onClick={() => {
                        setSearchFocused(false);
                        setSearchQuery("");
                        router.push(item.href);
                      }}
                      className="w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-semibold text-[#102A56] hover:bg-[#E8F7F5] hover:text-[#063A32] transition-colors cursor-pointer"
                    >
                      <span>{item.label}</span>
                      <ChevronRight className="w-3.5 h-3.5 text-[#7B8E8A]" />
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Quick Add PG Pill */}
          <Link
            href="/owner/pgs/add"
            className="hidden xl:inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-gradient-to-r from-[#063A32] to-[#0F8B83] hover:from-[#04241E] hover:to-[#08756E] text-white text-xs font-bold shadow-sm shadow-[#063A32]/20 transition-all active:scale-[0.98]"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.6]" />
            <span>Add PG</span>
          </Link>

          {/* Grouped Action Controls */}
          <div
            ref={headerActionsRef}
            className="flex items-center gap-2"
          >
            <div className="flex items-center gap-0.5 p-1 rounded-full bg-[#F2F6F5] shadow-[inset_0_0_0_1px_rgba(227,236,234,1)]">
              {/* WhatsApp */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => toggleMenu("whatsapp")}
                  className={`relative w-8 h-8 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                    openMenu === "whatsapp"
                      ? "bg-emerald-100 text-emerald-700"
                      : "text-emerald-600 hover:bg-white hover:shadow-xs"
                  }`}
                  title="WhatsApp Alerts"
                  aria-label="WhatsApp alerts"
                >
                  <MessageCircle className="w-4 h-4" />
                  {unreadWhatsappCount > 0 && (
                    <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-[#F2F6F5]" />
                  )}
                </button>

                {openMenu === "whatsapp" && (
                  <div className="absolute right-0 mt-3 w-80 sm:w-96 rounded-2xl bg-white shadow-[0_18px_45px_rgba(4,36,30,0.14)] border border-[#E1EAF4] py-3 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                    <div className="px-4 pb-2.5 border-b border-[#EFF4FA] flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600">
                          <MessageCircle className="w-4 h-4" />
                        </div>
                        <span className="font-bold text-[#102A56] text-sm">WhatsApp Alerts</span>
                      </div>
                      {unreadWhatsappCount > 0 && (
                        <span className="text-[11px] bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full font-bold">
                          {unreadWhatsappCount} new
                        </span>
                      )}
                    </div>

                    <div className="max-h-72 overflow-y-auto divide-y divide-[#F5F8FC]">
                      {sampleWhatsAppNotifications.map((item) => (
                        <div
                          key={item.id}
                          className={`p-3.5 hover:bg-[#F5F8FC] transition-colors ${
                            item.unread ? "bg-emerald-50/35" : ""
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-xs font-bold text-[#102A56]">{item.sender}</p>
                            <span className="text-[10px] text-[#7186A5] shrink-0 flex items-center gap-1">
                              <Clock className="w-2.5 h-2.5" />
                              {item.time}
                            </span>
                          </div>
                          <p className="text-xs text-[#7186A5] mt-1 line-clamp-2">{item.message}</p>
                        </div>
                      ))}
                    </div>

                    <div className="px-4 pt-2.5 border-t border-[#EFF4FA] text-center">
                      <a
                        href="https://web.whatsapp.com"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-[#0F8B83] font-bold hover:underline inline-flex items-center gap-1"
                      >
                        <span>Open WhatsApp Web</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </div>
                )}
              </div>

              {/* Notifications */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => toggleMenu("notif")}
                  className={`relative w-8 h-8 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                    openMenu === "notif"
                      ? "bg-[#E8F7F5] text-[#0F8B83]"
                      : "text-[#58706C] hover:bg-white hover:text-[#063A32] hover:shadow-xs"
                  }`}
                  title="Notifications"
                  aria-label="System notifications"
                >
                  <Bell className="w-4 h-4" />
                  {unreadBellCount > 0 && (
                    <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-[#F2F6F5]" />
                  )}
                </button>

                {openMenu === "notif" && (
                  <div className="absolute right-0 mt-3 w-80 sm:w-96 rounded-2xl bg-white shadow-[0_18px_45px_rgba(4,36,30,0.14)] border border-[#E1EAF4] py-3 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                    <div className="px-4 pb-2.5 border-b border-[#EFF4FA] flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="p-1.5 rounded-lg bg-[#E8F7F5] text-[#0F8B83]">
                          <Bell className="w-4 h-4" />
                        </div>
                        <span className="font-bold text-[#102A56] text-sm">Notifications</span>
                      </div>
                      {unreadBellCount > 0 && (
                        <span className="text-[11px] bg-rose-50 text-rose-600 px-2 py-0.5 rounded-full font-bold">
                          {unreadBellCount} unread
                        </span>
                      )}
                    </div>

                    <div className="max-h-72 overflow-y-auto divide-y divide-[#F5F8FC]">
                      {notifications.map((item) => (
                        <div
                          key={item.id}
                          className={`p-3.5 hover:bg-[#F5F8FC] transition-colors ${
                            item.unread ? "bg-[#E8F7F5]/35" : ""
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-xs font-bold text-[#102A56]">{item.title}</p>
                            <span className="text-[10px] text-[#7186A5] shrink-0 flex items-center gap-1">
                              <Clock className="w-2.5 h-2.5" />
                              {item.time}
                            </span>
                          </div>
                          <p className="text-xs text-[#7186A5] mt-1 line-clamp-2">
                            {item.description}
                          </p>
                        </div>
                      ))}
                    </div>

                    <div className="px-4 pt-2.5 border-t border-[#EFF4FA] text-center">
                      <button
                        type="button"
                        onClick={markAllRead}
                        className="text-xs text-[#0F8B83] font-bold hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <CheckCheck className="w-3.5 h-3.5" />
                        <span>Mark all as read</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Help */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => toggleMenu("help")}
                  className={`w-8 h-8 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                    openMenu === "help"
                      ? "bg-[#E8F7F5] text-[#0F8B83]"
                      : "text-[#58706C] hover:bg-white hover:text-[#063A32] hover:shadow-xs"
                  }`}
                  title="Help & Support"
                  aria-label="Help & Support"
                >
                  <HelpCircle className="w-4 h-4" />
                </button>

                {openMenu === "help" && (
                  <div className="absolute right-0 mt-3 w-64 rounded-2xl bg-white shadow-[0_18px_45px_rgba(4,36,30,0.14)] border border-[#E1EAF4] p-4 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                    <h4 className="text-[11px] font-bold text-[#063A32] uppercase tracking-wider mb-1.5">
                      Help & Documentation
                    </h4>
                    <p className="text-xs text-[#7186A5] mb-3 leading-relaxed">
                      Need guidance setting up PGs, rooms, or managing student rent?
                    </p>
                    <div className="space-y-1">
                      <Link
                        href="/owner/dashboard"
                        onClick={closeMenus}
                        className="flex items-center justify-between p-2 rounded-xl text-xs font-semibold text-[#102A56] hover:bg-[#E8F7F5] hover:text-[#063A32] transition-colors"
                      >
                        <span>Quick Setup Guide</span>
                        <ChevronRight className="w-3.5 h-3.5 text-[#7186A5]" />
                      </Link>
                      <Link
                        href="/owner/settings"
                        onClick={closeMenus}
                        className="flex items-center justify-between p-2 rounded-xl text-xs font-semibold text-[#102A56] hover:bg-[#E8F7F5] hover:text-[#063A32] transition-colors"
                      >
                        <span>Account & Support</span>
                        <ChevronRight className="w-3.5 h-3.5 text-[#7186A5]" />
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Sleek Profile Pill */}
            <div className="relative">
              <button
                type="button"
                onClick={() => toggleMenu("profile")}
                className={`flex items-center gap-2 p-1 pr-3 rounded-full transition-all cursor-pointer ${
                  openMenu === "profile"
                    ? "bg-[#E8F7F5] shadow-[inset_0_0_0_1px_rgba(15,139,131,0.35)]"
                    : "bg-[#F2F6F5] hover:bg-[#E8F7F5] shadow-[inset_0_0_0_1px_rgba(227,236,234,1)]"
                }`}
                aria-label="User menu"
              >
                <div className="relative shrink-0">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-[#063A32] to-[#0F8B83] text-white flex items-center justify-center font-extrabold text-[11px] shadow-xs">
                    {userInitials}
                  </div>
                  <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-[#34D399] ring-2 ring-white" />
                </div>
                <div className="flex flex-col text-left">
                  <span className="text-xs font-bold text-[#063A32] leading-tight max-w-[110px] truncate">
                    {displayName}
                  </span>
                  <span className="text-[10px] text-[#0F8B83] font-semibold leading-tight">
                    {formatRole(user?.role)}
                  </span>
                </div>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-[#6B7F7B] transition-transform ${
                    openMenu === "profile" ? "rotate-180" : ""
                  }`}
                />
              </button>

              {openMenu === "profile" && (
                <div className="absolute right-0 mt-3 w-56 rounded-2xl bg-white shadow-[0_18px_45px_rgba(4,36,30,0.14)] border border-[#E1EAF4] py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                  <div className="px-4 py-2.5 border-b border-[#EFF4FA]">
                    <p className="text-[10px] uppercase font-bold tracking-wider text-[#7B8E8A]">
                      Signed in as
                    </p>
                    <p className="text-xs font-bold text-[#102A56] truncate mt-0.5">
                      {displayName}
                    </p>
                    <p className="text-[11px] text-[#7186A5] truncate">
                      {user?.email || "admin@pgmitra.com"}
                    </p>
                  </div>

                  <div className="py-1">
                    <Link
                      href="/owner/dashboard"
                      onClick={closeMenus}
                      className="flex items-center px-4 py-2 text-xs font-semibold text-[#102A56] hover:bg-[#E8F7F5] hover:text-[#063A32] transition-colors"
                    >
                      <User className="mr-2.5 w-4 h-4 text-[#7186A5]" />
                      Dashboard
                    </Link>
                    <Link
                      href="/owner/settings"
                      onClick={closeMenus}
                      className="flex items-center px-4 py-2 text-xs font-semibold text-[#102A56] hover:bg-[#E8F7F5] hover:text-[#063A32] transition-colors"
                    >
                      <Settings className="mr-2.5 w-4 h-4 text-[#7186A5]" />
                      Settings
                    </Link>
                  </div>

                  <div className="pt-1 border-t border-[#EFF4FA]">
                    <button
                      type="button"
                      onClick={() => {
                        closeMenus();
                        logout();
                      }}
                      className="flex items-center w-full px-4 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                    >
                      <LogOut className="mr-2.5 w-4 h-4 text-rose-500" />
                      Logout
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>
    </>
  );
}
