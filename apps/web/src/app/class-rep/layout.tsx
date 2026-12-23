"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/features/auth/auth-context";

const navigation = [
  {
    label: "Overview",
    href: "/class-rep",
    icon: "layout-dashboard",
  },
  {
    label: "Timetable",
    href: "/class-rep/timetable",
    icon: "calendar-days",
  },
  {
    label: "Exam Timetable",
    href: "/class-rep/exams",
    icon: "calendar-clock",
  },
  {
    label: "Units",
    href: "/class-rep/units",
    icon: "book-open",
  },
  {
    label: "Class List",
    href: "/class-rep/class-list",
    icon: "users",
  },
  {
    label: "Exam Cards",
    href: "/class-rep/exam-cards",
    icon: "files",
  },
];

export default function ClassRepLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading, isAuthenticated } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const hasAccess =
    user?.organizationRoles?.includes("CLASS_REP") ||
    user?.platformRole === "SUPER_ADMIN";

  useEffect(() => {
    if (loading) return;

    if (!isAuthenticated || !hasAccess) {
      router.replace("/academics");
    }
  }, [loading, isAuthenticated, hasAccess, router]);

  if (loading || !isAuthenticated || !hasAccess) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F5F8FC]">
        <div className="text-center">
          <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-slate-200 border-t-[#29258F]" />
          <p className="mt-4 text-sm text-slate-500">
            Preparing your workspace...
          </p>
        </div>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-[#F5F8FC] text-[#172033]">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-slate-200 bg-white lg:flex">
        <Link
          href="/class-rep"
          className="flex h-20 items-center gap-3 border-b border-slate-100 px-6"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#29258F] text-white">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              className="h-6 w-6"
              aria-hidden="true"
            >
              <path d="M12 3 3.5 7.5 12 12l8.5-4.5L12 3Z" />
              <path d="m5 10.5 7 3.8 7-3.8M5 14.5l7 3.8 7-3.8M3.5 7.5v9L12 21l8.5-4.5v-9" />
            </svg>
          </div>
          <div>
            <p className="text-base font-extrabold tracking-tight">
              Engineering Hub
            </p>
            <p className="mt-0.5 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
              Class operations
            </p>
          </div>
        </Link>

        <div className="px-4 pb-2 pt-7">
          <p className="px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
            Workspace
          </p>
        </div>

        <nav
          aria-label="Class representative navigation"
          className="flex-1 space-y-1 overflow-y-auto px-3"
        >
          {navigation.map((item) => {
            const active =
              item.href === "/class-rep"
                ? pathname === item.href
                : pathname === item.href ||
                  pathname.startsWith(`${item.href}/`);

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                aria-current={active ? "page" : undefined}
                className={`group flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition ${
                  active
                    ? "bg-indigo-50 text-[#29258F]"
                    : "text-slate-600 hover:bg-slate-50 hover:text-[#29258F]"
                }`}
              >
                <span
                  className={`h-5 w-1 shrink-0 rounded-full ${
                    active ? "bg-[#29258F]" : "bg-transparent"
                  }`}
                />
                <NavigationIcon name={item.icon} />
                <span>{item.label}</span>
                {active && (
                  <span className="ml-auto h-1.5 w-1.5 rounded-full bg-[#6C7EEA]" />
                )}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-slate-100 p-4">
          <div className="rounded-xl bg-[#F5F8FC] p-4">
            <p className="text-xs font-semibold text-slate-500">Signed in as</p>
            <p className="mt-1 truncate text-sm font-bold text-[#172033]">
              {user?.name ?? "Representative"}
            </p>
            <p className="mt-1 text-xs text-slate-500">Class Representative</p>
          </div>
          <Link
            href="/academics"
            className="mt-3 flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-500 transition hover:bg-slate-50 hover:text-[#29258F]"
          >
            <span aria-hidden="true">←</span>
            Back to Academics
          </Link>
        </div>
      </aside>

      <div className="min-w-0 lg:pl-64">
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
          <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-[#29258F] lg:hidden">
                <NavigationIcon name="layout-dashboard" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-[#172033]">
                  Class Operations
                </p>
                <p className="truncate text-xs text-slate-500">
                  Manage your assigned class
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-3">
              <span className="hidden text-sm font-medium text-slate-600 sm:block">
                {user?.name}
              </span>
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#29258F] text-sm font-bold text-white">
                {user?.name?.trim().charAt(0).toUpperCase() || "R"}
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen((open) => !open)}
                aria-label={
                  mobileMenuOpen ? "Close navigation" : "Open navigation"
                }
                aria-expanded={mobileMenuOpen}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 transition hover:bg-slate-50 lg:hidden"
              >
                <span className="text-xl" aria-hidden="true">
                  {mobileMenuOpen ? "×" : "☰"}
                </span>
              </button>
            </div>
          </div>

          {mobileMenuOpen && (
            <nav
              aria-label="Mobile class representative navigation"
              className="space-y-1 border-t border-slate-100 bg-white p-3 lg:hidden"
            >
              {navigation.map((item) => {
                const active =
                  item.href === "/class-rep"
                    ? pathname === item.href
                    : pathname === item.href ||
                      pathname.startsWith(`${item.href}/`);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold ${
                      active
                        ? "bg-indigo-50 text-[#29258F]"
                        : "text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <NavigationIcon name={item.icon} />
                    {item.label}
                  </Link>
                );
              })}
              <Link
                href="/academics"
                className="block rounded-xl px-4 py-3 text-sm font-medium text-slate-500 hover:bg-slate-50"
              >
                Back to Academics
              </Link>
            </nav>
          )}
        </header>

        <div className="mx-auto w-full max-w-[1600px] p-4 sm:p-6 lg:p-8">
          {children}
        </div>
      </div>
    </div>
  );
}

function NavigationIcon({ name }: { name: string }) {
  const shared = {
    className: "h-5 w-5 shrink-0",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.7,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    viewBox: "0 0 24 24",
    "aria-hidden": true as const,
  };

  switch (name) {
    case "layout-dashboard":
      return (
        <svg {...shared}>
          <rect x="3" y="3" width="8" height="8" rx="1.5" />
          <rect x="13" y="3" width="8" height="5" rx="1.5" />
          <rect x="13" y="10" width="8" height="11" rx="1.5" />
          <rect x="3" y="13" width="8" height="8" rx="1.5" />
        </svg>
      );
    case "calendar-days":
    case "calendar-clock":
      return (
        <svg {...shared}>
          <rect x="3" y="5" width="18" height="16" rx="2" />
          <path d="M16 3v4M8 3v4M3 10h18" />
          {name === "calendar-clock" ? (
            <>
              <circle cx="12" cy="15" r="3" />
              <path d="M12 13.5V15l1 1" />
            </>
          ) : (
            <path d="M8 14h.01M12 14h.01M16 14h.01M8 17h.01M12 17h.01" />
          )}
        </svg>
      );
    case "book-open":
      return (
        <svg {...shared}>
          <path d="M12 7v14M12 7C9 4 5 4 3 5v13c3-1 6-1 9 3M12 7c3-3 7-3 9-2v13c-3-1-6-1-9 3" />
        </svg>
      );
    case "users":
      return (
        <svg {...shared}>
          <circle cx="9" cy="8" r="3" />
          <path d="M3 20v-2a6 6 0 0 1 12 0v2M16 5a3 3 0 0 1 0 6M18 14a5 5 0 0 1 3 4v2" />
        </svg>
      );
    case "files":
      return (
        <svg {...shared}>
          <path d="M14 2H6a2 2 0 0 0-2 2v14h11a2 2 0 0 0 2-2V5z" />
          <path d="M14 2v4h4M8 11h5M8 15h5M8 7h2" />
          <path d="M8 18v2a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2V8h-3" />
        </svg>
      );
    default:
      return null;
  }
}
