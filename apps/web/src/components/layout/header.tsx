
"use client";

import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { useAuth } from "@/features/auth/auth-context";

const navigation = [
  {
    name: "Home",
    href: "/",
    color: "text-violet-700",
    background: "bg-violet-50",
    hover: "hover:bg-violet-50 hover:text-violet-700",
    icon: "home",
  },
  {
    name: "Academics",
    href: "/academics",
    color: "text-blue-700",
    background: "bg-blue-50",
    hover: "hover:bg-blue-50 hover:text-blue-700",
    icon: "academics",
  },
  {
    name: "Clubs",
    href: "/clubs",
    color: "text-emerald-700",
    background: "bg-emerald-50",
    hover: "hover:bg-emerald-50 hover:text-emerald-700",
    icon: "clubs",
  },
  {
    name: "Marketplace",
    href: "/marketplace",
    color: "text-orange-700",
    background: "bg-orange-50",
    hover: "hover:bg-orange-50 hover:text-orange-700",
    icon: "marketplace",
  },
  {
    name: "Merchandise",
    href: "/merchandise",
    color: "text-purple-700",
    background: "bg-purple-50",
    hover: "hover:bg-purple-50 hover:text-purple-700",
    icon: "merchandise",
  },
  {
    name: "Events",
    href: "/events",
    color: "text-amber-700",
    background: "bg-amber-50",
    hover: "hover:bg-amber-50 hover:text-amber-700",
    icon: "events",
  },
  {
    name: "News",
    href: "/news",
    color: "text-pink-700",
    background: "bg-pink-50",
    hover: "hover:bg-pink-50 hover:text-pink-700",
    icon: "news",
  },
] as const;

type NavigationIconName =
  (typeof navigation)[number]["icon"];

