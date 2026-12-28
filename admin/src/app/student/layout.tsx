'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Building2,
  MessageSquare,
  BedDouble,
  Menu,
  X,
} from 'lucide-react';
import { CURRENT_STUDENT } from '@/lib/mockComplaints';
import RoleSwitcher from '@/components/complaints/RoleSwitcher';
import '@/styles/complaintsTheme.css';

export default function StudentLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  return (
    <div className="min-h-dvh bg-[#F5F8FC] flex flex-col overflow-x-clip">
      {/* Student Portal Responsive Top Navigation Bar */}
      <nav className="sticky top-0 z-40 bg-white border-b border-[#E1EAF4] shadow-xs">
        <div className="max-w-[1360px] mx-auto px-3.5 sm:px-5 h-16 sm:h-[68px] flex items-center justify-between gap-2 sm:gap-4">
          {/* Left: Hamburger (mobile) + Brand */}
          <div className="flex items-center gap-2 sm:gap-6 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen((prev) => !prev)}
              className="md:hidden min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-[#102A56] hover:bg-[#F5F8FC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F8B83] cursor-pointer"
              aria-label="Toggle student menu"
              aria-expanded={mobileNavOpen}
            >
              {mobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            <Link
              href="/student/complaints"
              className="flex items-center gap-2.5 min-w-0 no-underline"
            >
              <div className="w-9 h-9 sm:w-[38px] sm:h-[38px] rounded-[10px] bg-[#0F8B83] flex items-center justify-center text-white shrink-0 shadow-xs">
                <Building2 className="w-5 h-5" />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-base sm:text-lg font-extrabold text-[#102A56] leading-tight truncate">
                  PG Mitra{' '}
                  <span className="hidden sm:inline text-[#0F8B83] text-sm font-semibold">
                    Resident
                  </span>
                </span>
                <span className="hidden sm:block text-[10px] text-[#7186A5] uppercase tracking-wider">
                  Smart Living Suite
                </span>
              </div>
            </Link>

            {/* Desktop Navigation Links */}
            <div className="hidden md:flex items-center gap-2">
              <Link
                href="/student/complaints"
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
                  pathname.startsWith('/student/complaints')
                    ? 'bg-[#0F8B83] text-white'
                    : 'bg-[#F5F8FC] text-[#102A56] border border-[#E1EAF4] hover:bg-[#E8F7F5]'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5" />
                My Complaints
              </Link>

              <span
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#F5F8FC] text-[#7186A5] border border-[#E1EAF4]"
                title="Room details"
              >
                <BedDouble className="w-3.5 h-3.5" />
                Room 204
              </span>
            </div>
          </div>

          {/* Right Header Section */}
          <div className="flex items-center gap-2 sm:gap-4 shrink-0">
            <div className="hidden sm:block">
              <RoleSwitcher />
            </div>

            <div className="flex items-center gap-2 sm:gap-2.5 sm:pl-3 sm:border-l sm:border-[#E1EAF4]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={CURRENT_STUDENT.avatar}
                alt={CURRENT_STUDENT.name}
                className="w-9 h-9 rounded-full object-cover border-2 border-[#E1EAF4] shrink-0"
              />
              <div className="hidden sm:flex flex-col">
                <span className="text-[13px] font-bold text-[#102A56] leading-tight">
                  {CURRENT_STUDENT.name}
                </span>
                <span className="text-[11px] text-[#7186A5] leading-tight">
                  {CURRENT_STUDENT.pgName}
                </span>
              </div>
            </div>
          </div>
        </div>
      </nav>

      {/* Mobile Navigation Drawer */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-50 md:hidden bg-[#102A56]/40 backdrop-blur-xs"
          onClick={() => setMobileNavOpen(false)}
        >
          <aside
            className="w-[min(280px,85vw)] h-dvh bg-white shadow-2xl p-4 flex flex-col gap-4 animate-in slide-in-from-left duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#E1EAF4]">
              <div>
                <p className="text-sm font-extrabold text-[#102A56]">
                  {CURRENT_STUDENT.name}
                </p>
                <p className="text-xs text-[#7186A5]">{CURRENT_STUDENT.pgName}</p>
              </div>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-[#7186A5] hover:bg-[#F5F8FC]"
                aria-label="Close menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="space-y-1.5" aria-label="Student mobile navigation">
              <Link
                href="/student/complaints"
                onClick={() => setMobileNavOpen(false)}
                className={`flex items-center gap-3 px-3.5 min-h-[44px] rounded-xl text-sm font-semibold ${
                  pathname.startsWith('/student/complaints')
                    ? 'bg-[#0F8B83] text-white'
                    : 'text-[#102A56] hover:bg-[#F5F8FC]'
                }`}
              >
                <MessageSquare className="w-4 h-4" />
                My Complaints
              </Link>
              <div className="flex items-center gap-3 px-3.5 min-h-[44px] rounded-xl text-sm font-medium text-[#7186A5] bg-[#F5F8FC]">
                <BedDouble className="w-4 h-4" />
                Room 204
              </div>
            </nav>

            <div className="pt-3 border-t border-[#E1EAF4] sm:hidden">
              <RoleSwitcher />
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 pb-[env(safe-area-inset-bottom,16px)]">
        {children}
      </main>
    </div>
  );
}
