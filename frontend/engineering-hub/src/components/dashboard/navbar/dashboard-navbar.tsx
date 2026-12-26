
"use client";

import { ThemeSwitcher } from "@/components/theme/theme-switcher";

type DashboardNavbarProps = {
  title: string;
  description?: string;
  userName?: string;
  roleLabel: string;
  onMenuClick: () => void;
};

export default function DashboardNavbar({
  title,
  description,
  userName,
  roleLabel,
  onMenuClick,
}: DashboardNavbarProps) {
  const initials = (userName || "User")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  return (
   
<header className="fixed left-0 right-0 top-0 z-30 flex h-[82px] w-full items-center justify-between border-b border-[#EEEAF5] bg-white/95 px-3 backdrop-blur-xl sm:px-6 lg:left-[calc(250px+1.25rem)] lg:right-[1.25rem] lg:top-[1.25rem] lg:w-auto lg:rounded-tr-2xl">

      <div className="flex min-w-0 items-center gap-2 sm:gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Open sidebar"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#EAE5F3] bg-[#F8F6FC] text-lg text-[#292469] transition hover:bg-[#EEE8FA] lg:hidden"
        >
          ☰
        </button>

        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="truncate text-sm font-bold text-[#292469] sm:text-lg">
              {title}
            </h1>
          </div>

          {description && (
            <p className="mt-1 hidden truncate text-[11px] text-slate-400 sm:block">
              {description}
            </p>
          )}
        </div>
      </div>

      <div className="ml-2 flex shrink-0 items-center gap-2 sm:gap-4">
        <ThemeSwitcher compact />
        <div className="hidden h-9 w-40 items-center gap-2 rounded-xl border border-[#F0EDF5] bg-[#FAF9FC] px-3 lg:flex xl:w-52">
          <span className="text-base text-slate-400">⌕</span>
          <input
            type="search"
            placeholder="Search..."
            aria-label="Search dashboard"
            className="w-full bg-transparent text-xs text-slate-700 outline-none placeholder:text-slate-400"
          />
        </div>

        <button
          type="button"
          aria-label="Notifications"
          title="Notifications"
          className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-[#F0EDF5] bg-white text-base text-[#292469] transition hover:bg-[#F8F6FC]"
        >
          ♧
          <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-[#9274D5]" />
        </button>

        <div className="h-8 border-l border-[#EEEAF5]" />

        <div className="flex items-center gap-2">
          <div className="hidden text-right sm:block">
            <p className="max-w-36 truncate text-xs font-bold text-slate-800">
              {userName || "Account"}
            </p>
            <p className="mt-1 text-[10px] text-slate-400">
              {roleLabel}
            </p>
          </div>

          <div className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#E8E0F5] bg-gradient-to-br from-[#9274D5] to-[#292469] text-[11px] font-bold text-white shadow-sm">
            {initials || "U"}
          </div>
        </div>
      </div>
    </header>
  );
}
