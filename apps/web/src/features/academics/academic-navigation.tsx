
"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";



const leftLinks = [
  { name: "Timetable", href: "/academics/timetable" },
  { name: "Resources", href: "/academics/resources" },
];

const rightLinks = [
  { name: "Units", href: "/academics/units" },
  { name: "Exams", href: "/academics/exam-timetable" },
];


const quickLinks = [
  { name: "Overview", href: "/academics/overview" },
  ...leftLinks,
  ...rightLinks,
  { name: "Exam Card", href: "/academics/exam-card" },
  { name: "Engineering Hub Home", href: "/" },
];

function isActiveRoute(pathname: string, href: string) {
    if (href === "/") return pathname === "/";

    return pathname === href || pathname.startsWith(`${href}/`);
}

function BellIcon() {
  return (
    <svg
      width="21"
      height="21"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
      <path d="M10 21h4" />
    </svg>
  );
}


function HomeIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m3 10 9-7 9 7" />
      <path d="M5 9v12h14V9" />
      <path d="M9 21v-7h6v7" />
    </svg>
  );
}


function MenuIcon({ open }: { open: boolean }) {
  return open ? (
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
  ) : (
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
      <path d="M4 7h16M4 12h16M4 17h16" />
    </svg>
  );
}

export default function AcademicNavigation() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  function renderLink(link: (typeof quickLinks)[number]) {
    const active = isActiveRoute(pathname, link.href);

    return (
      <Link
        key={link.href}
        href={link.href}
        aria-current={active ? "page" : undefined}
        onClick={() => setMobileOpen(false)}
        className={[
          "whitespace-nowrap rounded-lg px-3 py-2 text-sm font-semibold",
          "transition-colors focus-visible:outline-none focus-visible:ring-2",
          "focus-visible:ring-[#6C7EEA]",
          active
            ? "bg-white/15 text-white"
            : "text-white/75 hover:bg-white/10 hover:text-white",
        ].join(" ")}
      >
        {link.name}
      </Link>
    );
  }

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#29258F] text-white shadow-sm">
      
        <div className="mx-auto hidden h-[88px] max-w-7xl items-center px-6 lg:flex">
        {/* Home button */}
        <Link
            href="/"
            aria-label="Engineering Hub Home"
            title="Engineering Hub Home"
            className="mr-4 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white/90 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
            <HomeIcon />
        </Link>

        <nav
            aria-label="Academic navigation"
            className="flex flex-1 items-center justify-end gap-2"
        >
            {leftLinks.map(renderLink)}
        </nav>


        <Link
          href="/academics/overview"
          aria-label="Academics overview"
          className="mx-8 flex min-w-[190px] flex-col items-center justify-center rounded-lg px-3 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          <Image
            src="/images/eee-chuka-logo.png"
            alt="Electrical and Electronic Engineering, Chuka University"
            width={120}
            height={48}
            className="h-10 w-auto rounded-sm object-contain"
          />
          <span className="mt-1 text-[10px] font-bold tracking-[0.22em] text-white/85">
            ACADEMICS
          </span>
        </Link>

        <nav
          aria-label="More academic links"
          className="flex flex-1 items-center justify-start gap-2"
        >
          {rightLinks.map(renderLink)}
        </nav>

        <div className="relative ml-4">
          <button
            type="button"
            aria-label="Notifications"
            aria-expanded={notificationsOpen}
            aria-controls="academic-notifications"
            onClick={() => setNotificationsOpen((open) => !open)}
            className="relative flex h-10 w-10 items-center justify-center rounded-xl text-white/90 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <BellIcon />
          </button>

          {notificationsOpen && (
            <div
              id="academic-notifications"
              className="absolute right-0 top-12 z-50 w-80 rounded-2xl border border-slate-200 bg-white p-4 text-[#172033] shadow-xl"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-bold">Notifications</h2>
                <button
                  type="button"
                  onClick={() => setNotificationsOpen(false)}
                  className="rounded-lg px-2 py-1 text-sm text-slate-500 hover:bg-slate-100"
                >
                  Close
                </button>
              </div>

              <div className="py-8 text-center">
                <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[#EEF0FF] text-[#29258F]">
                  <BellIcon />
                </span>
                <p className="mt-3 text-sm font-semibold">
                  You&apos;re all caught up
                </p>
                <p className="mt-1 text-xs leading-5 text-slate-500">
                  Academic announcements and timetable updates will appear
                  here when notifications are connected.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-3 py-3 sm:px-5 lg:hidden">
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/academics/overview"
            aria-label="Academics overview"
            className="flex min-w-0 items-center gap-2"
          >
            <Image
              src="/images/eee-chuka-logo.png"
              alt="Electrical and Electronic Engineering, Chuka University"
              width={100}
              height={42}
              className="h-9 w-auto shrink-0 rounded-sm object-contain"
            />
            <span className="truncate text-xs font-bold tracking-[0.12em]">
              ACADEMICS
            </span>
          </Link>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              aria-label="Notifications"
              aria-expanded={notificationsOpen}
              aria-controls="academic-notifications-mobile"
              onClick={() => setNotificationsOpen((open) => !open)}
              className="flex h-10 w-10 items-center justify-center rounded-lg text-white hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <BellIcon />
            </button>

            <button
              type="button"
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileOpen}
              aria-controls="academic-mobile-menu"
              onClick={() => setMobileOpen((open) => !open)}
              className="flex h-10 w-10 items-center justify-center rounded-lg text-white hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <MenuIcon open={mobileOpen} />
            </button>
          </div>
        </div>

        <nav
          aria-label="Academic quick links"
          className="mt-3 flex gap-1 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {quickLinks.map((link) => {
            const active = isActiveRoute(pathname, link.href);

            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={[
                  "shrink-0 whitespace-nowrap rounded-full px-3 py-2 text-xs font-semibold",
                  "transition-colors",
                  active
                    ? "bg-white text-[#29258F]"
                    : "text-white/80 hover:bg-white/10 hover:text-white",
                ].join(" ")}
              >
                {link.name}
              </Link>
            );
          })}
        </nav>

        {mobileOpen && (
          <nav
            id="academic-mobile-menu"
            aria-label="Academic menu"
            className="mt-3 grid grid-cols-2 gap-2 border-t border-white/15 pt-3"
          >
            {quickLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-white/90 transition hover:bg-white/10"
              >
                {link.name}
              </Link>
            ))}
          </nav>
        )}

        {notificationsOpen && (
          <div
            id="academic-notifications-mobile"
            className="mt-3 rounded-xl border border-white/15 bg-white p-4 text-[#172033] shadow-lg"
          >
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-bold">Notifications</h2>
              <button
                type="button"
                onClick={() => setNotificationsOpen(false)}
                className="text-sm text-slate-500 hover:text-slate-800"
              >
                Close
              </button>
            </div>
            <p className="mt-3 text-sm font-semibold">
              You&apos;re all caught up
            </p>
            <p className="mt-1 text-xs leading-5 text-slate-500">
              Academic announcements and timetable updates will appear here
              when notifications are connected.
            </p>
          </div>
        )}
      </div>
    </header>
  );
}
