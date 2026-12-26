
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ThemeSwitcher } from "@/components/theme/theme-switcher";

const links = [
  { name: "Browse", href: "/marketplace", icon: "store" },
  { name: "Sell", href: "/marketplace/products/new", icon: "plus" },
  { name: "My listings", href: "/marketplace/my-products", icon: "package" },
] as const;

type IconName = "store" | "plus" | "package" | "home" | "menu" | "bell";

function MarketIcon({
  name,
  size = 20,
}: {
  name: IconName;
  size?: number;
}) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true as const,
  };

  switch (name) {
    case "store":
      return (
        <svg {...common}>
          <path d="M3 10h18l-1.5-6h-15L3 10Z" />
          <path d="M5 10v10h14V10" />
          <path d="M9 20v-6h6v6" />
          <path d="M3 10a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0" />
        </svg>
      );
    case "plus":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 8v8M8 12h8" />
        </svg>
      );
    case "package":
      return (
        <svg {...common}>
          <path d="m12 3 9 5-9 5-9-5 9-5Z" />
          <path d="m3 8 9 5 9-5v9l-9 5-9-5V8Z" />
          <path d="M12 13v9" />
        </svg>
      );
    case "home":
      return (
        <svg {...common}>
          <path d="m3 10 9-7 9 7" />
          <path d="M5 9v12h14V9" />
          <path d="M9 21v-7h6v7" />
        </svg>
      );
    case "bell":
      return (
        <svg {...common}>
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
          <path d="M10 21h4" />
        </svg>
      );
    case "menu":
      return (
        <svg {...common}>
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
      );
  }
}

function isActiveRoute(pathname: string, href: string) {
  if (href === "/marketplace") {
    return pathname === href;
  }

  return pathname === href || pathname.startsWith(`${href}/`);
}

