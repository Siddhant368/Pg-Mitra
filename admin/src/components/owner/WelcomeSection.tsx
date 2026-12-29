"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import Image from "next/image";
import { Calendar, Moon, Plus, Sun, Sunrise } from "lucide-react";

interface WelcomeSectionProps {
  userName?: string;
}

const noopSubscribe = () => () => {};

function getGreetingSnapshot(): string {
  const now = new Date();
  const hour = now.getHours();
  let greeting = "Good afternoon";
  if (hour < 12) greeting = "Good morning";
  else if (hour >= 17) greeting = "Good evening";
  const todayLabel = now.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
  return `${greeting}|${todayLabel}`;
}

function getGreetingServerSnapshot(): string {
  return "Welcome|";
}

export default function WelcomeSection({ userName }: WelcomeSectionProps) {
  const snapshot = useSyncExternalStore(
    noopSubscribe,
    getGreetingSnapshot,
    getGreetingServerSnapshot
  );
  const [greeting, todayLabel] = snapshot.split("|");

  const GreetingIcon =
    greeting === "Good morning"
      ? Sunrise
      : greeting === "Good evening"
      ? Moon
      : Sun;

  const displayName = userName || "Owner";

  return (
    <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#EAF7F4] via-white to-[#F4FBF9] border border-[#CBE8E1] p-5 sm:p-6 shadow-[0_6px_24px_rgba(15,139,131,0.07)] w-full">
      {/* Subtle Top Mint Accent Line */}
      <div
        aria-hidden="true"
        className="absolute top-0 left-8 right-8 h-[2px] bg-gradient-to-r from-transparent via-[#0F8B83]/45 to-transparent"
      />
      {/* Soft Ambient Glows */}
      <div
        aria-hidden="true"
        className="absolute -top-14 -right-14 w-52 h-52 rounded-full bg-[#34D399]/18 blur-3xl pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="absolute -bottom-10 -left-10 w-36 h-36 rounded-full bg-[#0F8B83]/10 blur-2xl pointer-events-none"
      />

      <div className="relative z-10 flex items-center justify-between gap-5">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/90 border border-[#CBE8E1] text-[#08756E] text-[10.5px] font-bold uppercase tracking-[0.08em] shadow-2xs">
              <GreetingIcon className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              {greeting}
            </span>
            {todayLabel && (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#5E7C76]">
                <Calendar className="w-3 h-3 text-[#0F8B83]" />
                {todayLabel}
              </span>
            )}
          </div>

          <h1 className="text-2xl lg:text-3xl font-black text-[#052E26] tracking-tight truncate">
            {greeting}, {displayName}
          </h1>
          <p className="text-xs sm:text-sm text-[#08756E]/80 mt-1 font-medium max-w-lg">
            Here&apos;s a quick snapshot of your properties, beds, and residents today.
          </p>

          <div className="mt-3.5">
            <Link
              href="/owner/pgs/add"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#063A32] to-[#0F8B83] hover:from-[#04241E] hover:to-[#08756E] text-white text-xs sm:text-sm font-bold shadow-md shadow-[#063A32]/20 hover:shadow-lg hover:shadow-[#063A32]/25 transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] min-h-[42px]"
            >
              <Plus className="w-4 h-4 stroke-[2.5] text-[#34D399]" />
              <span>Add PG</span>
            </Link>
          </div>
        </div>

        {/* Crisp Framed PG Exterior Image (keeps the light airy card layout) */}
        <div className="hidden sm:block shrink-0 p-[1.5px] rounded-2xl bg-gradient-to-br from-[#0F8B83]/40 via-[#CBE8E1] to-[#34D399]/35 shadow-[0_10px_24px_rgba(6,58,50,0.12)]">
          <div className="relative w-44 md:w-52 lg:w-64 h-[126px] rounded-[14.5px] overflow-hidden group">
            <Image
              src="/images/pg-exterior-1.jpg"
              alt="Modern PG Mitra residence"
              fill
              sizes="(max-width: 1024px) 208px, 256px"
              priority
              className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#04241E]/45 via-transparent to-transparent"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
