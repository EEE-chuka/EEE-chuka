"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useAuth } from "@/features/auth/auth-context";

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

function CalendarIcon() {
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
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M16 3v4M8 3v4M3 10h18" />
    </svg>
  );
}

function BookIcon() {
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
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z" />
      <path d="M8 7h8M8 11h7" />
    </svg>
  );
}

function MoreIcon() {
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
      <circle cx="5" cy="12" r="1" />
      <circle cx="12" cy="12" r="1" />
      <circle cx="19" cy="12" r="1" />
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
  const { user } = useAuth();
  const canManageClass =
    user?.organizationRoles?.includes("CLASS_REP") ||
    user?.platformRole === "SUPER_ADMIN";
  const visibleQuickLinks = canManageClass
    ? [...quickLinks, { name: "Class Rep Tools", href: "/class-rep" }]
    : quickLinks;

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
      <div className="mx-auto hidden h-[88px] max-w-7xl items-center px-6 xl:flex">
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
                  Academic announcements and timetable updates will appear here
                  when notifications are connected.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-3 py-3 sm:px-5 md:hidden">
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
              Academic announcements and timetable updates will appear here when
              notifications are connected.
            </p>
          </div>
        )}
      </div>

      {/* Tablet Navigation */}
      <div className="mx-auto hidden min-h-[76px] max-w-7xl items-center gap-3 px-4 py-3 md:flex xl:hidden">
        {/* Academics identity */}
        <Link
          href="/academics/overview"
          aria-label="Academics overview"
          className="flex min-w-0 shrink-0 items-center gap-2 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          <Image
            src="/images/eee-chuka-logo.png"
            alt="Electrical and Electronic Engineering, Chuka University"
            width={100}
            height={42}
            className="h-9 w-auto object-contain"
          />
          <span className="text-[10px] font-bold tracking-[0.12em]">
            ACADEMICS
          </span>
        </Link>

        {/* Primary academic links */}
        <nav
          aria-label="Tablet academic navigation"
          className="flex min-w-0 flex-1 items-center justify-end gap-1"
        >
          {[...leftLinks, ...rightLinks].map((link) => {
            const active = isActiveRoute(pathname, link.href);

            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={[
                  "shrink-0 rounded-lg px-2 py-2 text-xs font-semibold",
                  "transition-colors focus-visible:outline-none",
                  "focus-visible:ring-2 focus-visible:ring-white",
                  active
                    ? "bg-white/15 text-white"
                    : "text-white/75 hover:bg-white/10 hover:text-white",
                ].join(" ")}
              >
                {link.name}
              </Link>
            );
          })}

          {/* More menu */}
          <div className="relative shrink-0">
            <button
              type="button"
              aria-expanded={mobileOpen}
              aria-controls="academic-tablet-more"
              onClick={() => setMobileOpen((open) => !open)}
              className={[
                "rounded-lg px-2 py-2 text-xs font-semibold",
                "text-white/85 transition-colors hover:bg-white/10",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white",
              ].join(" ")}
            >
              More
              <span className="ml-1" aria-hidden="true">
                {mobileOpen ? "−" : "+"}
              </span>
            </button>

            {mobileOpen && (
              <nav
                id="academic-tablet-more"
                aria-label="More academic links"
                className="absolute right-0 top-full z-50 mt-2 w-56 rounded-xl border border-slate-200 bg-white p-2 text-[#172033] shadow-xl"
              >
                {visibleQuickLinks
                  .filter(
                    (link) =>
                      ![
                        "/academics/timetable",
                        "/academics/resources",
                        "/academics/units",
                        "/academics/exam-timetable",
                      ].includes(link.href),
                  )
                  .map((link) => (
                    <Link
                      key={link.href}
                      href={link.href}
                      aria-current={
                        isActiveRoute(pathname, link.href) ? "page" : undefined
                      }
                      onClick={() => setMobileOpen(false)}
                      className={[
                        "block rounded-lg px-3 py-2.5 text-sm font-medium",
                        "transition-colors hover:bg-violet-50 hover:text-violet-800",
                        isActiveRoute(pathname, link.href)
                          ? "bg-violet-50 text-violet-800"
                          : "text-slate-700",
                      ].join(" ")}
                    >
                      {link.name}
                    </Link>
                  ))}
              </nav>
            )}
          </div>
        </nav>

        {/* Tablet notifications */}
        <div className="relative shrink-0">
          <button
            type="button"
            aria-label="Notifications"
            aria-expanded={notificationsOpen}
            aria-controls="academic-notifications-tablet"
            onClick={() => setNotificationsOpen((open) => !open)}
            className="flex h-10 w-10 items-center justify-center rounded-lg text-white/90 transition hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <BellIcon />
          </button>

          {notificationsOpen && (
            <div
              id="academic-notifications-tablet"
              className="absolute right-0 top-12 z-50 w-72 rounded-xl border border-slate-200 bg-white p-4 text-[#172033] shadow-xl"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-bold">Notifications</h2>
                <button
                  type="button"
                  onClick={() => setNotificationsOpen(false)}
                  className="rounded-lg px-2 py-1 text-sm text-slate-500 hover:bg-slate-100"
                >
                  Close
                </button>
              </div>

              <div className="py-6 text-center">
                <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[#EEF0FF] text-[#29258F]">
                  <BellIcon />
                </span>
                <p className="mt-3 text-sm font-semibold">
                  You&apos;re all caught up
                </p>
                <p className="mt-1 text-xs leading-5 text-slate-500">
                  Academic announcements and timetable updates will appear here
                  when notifications are connected.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Mobile More Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-[70] md:hidden">
          <button
            type="button"
            aria-label="Close academic menu"
            onClick={() => setMobileOpen(false)}
            className="absolute inset-0 h-full w-full bg-slate-950/45"
          />

          <aside
            id="academic-mobile-menu"
            role="dialog"
            aria-modal="true"
            aria-label="More academic links"
            className="absolute right-0 top-0 flex h-[100dvh] w-[min(82vw,340px)] flex-col bg-white text-[#172033] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 p-5">
              <div>
                <h2 className="font-bold text-[#29258F]">Academics</h2>
                <p className="mt-1 text-xs text-slate-500">More destinations</p>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close menu"
                className="rounded-lg px-3 py-2 text-slate-600 hover:bg-slate-100"
              >
                Close
              </button>
            </div>

            <nav className="flex-1 space-y-1 overflow-y-auto p-4">
              {visibleQuickLinks
                .filter(
                  (link) =>
                    ![
                      "/academics/overview",
                      "/academics/timetable",
                      "/academics/resources",
                      "/academics/exam-timetable",
                    ].includes(link.href),
                )
                .map((link) => {
                  const active = isActiveRoute(pathname, link.href);

                  return (
                    <Link
                      key={link.href}
                      href={link.href}
                      aria-current={active ? "page" : undefined}
                      onClick={() => setMobileOpen(false)}
                      className={[
                        "block rounded-xl px-4 py-3 text-sm font-semibold",
                        active
                          ? "bg-violet-50 text-violet-800"
                          : "text-slate-700 hover:bg-slate-50",
                      ].join(" ")}
                    >
                      {link.name}
                    </Link>
                  );
                })}
            </nav>
          </aside>
        </div>
      )}

      {/* Fixed Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile academic navigation"
        className="fixed inset-x-0 bottom-0 z-50 border-t border-slate-200/90 bg-white/95 px-1 pt-2 shadow-[0_-8px_30px_rgba(15,23,42,0.06)] backdrop-blur-xl pb-[max(0.5rem,env(safe-area-inset-bottom))] md:hidden"
      >
        <div className="mx-auto grid max-w-lg grid-cols-5">
          {[
            {
              name: "Overview",
              href: "/academics/overview",
              icon: "home",
            },
            {
              name: "Timetable",
              href: "/academics/timetable",
              icon: "calendar",
            },
            {
              name: "Resources",
              href: "/academics/resources",
              icon: "book",
            },
            {
              name: "Exams",
              href: "/academics/exam-timetable",
              icon: "calendar",
            },
          ].map((item) => {
            const active = isActiveRoute(pathname, item.href);

            return (
              <Link
                key={item.name}
                href={item.href}
                aria-current={active ? "page" : undefined}
                onClick={() => setMobileOpen(false)}
                className={[
                  "flex min-w-0 flex-col items-center justify-center gap-1",
                  "rounded-xl px-1 py-1.5 text-[10px] font-semibold",
                  active ? "text-[#29258F]" : "text-slate-500",
                ].join(" ")}
              >
                <span
                  className={[
                    "flex h-8 w-12 items-center justify-center rounded-full",
                    active ? "bg-[#EEF0FF]" : "",
                  ].join(" ")}
                >
                  {item.icon === "home" ? (
                    <HomeIcon />
                  ) : item.icon === "book" ? (
                    <BookIcon />
                  ) : (
                    <CalendarIcon />
                  )}
                </span>
                <span className="truncate">{item.name}</span>
              </Link>
            );
          })}

          <button
            type="button"
            onClick={() => setMobileOpen((open) => !open)}
            aria-expanded={mobileOpen}
            aria-controls="academic-mobile-menu"
            className={[
              "flex min-w-0 flex-col items-center justify-center gap-1",
              "rounded-xl px-1 py-1.5 text-[10px] font-semibold",
              mobileOpen ||
              ![
                "/academics/overview",
                "/academics/timetable",
                "/academics/resources",
                "/academics/exam-timetable",
              ].some((href) => isActiveRoute(pathname, href))
                ? "text-[#29258F]"
                : "text-slate-500",
            ].join(" ")}
          >
            <span
              className={[
                "flex h-8 w-12 items-center justify-center rounded-full",
                mobileOpen ? "bg-[#EEF0FF]" : "",
              ].join(" ")}
            >
              <MoreIcon />
            </span>
            <span>More</span>
          </button>
        </div>
      </nav>

      {/* Mobile More Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-[70] md:hidden">
          <button
            type="button"
            aria-label="Close academic menu"
            onClick={() => setMobileOpen(false)}
            className="absolute inset-0 h-full w-full bg-slate-950/45"
          />

          <aside
            id="academic-mobile-menu"
            role="dialog"
            aria-modal="true"
            aria-label="More academic links"
            className="absolute right-0 top-0 flex h-[100dvh] w-[min(82vw,340px)] flex-col bg-white text-[#172033] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 p-5">
              <div>
                <h2 className="font-bold text-[#29258F]">Academics</h2>
                <p className="mt-1 text-xs text-slate-500">More destinations</p>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close menu"
                className="rounded-lg px-3 py-2 text-slate-600 hover:bg-slate-100"
              >
                Close
              </button>
            </div>

            <nav className="flex-1 space-y-1 overflow-y-auto p-4">
              {visibleQuickLinks
                .filter(
                  (link) =>
                    ![
                      "/academics/overview",
                      "/academics/timetable",
                      "/academics/resources",
                      "/academics/exam-timetable",
                    ].includes(link.href),
                )
                .map((link) => {
                  const active = isActiveRoute(pathname, link.href);

                  return (
                    <Link
                      key={link.href}
                      href={link.href}
                      aria-current={active ? "page" : undefined}
                      onClick={() => setMobileOpen(false)}
                      className={[
                        "block rounded-xl px-4 py-3 text-sm font-semibold",
                        active
                          ? "bg-violet-50 text-violet-800"
                          : "text-slate-700 hover:bg-slate-50",
                      ].join(" ")}
                    >
                      {link.name}
                    </Link>
                  );
                })}
            </nav>
          </aside>
        </div>
      )}

      {/* Fixed Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile academic navigation"
        className="fixed inset-x-0 bottom-0 z-50 border-t border-slate-200/90 bg-white/95 px-1 pt-2 shadow-[0_-8px_30px_rgba(15,23,42,0.06)] backdrop-blur-xl pb-[max(0.5rem,env(safe-area-inset-bottom))] md:hidden"
      >
        <div className="mx-auto grid max-w-lg grid-cols-5">
          {[
            {
              name: "Overview",
              href: "/academics/overview",
              icon: "home",
            },
            {
              name: "Timetable",
              href: "/academics/timetable",
              icon: "calendar",
            },
            {
              name: "Resources",
              href: "/academics/resources",
              icon: "book",
            },
            {
              name: "Exams",
              href: "/academics/exam-timetable",
              icon: "calendar",
            },
          ].map((item) => {
            const active = isActiveRoute(pathname, item.href);

            return (
              <Link
                key={item.name}
                href={item.href}
                aria-current={active ? "page" : undefined}
                onClick={() => setMobileOpen(false)}
                className={[
                  "flex min-w-0 flex-col items-center justify-center gap-1",
                  "rounded-xl px-1 py-1.5 text-[10px] font-semibold",
                  active ? "text-[#29258F]" : "text-slate-500",
                ].join(" ")}
              >
                <span
                  className={[
                    "flex h-8 w-12 items-center justify-center rounded-full",
                    active ? "bg-[#EEF0FF]" : "",
                  ].join(" ")}
                >
                  {item.icon === "home" ? (
                    <HomeIcon />
                  ) : item.icon === "book" ? (
                    <BookIcon />
                  ) : (
                    <CalendarIcon />
                  )}
                </span>
                <span className="truncate">{item.name}</span>
              </Link>
            );
          })}

          <button
            type="button"
            onClick={() => setMobileOpen((open) => !open)}
            aria-expanded={mobileOpen}
            aria-controls="academic-mobile-menu"
            className={[
              "flex min-w-0 flex-col items-center justify-center gap-1",
              "rounded-xl px-1 py-1.5 text-[10px] font-semibold",
              mobileOpen ||
              ![
                "/academics/overview",
                "/academics/timetable",
                "/academics/resources",
                "/academics/exam-timetable",
              ].some((href) => isActiveRoute(pathname, href))
                ? "text-[#29258F]"
                : "text-slate-500",
            ].join(" ")}
          >
            <span
              className={[
                "flex h-8 w-12 items-center justify-center rounded-full",
                mobileOpen ? "bg-[#EEF0FF]" : "",
              ].join(" ")}
            >
              <MoreIcon />
            </span>
            <span>More</span>
          </button>
        </div>
      </nav>

      {/* Mobile More Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-[70] md:hidden">
          <button
            type="button"
            aria-label="Close academic menu"
            onClick={() => setMobileOpen(false)}
            className="absolute inset-0 h-full w-full bg-slate-950/45"
          />

          <aside
            id="academic-mobile-menu"
            role="dialog"
            aria-modal="true"
            aria-label="More academic links"
            className="absolute right-0 top-0 flex h-[100dvh] w-[min(82vw,340px)] flex-col bg-white text-[#172033] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 p-5">
              <div>
                <h2 className="font-bold text-[#29258F]">Academics</h2>
                <p className="mt-1 text-xs text-slate-500">More destinations</p>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close menu"
                className="rounded-lg px-3 py-2 text-slate-600 hover:bg-slate-100"
              >
                Close
              </button>
            </div>

            <nav className="flex-1 space-y-1 overflow-y-auto p-4">
              {visibleQuickLinks
                .filter(
                  (link) =>
                    ![
                      "/academics/overview",
                      "/academics/timetable",
                      "/academics/resources",
                      "/academics/exam-timetable",
                    ].includes(link.href),
                )
                .map((link) => {
                  const active = isActiveRoute(pathname, link.href);

                  return (
                    <Link
                      key={link.href}
                      href={link.href}
                      aria-current={active ? "page" : undefined}
                      onClick={() => setMobileOpen(false)}
                      className={[
                        "block rounded-xl px-4 py-3 text-sm font-semibold",
                        active
                          ? "bg-violet-50 text-violet-800"
                          : "text-slate-700 hover:bg-slate-50",
                      ].join(" ")}
                    >
                      {link.name}
                    </Link>
                  );
                })}
            </nav>
          </aside>
        </div>
      )}

      {/* Fixed Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile academic navigation"
        className="fixed inset-x-0 bottom-0 z-50 border-t border-slate-200/90 bg-white/95 px-1 pt-2 shadow-[0_-8px_30px_rgba(15,23,42,0.06)] backdrop-blur-xl pb-[max(0.5rem,env(safe-area-inset-bottom))] md:hidden"
      >
        <div className="mx-auto grid max-w-lg grid-cols-5">
          {[
            {
              name: "Overview",
              href: "/academics/overview",
              icon: "home",
            },
            {
              name: "Timetable",
              href: "/academics/timetable",
              icon: "calendar",
            },
            {
              name: "Resources",
              href: "/academics/resources",
              icon: "book",
            },
            {
              name: "Exams",
              href: "/academics/exam-timetable",
              icon: "calendar",
            },
          ].map((item) => {
            const active = isActiveRoute(pathname, item.href);

            return (
              <Link
                key={item.name}
                href={item.href}
                aria-current={active ? "page" : undefined}
                onClick={() => setMobileOpen(false)}
                className={[
                  "flex min-w-0 flex-col items-center justify-center gap-1",
                  "rounded-xl px-1 py-1.5 text-[10px] font-semibold",
                  active ? "text-[#29258F]" : "text-slate-500",
                ].join(" ")}
              >
                <span
                  className={[
                    "flex h-8 w-12 items-center justify-center rounded-full",
                    active ? "bg-[#EEF0FF]" : "",
                  ].join(" ")}
                >
                  {item.icon === "home" ? (
                    <HomeIcon />
                  ) : item.icon === "book" ? (
                    <BookIcon />
                  ) : (
                    <CalendarIcon />
                  )}
                </span>
                <span className="truncate">{item.name}</span>
              </Link>
            );
          })}

          <button
            type="button"
            onClick={() => setMobileOpen((open) => !open)}
            aria-expanded={mobileOpen}
            aria-controls="academic-mobile-menu"
            className={[
              "flex min-w-0 flex-col items-center justify-center gap-1",
              "rounded-xl px-1 py-1.5 text-[10px] font-semibold",
              mobileOpen ||
              ![
                "/academics/overview",
                "/academics/timetable",
                "/academics/resources",
                "/academics/exam-timetable",
              ].some((href) => isActiveRoute(pathname, href))
                ? "text-[#29258F]"
                : "text-slate-500",
            ].join(" ")}
          >
            <span
              className={[
                "flex h-8 w-12 items-center justify-center rounded-full",
                mobileOpen ? "bg-[#EEF0FF]" : "",
              ].join(" ")}
            >
              <MoreIcon />
            </span>
            <span>More</span>
          </button>
        </div>
      </nav>
    </header>
  );
}
