
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import {
  getDashboardNavigation,
  dashboardRoleLabels,
  type DashboardRole,
  type ClassAssistantPermission,
  type ClassAcademicAvailability,
} from "../dashboard-navigation";

type DashboardSidebarProps = {
  role: DashboardRole;
  mobileOpen: boolean;
  onClose: () => void;
  permissions?: ClassAssistantPermission[];
  isMainRepresentative?: boolean;
  availability?: ClassAcademicAvailability | null;
};

const icons: Record<string, string> = {
  "layout-dashboard": "▦",
  users: "♧",
  "calendar-days": "▦",
  "book-open": "▤",
  "clipboard-list": "▣",
  "folder-open": "▱",
  "building-2": "⌂",
  megaphone: "◉",
  "shield-check": "◇",
  settings: "⚙",
  history: "◷",
  "file-text": "▤",
  "user-cog": "⚙",
};

export default function DashboardSidebar({
  role,
  mobileOpen,
  onClose,
  permissions = [],
  isMainRepresentative = false,
  availability = null,
}: DashboardSidebarProps) {
  const pathname = usePathname();

  const navigation = getDashboardNavigation(role, {
    permissions,
    isMainRepresentative,
    availability,
  });

  const dashboardRoot =
    role === "CLASS_REP"
      ? "/class-rep/dashboard"
      : navigation[0]?.href;

  return (
    <>
      {mobileOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={onClose}
          className="fixed inset-0 z-40 bg-slate-950/40 backdrop-blur-sm lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[230px] flex-col bg-[#9274D5] text-white transition-transform duration-300 lg:w-[250px] lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Compact EEE branding */}
        <div className="flex h-[68px] items-center gap-2.5 border-b border-white/15 px-4 sm:h-[74px] sm:gap-3 sm:px-5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-[10px] font-black tracking-tight text-[#292469] shadow-sm sm:h-9 sm:w-9 sm:text-xs">
            EEE
          </div>

          <div className="min-w-0">
            <h2 className="truncate text-[11px] font-extrabold tracking-wide sm:text-xs">
              ENGINEERING HUB
            </h2>
            <p className="mt-0.5 text-[9px] text-white/75 sm:text-[10px]">
              Chuka University
            </p>
          </div>
        </div>

        {/* Workspace */}
        <div className="px-4 pb-2 pt-6 sm:px-5">
          <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-white/60">
            Workspace
          </p>

          <p className="mt-1.5 text-xs font-semibold sm:text-sm">
            {dashboardRoleLabels[role]}
          </p>
        </div>

        {/* Permission-aware navigation */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-3">
          {navigation.map((item) => {
            const isOverview = item.href === dashboardRoot;

            const isActive = isOverview
              ? pathname === item.href
              : pathname === item.href ||
                pathname.startsWith(`${item.href}/`);

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onClose}
                aria-current={isActive ? "page" : undefined}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs transition-all duration-200 sm:px-4 sm:py-3 sm:text-[13px] ${
                  isActive
                    ? "bg-white font-bold text-[#292469] shadow-md"
                    : "font-medium text-white/85 hover:bg-white/15 hover:text-white"
                }`}
              >
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-base ${
                    isActive
                      ? "bg-[#EDE8FA] text-[#292469]"
                      : "text-white"
                  }`}
                >
                  {icons[item.icon] || "•"}
                </span>

                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Bottom navigation */}
        <div className="border-t border-white/15 px-3 py-3">
          <Link
            href="/"
            onClick={onClose}
            className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-medium text-white/80 transition hover:bg-white/15 hover:text-white sm:px-4 sm:py-3"
          >
            <span className="text-lg">⌂</span>
            Back to Website
          </Link>

          <div className="mt-2 rounded-xl bg-white/15 px-3 py-2.5 sm:p-3">
            <p className="text-[10px] font-bold sm:text-xs">
              Engineering Hub
            </p>
            <p className="mt-1 text-[8px] tracking-wide text-white/70 sm:text-[9px]">
              LEARN • INNOVATE • ENGINEER
            </p>
          </div>
        </div>
      </aside>
    </>
  );
}

