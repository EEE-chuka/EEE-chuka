"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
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

type NavigationIconName = (typeof navigation)[number]["icon"];

function NavigationIcon({ name }: { name: NavigationIconName }) {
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
  const [tabletFullNav, setTabletFullNav] = useState(false);
  const headerContentRef = useRef<HTMLDivElement>(null);
  const logoRef = useRef<HTMLAnchorElement>(null);
  const tabletMeasureRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  const { user, isAuthenticated, loading, logout } = useAuth();

  useEffect(() => {
    if (!mobileOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMobileOpen(false);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileOpen]);
  useEffect(() => {
    const container = headerContentRef.current;
    const logo = logoRef.current;
    const measure = tabletMeasureRef.current;

    if (!container || !logo || !measure) return;

    const observer = new ResizeObserver(() => {
      const availableWidth =
        container.clientWidth - logo.getBoundingClientRect().width - 48;

      setTabletFullNav(measure.scrollWidth <= availableWidth);
    });

    observer.observe(container);
    observer.observe(logo);

    return () => observer.disconnect();
  }, []);
  return (
    <>
      <header className="fixed inset-x-0 top-0 z-60 border-b border-slate-200/80 bg-white/95 backdrop-blur-xl">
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

          <nav
            aria-label="Tablet navigation"
            className="hidden min-w-0 flex-1 items-center justify-end gap-1 md:flex xl:hidden"
          >
            {tabletFullNav ? (
              navigation.map((item) => {
                const active = isActiveRoute(pathname, item.href);

                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={[
                      "inline-flex shrink-0 items-center gap-1.5 rounded-xl px-2 py-2",
                      "text-xs font-semibold transition-colors",
                      active
                        ? `${item.background} ${item.color}`
                        : `text-slate-600 ${item.hover}`,
                    ].join(" ")}
                  >
                    <NavigationIcon name={item.icon} />
                    <span>{item.name}</span>
                  </Link>
                );
              })
            ) : (
              <>
                {navigation
                  .filter((item) =>
                    ["Home", "Academics", "Clubs", "Marketplace"].includes(
                      item.name,
                    ),
                  )
                  .map((item) => {
                    const active = isActiveRoute(pathname, item.href);

                    return (
                      <Link
                        key={item.name}
                        href={item.href}
                        aria-current={active ? "page" : undefined}
                        className={[
                          "inline-flex shrink-0 items-center gap-1.5 rounded-xl px-2 py-2",
                          "text-xs font-semibold transition-colors",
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

                <button
                  type="button"
                  onClick={() => setMobileOpen(true)}
                  aria-expanded={mobileOpen}
                  aria-controls="mobile-navigation"
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl px-2 py-2 text-xs font-semibold text-slate-600 hover:bg-violet-50 hover:text-violet-700"
                >
                  <span>More</span>
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    aria-hidden="true"
                  >
                    <path d="m6 9 6 6 6-6" />
                  </svg>
                </button>
              </>
            )}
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
          <div
            ref={tabletMeasureRef}
            aria-hidden="true"
            className="invisible pointer-events-none absolute left-0 top-0 flex w-max items-center gap-1 whitespace-nowrap"
          >
            {navigation.map((item) => (
              <span
                key={item.name}
                className="inline-flex items-center gap-2 rounded-xl px-3 py-2.5 text-[13px] font-semibold"
              >
                <NavigationIcon name={item.icon} />
                {item.name}
              </span>
            ))}
          </div>
        </div>

        {/* Mobile Navigation */}
        {true && (
          <div
            className={`fixed inset-0 z-[70] xl:hidden ${
              mobileOpen ? "visible" : "invisible pointer-events-none"
            }`}
            aria-hidden={!mobileOpen}
          >
            {/* Backdrop */}
            <button
              type="button"
              aria-label="Close navigation"
              tabIndex={mobileOpen ? 0 : -1}
              onClick={() => setMobileOpen(false)}
              className={`fixed inset-0 z-0 h-dvh w-screen bg-slate-950/45 transition-opacity duration-300 ${
                mobileOpen ? "opacity-100" : "opacity-0"
              }`}
            />

            {/* Right-side drawer */}
            <aside
              id="mobile-navigation"
              aria-label="Mobile navigation"
              aria-modal={mobileOpen ? true : undefined}
              role="dialog"
              className={`absolute right-0 top-0 z-10 flex h-[100dvh] w-[min(82vw,340px)] flex-col bg-white shadow-2xl transition-transform duration-300 ease-out  ${
                mobileOpen ? "translate-x-0" : "translate-x-full"
              }`}
            >
              {/* Drawer header */}
              <div className="flex items-center justify-between border-b border-slate-100 px-5 py-5">
                <Link
                  href="/"
                  onClick={() => setMobileOpen(false)}
                  className="flex min-w-0 items-center gap-3"
                >
                  <Image
                    src="/images/eee-chuka-logo.png"
                    alt="Engineering Hub"
                    width={120}
                    height={50}
                    className="h-10 w-auto object-contain"
                  />
                </Link>

                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close navigation"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-600 transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
                >
                  <svg
                    width="22"
                    height="22"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    aria-hidden="true"
                  >
                    <path d="m18 6-12 12M6 6l12 12" />
                  </svg>
                </button>
              </div>

              {/* Navigation links */}
              <nav className="flex-1 space-y-1 overflow-y-auto px-4 py-5">
                <p className="mb-3 px-3 text-xs font-bold uppercase tracking-[0.16em] text-slate-400">
                  Explore Engineering Hub
                </p>

                {navigation.map((item) => {
                  const active = isActiveRoute(pathname, item.href);

                  return (
                    <Link
                      key={item.name}
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      onClick={() => setMobileOpen(false)}
                      className={[
                        "flex items-center justify-between gap-3 rounded-xl px-4 py-3.5",
                        "text-sm font-semibold transition-colors",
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
              </nav>

              {/* Authentication footer */}
              <div className="shrink-0 border-t border-slate-100 bg-white p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
                {!loading && isAuthenticated ? (
                  <div className="space-y-3">
                    {/* Minimal signed-in profile */}
                    <div className="flex min-w-0 items-center gap-3 rounded-xl bg-violet-50 p-3">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-violet-100 text-base font-bold text-violet-800">
                        {user?.name?.charAt(0)?.toUpperCase() || "U"}
                      </span>

                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium text-slate-500">
                          Signed in as
                        </p>
                        <p className="break-words text-sm font-semibold leading-5 text-slate-800">
                          {user?.name || "User"}
                        </p>
                      </div>
                    </div>

                    {/* Separate logout action */}
                    <button
                      type="button"
                      onClick={() => {
                        setMobileOpen(false);
                        logout();
                      }}
                      className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
                    >
                      <svg
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                        <path d="M16 17l5-5-5-5" />
                        <path d="M21 12H9" />
                      </svg>
                      Log out
                    </button>
                  </div>
                ) : (
                  !loading && (
                    <Link
                      href="/auth/login"
                      onClick={() => setMobileOpen(false)}
                      className="flex w-full items-center justify-center rounded-xl bg-violet-700 px-5 py-3.5 text-sm font-bold text-white transition hover:bg-violet-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
                    >
                      Login to Engineering Hub
                    </Link>
                  )
                )}
              </div>
            </aside>
          </div>
        )}
      </header>

      {/* Mobile bottom navigation */}
      <nav
        aria-label="Primary mobile navigation"
        className="fixed inset-x-0 bottom-0 z-50 border-t border-slate-200/90 bg-white/95 px-1 pt-2 shadow-[0_-8px_30px_rgba(15,23,42,0.06)] backdrop-blur-xl pb-[max(0.5rem,env(safe-area-inset-bottom))] md:hidden"
      >
        <div className="mx-auto grid max-w-lg grid-cols-5">
          {[
            { name: "Home", href: "/", icon: "home" },
            { name: "Academics", href: "/academics", icon: "academics" },
            { name: "Clubs", href: "/clubs", icon: "clubs" },
            { name: "Market", href: "/marketplace", icon: "marketplace" },
          ].map((item) => {
            const active = isActiveRoute(pathname, item.href);

            return (
              <Link
                key={item.name}
                href={item.href}
                aria-current={active ? "page" : undefined}
                onClick={() => setMobileOpen(false)}
                className={`flex min-w-0 flex-col items-center justify-center gap-1 rounded-xl px-1 py-1.5 text-[10px] font-semibold transition-colors ${
                  active
                    ? "text-violet-800"
                    : "text-slate-500 hover:text-violet-700"
                }`}
              >
                <span
                  className={`flex h-8 w-12 items-center justify-center rounded-full transition-colors ${
                    active ? "bg-violet-100" : ""
                  }`}
                >
                  <NavigationIcon name={item.icon as NavigationIconName} />
                </span>
                <span className="truncate">{item.name}</span>
              </Link>
            );
          })}

          <button
            type="button"
            onClick={() => setMobileOpen((open) => !open)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation"
            className={`flex min-w-0 flex-col items-center justify-center gap-1 rounded-xl px-1 py-1.5 text-[10px] font-semibold transition-colors ${
              mobileOpen ||
              !["/", "/academics", "/clubs", "/marketplace"].some((href) =>
                isActiveRoute(pathname, href),
              )
                ? "text-violet-800"
                : "text-slate-500 hover:text-violet-700"
            }`}
          >
            <span
              className={`flex h-8 w-12 items-center justify-center rounded-full ${
                mobileOpen ? "bg-violet-100" : ""
              }`}
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
            </span>
            <span>More</span>
          </button>
        </div>
      </nav>
    </>
  );
}