export default function MarketplaceNavigation() {
  const pathname = usePathname();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  useEffect(() => {
    let active = true;

    void Promise.resolve().then(() => {
      if (!active) return;
      setMobileOpen(false);
      setNotificationsOpen(false);
    });

    return () => {
      active = false;
    };
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen && !notificationsOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMobileOpen(false);
        setNotificationsOpen(false);
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileOpen, notificationsOpen]);

  return (
    <>
      <header className="sticky top-0 z-40 w-full border-b border-[#E9DED0] bg-[#FFFCF4] text-[#211A15] shadow-sm">
        <div className="mx-auto hidden h-[88px] max-w-7xl items-center px-6 xl:flex">
          <Link
            href="/"
            aria-label="Engineering Hub Home"
            className="mr-4 flex h-10 w-10 items-center justify-center rounded-xl text-[#75685D] transition hover:bg-[#FF6115]/10 hover:text-[#C74708]"
          >
            <MarketIcon name="home" />
          </Link>

          <nav
            aria-label="Marketplace navigation"
            className="flex flex-1 justify-end gap-2"
          >
            <Link
              href="/marketplace"
              className={`rounded-xl px-3 py-2.5 text-sm font-semibold ${
                isActiveRoute(pathname, "/marketplace")
                  ? "bg-[#FF6115]/10 text-[#C74708]"
                  : "text-[#75685D] hover:text-[#C74708]"
              }`}
            >
              <span className="flex items-center gap-2">
                <MarketIcon name="store" size={18} />
                Browse
              </span>
            </Link>
          </nav>

          <Link
            href="/marketplace"
            aria-label="Marketplace home"
            className="mx-8 flex min-w-[200px] flex-col items-center"
          >
            <span className="text-xl font-black tracking-tight">
              MARKET<span className="text-[#FF6115]">PLACE</span>
            </span>
            <span className="mt-1 text-[10px] font-bold tracking-[0.18em] text-[#75685D]">
              ENGINEERING HUB
            </span>
          </Link>

          <nav
            aria-label="Seller navigation"
            className="flex flex-1 items-center gap-2"
          >
            {links.slice(1).map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded-xl px-3 py-2.5 text-sm font-semibold ${
                  isActiveRoute(pathname, link.href)
                    ? "bg-[#FF6115]/10 text-[#C74708]"
                    : "text-[#75685D] hover:text-[#C74708]"
                }`}
              >
                <span className="flex items-center gap-2">
                  <MarketIcon name={link.icon} size={18} />
                  {link.name}
                </span>
              </Link>
            ))}
          </nav>

          <div className="mr-2"><ThemeSwitcher compact /></div>
          <div className="relative ml-3">
            <button
              type="button"
              aria-label="Notifications"
              aria-expanded={notificationsOpen}
              onClick={() => setNotificationsOpen((open) => !open)}
              className="flex h-10 w-10 items-center justify-center rounded-xl text-[#75685D] hover:bg-[#FF6115]/10 hover:text-[#C74708]"
            >
              <MarketIcon name="bell" />
            </button>

            {notificationsOpen && (
              <div className="absolute right-0 top-full z-[60] mt-2 w-72 rounded-xl border border-[#E9DED0] bg-white p-4 shadow-xl">
                <div className="flex items-center justify-between">
                  <h2 className="font-bold">Notifications</h2>
                  <button
                    type="button"
                    onClick={() => setNotificationsOpen(false)}
                    className="text-sm text-[#75685D]"
                  >
                    Close
                  </button>
                </div>
                <div className="py-6 text-center">
                  <MarketIcon name="bell" size={26} />
                  <p className="mt-3 text-sm font-semibold">
                    You&apos;re all caught up
                  </p>
                  <p className="mt-1 text-xs text-[#75685D]">
                    Marketplace notifications will appear here when connected.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="mx-auto max-w-7xl px-4 py-3 md:hidden">
          <div className="flex items-center justify-between gap-3">
            <Link
              href="/marketplace"
              className="flex min-w-0 items-center gap-2"
            >
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#FF6115] text-white">
                <MarketIcon name="store" />
              </span>
              <span className="truncate text-sm font-black tracking-wide">
                MARKET<span className="text-[#FF6115]">PLACE</span>
              </span>
            </Link>

            <div className="flex shrink-0 items-center gap-1">
              <ThemeSwitcher compact />
              <button
                type="button"
                aria-label="Notifications"
                aria-expanded={notificationsOpen}
                onClick={() => setNotificationsOpen((open) => !open)}
                className="flex h-10 w-10 items-center justify-center rounded-lg hover:bg-[#FF6115]/10"
              >
                <MarketIcon name="bell" />
              </button>

              <button
                type="button"
                aria-label={mobileOpen ? "Close menu" : "Open menu"}
                aria-expanded={mobileOpen}
                onClick={() => setMobileOpen((open) => !open)}
                className="flex h-10 w-10 items-center justify-center rounded-lg hover:bg-[#FF6115]/10"
              >
                {mobileOpen ? "×" : <MarketIcon name="menu" size={22} />}
              </button>
            </div>
          </div>

          {notificationsOpen && (
            <div className="mt-3 rounded-xl border border-[#E9DED0] bg-white p-4">
              <div className="flex items-center justify-between">
                <h2 className="font-bold">Notifications</h2>
                <button
                  type="button"
                  onClick={() => setNotificationsOpen(false)}
                  className="text-sm text-[#75685D]"
                >
                  Close
                </button>
              </div>
              <p className="mt-3 text-sm font-semibold">
                You&apos;re all caught up
              </p>
              <p className="mt-1 text-xs text-[#75685D]">
                Marketplace notifications will appear here when connected.
              </p>
            </div>
          )}
        </div>

        <div className="mx-auto hidden min-h-[76px] max-w-7xl items-center justify-between gap-3 px-4 py-3 md:flex xl:hidden">
          <Link href="/marketplace" className="font-black tracking-tight">
            MARKET<span className="text-[#FF6115]">PLACE</span>
          </Link>

          <nav
            aria-label="Tablet marketplace navigation"
            className="flex items-center gap-2"
          >
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded-lg px-3 py-2 text-xs font-semibold ${
                  isActiveRoute(pathname, link.href)
                    ? "bg-[#FF6115]/10 text-[#C74708]"
                    : "text-[#75685D]"
                }`}
              >
                {link.name}
              </Link>
            ))}
          </nav>
        </div>
      </header>

      {mobileOpen && (
        <div className="fixed inset-0 z-[70] md:hidden">
          <button
            type="button"
            aria-label="Close marketplace menu"
            onClick={() => setMobileOpen(false)}
            className="absolute inset-0 h-full w-full bg-[#211A15]/45"
          />

          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Marketplace menu"
            className="absolute right-0 top-0 flex h-[100dvh] w-[min(84vw,350px)] flex-col bg-[#FFFCF4] text-[#211A15] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#E9DED0] p-5">
              <div>
                <h2 className="font-black">Marketplace</h2>
                <p className="mt-1 text-xs text-[#75685D]">
                  Buy, sell and discover
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-semibold text-[#75685D]"
              >
                Close
              </button>
            </div>

            <nav className="flex-1 space-y-1 overflow-y-auto p-4">
              {links.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-3 rounded-xl px-4 py-3.5 text-sm font-semibold ${
                    isActiveRoute(pathname, link.href)
                      ? "bg-[#FF6115]/10 text-[#C74708]"
                      : "text-[#75685D] hover:bg-[#FF6115]/5"
                  }`}
                >
                  <MarketIcon name={link.icon} size={19} />
                  {link.name}
                </Link>
              ))}

              <div className="my-3 border-t border-[#E9DED0]" />

              <Link
                href="/"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-3 rounded-xl px-4 py-3.5 text-sm font-semibold text-[#75685D]"
              >
                <MarketIcon name="home" size={19} />
                Engineering Hub Home
              </Link>
            </nav>

            <div className="border-t border-[#E9DED0] p-5">
              <div className="mb-4"><ThemeSwitcher /></div>
              <p className="text-xs leading-5 text-[#75685D]">
                Discover great finds and connect with your campus community.
              </p>
            </div>
          </aside>
        </div>
      )}

      <nav
        aria-label="Mobile marketplace navigation"
        className="fixed inset-x-0 bottom-0 z-50 border-t border-[#E9DED0] bg-[#FFFCF4] px-1 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-8px_30px_rgba(33,26,21,0.07)] md:hidden"
      >
        <div className="mx-auto grid max-w-lg grid-cols-4">
          {links.map((link) => {
            const active = isActiveRoute(pathname, link.href);

            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className={`flex min-w-0 flex-col items-center justify-center gap-1 rounded-xl px-1 py-1.5 text-[10px] font-semibold ${
                  active ? "text-[#C74708]" : "text-[#75685D]"
                }`}
              >
                <span
                  className={`flex h-8 w-12 items-center justify-center rounded-full ${
                    active ? "bg-[#FF6115]/10" : ""
                  }`}
                >
                  <MarketIcon name={link.icon} size={20} />
                </span>
                <span className="max-w-full truncate">{link.name}</span>
              </Link>
            );
          })}

          <button
            type="button"
            onClick={() => setMobileOpen((open) => !open)}
            aria-expanded={mobileOpen}
            className={`flex min-w-0 flex-col items-center justify-center gap-1 rounded-xl px-1 py-1.5 text-[10px] font-semibold ${
              mobileOpen ? "text-[#C74708]" : "text-[#75685D]"
            }`}
          >
            <span
              className={`flex h-8 w-12 items-center justify-center rounded-full ${
                mobileOpen ? "bg-[#FF6115]/10" : ""
              }`}
            >
              <MarketIcon name="menu" size={20} />
            </span>
            <span>More</span>
          </button>
        </div>
      </nav>
    </>
  );
}