function NavigationIcon({
  name,
}: {
  name: NavigationIconName;
}) {
  const common = {
    width: 18,
    height: 18,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true as const,
  };

  switch (name) {
    case "home":
      return (
        <svg {...common}>
          <path d="m3 10 9-7 9 7" />
          <path d="M5 9v12h14V9" />
          <path d="M9 21v-7h6v7" />
        </svg>
      );

    case "academics":
      return (
        <svg {...common}>
          <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
          <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z" />
          <path d="M8 7h8M8 11h7" />
        </svg>
      );

    case "clubs":
      return (
        <svg {...common}>
          <path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
          <circle cx="10" cy="7" r="4" />
          <path d="M20 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );

    case "marketplace":
      return (
        <svg {...common}>
          <path d="M3 10h18l-2-7H5l-2 7Z" />
          <path d="M5 10v11h14V10" />
          <path d="M9 21v-7h6v7" />
          <path d="M3 10a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0" />
        </svg>
      );

    case "merchandise":
      return (
        <svg {...common}>
          <path d="M6 7h12l1 14H5L6 7Z" />
          <path d="M9 7a3 3 0 0 1 6 0" />
        </svg>
      );

    case "events":
      return (
        <svg {...common}>
          <rect x="3" y="5" width="18" height="16" rx="2" />
          <path d="M16 3v4M8 3v4M3 10h18" />
          <path d="m9 15 2 2 4-4" />
        </svg>
      );

    case "news":
      return (
        <svg {...common}>
          <path d="M4 4h16v16H4z" />
          <path d="M8 8h8M8 12h8M8 16h5" />
        </svg>
      );
  }
}

function isActiveRoute(pathname: string, href: string) {
  if (href === "/") {
    return pathname === "/";
  }

  return pathname === href || pathname.startsWith(`${href}/`);
}

export function Header() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();

  const { user, isAuthenticated, loading, logout } = useAuth();

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/95 backdrop-blur-xl">
      <div className="mx-auto flex h-[76px] max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:h-20 lg:px-8">
        {/* Logo */}
        <Link
          href="/"
          aria-label="Engineering Hub home"
          className="group flex shrink-0 items-center rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-4"
        >
          <Image
            src="/images/eee-chuka-logo.png"
            alt="Electrical and Electronic Engineering, Chuka University"
            width={170}
            height={70}
            className="h-12 w-auto object-contain transition-transform duration-300 group-hover:scale-[1.02] sm:h-14"
            priority
          />
        </Link>

        {/* Desktop Navigation */}
        <nav
          aria-label="Main navigation"
          className="hidden items-center gap-1 xl:flex"
        >
          {navigation.map((item) => {
            const active = isActiveRoute(pathname, item.href);

            return (
              <Link
                key={item.name}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={[
                  "inline-flex items-center gap-2 rounded-xl px-3 py-2.5",
                  "text-[13px] font-semibold transition-colors duration-200",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500",
                  active
                    ? `${item.background} ${item.color}`
                    : `text-slate-600 ${item.hover}`,
                ].join(" ")}
              >
                <NavigationIcon name={item.icon} />
                <span>{item.name}</span>
              </Link>
            );
          })}
        </nav>

        {/* Desktop Authentication */}
        <div className="hidden shrink-0 items-center gap-3 xl:flex">
          {!loading && isAuthenticated ? (
            <>
              <div className="hidden max-w-36 items-center gap-2 2xl:flex">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-violet-100 text-sm font-bold text-violet-800">
                  {user?.name?.charAt(0)?.toUpperCase() || "U"}
                </span>

                <span className="truncate text-sm font-medium text-slate-600">
                  {user?.name}
                </span>
              </div>

              <button
                type="button"
                onClick={logout}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:border-violet-200 hover:bg-violet-50 hover:text-violet-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
              >
                Logout
              </button>
            </>
          ) : (
            !loading && (
              <Link
                href="/auth/login"
                className="rounded-xl bg-violet-700 px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-violet-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2"
              >
                Login
              </Link>
            )
          )}
        </div>

        {/* Mobile Menu Button */}
        <button
          type="button"
          onClick={() => setMobileOpen((open) => !open)}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-700 transition-colors hover:border-violet-200 hover:bg-violet-50 hover:text-violet-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 xl:hidden"
          aria-label={mobileOpen ? "Close navigation" : "Open navigation"}
          aria-expanded={mobileOpen}
          aria-controls="mobile-navigation"
        >
          {mobileOpen ? (
            <svg
              width="23"
              height="23"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="m18 6-12 12M6 6l12 12" />
            </svg>
          ) : (
            <svg
              width="23"
              height="23"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          )}
        </button>
      </div>

      {/* Mobile Navigation */}
      {mobileOpen && (
        <div
          id="mobile-navigation"
          className="border-t border-slate-100 bg-white shadow-xl shadow-slate-900/5 xl:hidden"
        >
          <nav
            aria-label="Mobile navigation"
            className="mx-auto flex max-w-[1440px] flex-col gap-1 px-4 py-4 sm:px-6"
          >
            {navigation.map((item) => {
              const active = isActiveRoute(pathname, item.href);

              return (
                <Link
                  key={item.name}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  onClick={() => setMobileOpen(false)}
                  className={[
                    "flex items-center justify-between rounded-xl px-4 py-3.5",
                    "text-sm font-semibold transition-colors duration-200",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500",
                    active
                      ? `${item.background} ${item.color}`
                      : `text-slate-700 ${item.hover}`,
                  ].join(" ")}
                >
                  <span className="flex items-center gap-3">
                    <NavigationIcon name={item.icon} />
                    {item.name}
                  </span>

                  <svg
                    width="17"
                    height="17"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="m9 18 6-6-6-6" />
                  </svg>
                </Link>
              );
            })}

            <div className="my-3 border-t border-slate-100" />

            {!loading && isAuthenticated ? (
              <div className="flex items-center justify-between gap-3 px-3 py-2">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-violet-100 font-bold text-violet-800">
                    {user?.name?.charAt(0)?.toUpperCase() || "U"}
                  </span>

                  <div className="min-w-0">
                    <p className="text-xs text-slate-500">
                      Signed in as
                    </p>

                    <p className="truncate text-sm font-semibold text-slate-800">
                      {user?.name}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    logout();
                  }}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:border-violet-200 hover:bg-violet-50 hover:text-violet-800"
                >
                  Logout
                </button>
              </div>
            ) : (
              !loading && (
                <Link
                  href="/auth/login"
                  onClick={() => setMobileOpen(false)}
                  className="mt-1 flex items-center justify-center rounded-xl bg-violet-700 px-5 py-3.5 text-sm font-bold text-white transition-colors hover:bg-violet-800"
                >
                  Login to Engineering Hub
                </Link>
              )
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
