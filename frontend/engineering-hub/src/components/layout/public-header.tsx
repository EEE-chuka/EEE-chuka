"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarDays,
  ChevronRight,
  GraduationCap,
  House,
  LayoutGrid,
  Menu,
  Users,
  X,
} from "lucide-react";
import { ThemeSwitcher } from "@/components/theme/theme-switcher";

const navigation = [
  { label: "Home", href: "/" },
  { label: "Academics", href: "/academics" },
  { label: "Communities", href: "/#communities" },
  { label: "Events", href: "/#upcoming-events" },
  { label: "News & Articles", href: "/news-and-articles" },
  { label: "Marketplace", href: "/marketplace" },
];

function isActiveRoute(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  if (href.startsWith("/#")) return false;

  return pathname === href || pathname.startsWith(`${href}/`);
}

function PublicHeaderContent() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const menuPanelRef = useRef<HTMLElement>(null);
  const closeMenu = () => setMenuOpen(false);

  useEffect(() => {
    if (!menuOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpen(false);
        menuButtonRef.current?.focus();
        return;
      }

      if (event.key !== "Tab") return;

      const focusable = menuPanelRef.current?.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
      if (!focusable?.length) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    menuPanelRef.current
      ?.querySelector<HTMLElement>('a[href], button:not([disabled])')
      ?.focus();

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);


  function closeAndRestoreFocus() {
    closeMenu();
    menuButtonRef.current?.focus();
  }

  return (
    <>
    <header className="sticky top-0 z-50 w-full border-b border-slate-200/80 bg-white/95 shadow-sm backdrop-blur-xl">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-4 px-4 sm:h-20 sm:px-6 lg:px-8">
        <Link
          href="/"
          aria-label="Engineering Hub home"
          className="flex min-w-0 shrink items-center rounded-lg outline-none transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-[#292469] focus-visible:ring-offset-4"
        >
          <Image
            src="/logo.png"
            alt="Engineering Hub"
            width={180}
            height={65}
            priority
            className="h-10 w-auto max-w-[150px] object-contain sm:h-12 sm:max-w-[180px]"
          />
        </Link>

        <nav aria-label="Main navigation" className="hidden items-center gap-1 xl:flex">
          {navigation.map((item) => {
            const active = isActiveRoute(pathname, item.href);

            return (
              <Link
                key={item.label}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`whitespace-nowrap rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#292469] focus-visible:ring-offset-2 ${
                  active
                    ? "bg-[#EEF0FF] text-[#292469]"
                    : "text-slate-600 hover:bg-slate-100 hover:text-[#292469]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden shrink-0 items-center gap-2 xl:flex">
          <ThemeSwitcher compact />
          <Link
            href="/login"
            className="rounded-xl px-4 py-2.5 text-sm font-bold text-[#292469] transition-colors hover:bg-[#EEF0FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#292469] focus-visible:ring-offset-2"
          >
            Login
          </Link>
          <Link
            href="/student/login"
            className="inline-flex items-center justify-center whitespace-nowrap rounded-xl bg-[#292469] px-4 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#201d55] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#292469] focus-visible:ring-offset-2"
          >
            Student Portal
          </Link>
        </div>

        <button
          ref={menuButtonRef}
          type="button"
          onClick={() => setMenuOpen(true)}
          aria-label="Open navigation menu"
          aria-expanded={menuOpen}
          aria-controls="mobile-public-navigation"
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-[#292469] transition-colors hover:bg-[#F5F3FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#292469] focus-visible:ring-offset-2 xl:hidden"
        >
          <Menu size={23} strokeWidth={2} />
        </button>
      </div>

      <div
        className={`fixed inset-0 z-[60] xl:hidden ${
          menuOpen ? "visible" : "invisible pointer-events-none"
        }`}
        aria-hidden={!menuOpen}
      >
        <button
          type="button"
          tabIndex={menuOpen ? 0 : -1}
          aria-label="Close navigation menu"
          onClick={closeMenu}
          className={`absolute inset-0 z-0 h-full w-full bg-slate-950/45 backdrop-blur-[2px] transition-opacity duration-300 ${
            menuOpen ? "opacity-100" : "opacity-0"
          }`}
        />

        <aside
          ref={menuPanelRef}
          id="mobile-public-navigation"
          role="dialog"
          aria-modal={menuOpen}
          aria-label="Main navigation"
          className={`absolute left-0 top-0 z-10 flex h-[100dvh] w-[min(86vw,340px)] flex-col border-r border-slate-200 bg-white shadow-2xl transition-transform duration-300 ease-out ${
            menuOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-100 px-5">
            <Link
              href="/"
              onClick={closeMenu}
              aria-label="Engineering Hub home"
              className="flex items-center"
            >
              <Image
                src="/logo.png"
                alt="Engineering Hub"
                width={150}
                height={55}
                className="h-9 w-auto max-w-[140px] object-contain"
              />
            </Link>
            <button
              type="button"
              onClick={closeAndRestoreFocus}
              aria-label="Close navigation menu"
              className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-[#292469] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#292469]"
            >
              <X size={21} />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-3 py-5">
            <p className="mb-3 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Explore Engineering Hub
            </p>
            <nav aria-label="Mobile navigation" className="space-y-1">
              {navigation.map((item) => {
                const active = isActiveRoute(pathname, item.href);

                return (
                  <Link
                    key={item.label}
                    href={item.href}
                    onClick={closeMenu}
                    aria-current={active ? "page" : undefined}
                    className={`group flex min-h-12 items-center justify-between rounded-xl px-3 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#292469] ${
                      active
                        ? "bg-[#EEF0FF] text-[#292469]"
                        : "text-slate-700 hover:bg-slate-100 hover:text-[#292469]"
                    }`}
                  >
                    <span>{item.label}</span>
                    <ChevronRight
                      size={17}
                      aria-hidden="true"
                      className="text-slate-300 transition-transform group-hover:translate-x-1 group-hover:text-[#292469]"
                    />
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="shrink-0 border-t border-slate-100 bg-slate-50/70 p-4">
            <div className="mb-3"><ThemeSwitcher /></div>
            <Link
              href="/login"
              onClick={closeMenu}
              className="mb-2 flex min-h-12 items-center justify-center rounded-xl border border-slate-200 bg-white text-sm font-semibold text-[#292469] transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#292469]"
            >
              Login
            </Link>
            <Link
              href="/student/login"
              onClick={closeMenu}
              className="flex min-h-12 items-center justify-center rounded-xl bg-[#292469] text-sm font-semibold text-white transition-colors hover:bg-[#201d55] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#292469] focus-visible:ring-offset-2"
            >
              Student Portal
            </Link>
            <p className="mt-4 text-center text-[10px] text-slate-400">
              Engineering Hub · Chuka University
            </p>
          </div>
        </aside>
      </div>
    </header>

      <nav
        aria-label="Primary mobile navigation"
        className="eh-public-mobile-nav fixed inset-x-0 bottom-0 z-50 border-t border-[var(--eh-border)] bg-[var(--eh-surface)] px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-8px_30px_rgba(0,0,0,0.22)] md:hidden"
      >
        <div className="mx-auto grid max-w-lg grid-cols-5">
          {[
            { label: "Home", href: "/", Icon: House },
            { label: "Academics", href: "/academics", Icon: GraduationCap },
            { label: "Communities", href: "/#communities", Icon: Users },
            { label: "Events", href: "/#upcoming-events", Icon: CalendarDays },
          ].map((item) => {
            const active = isActiveRoute(pathname, item.href);
            const Icon = item.Icon;

            return (
              <Link
                key={item.label}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex min-w-0 flex-col items-center justify-center gap-1 rounded-xl px-1 py-1.5 text-[10px] font-semibold transition-colors ${
                  active
                    ? "text-[var(--eh-accent-strong)]"
                    : "text-[var(--eh-muted)]"
                }`}
              >
                <span
                  className={`flex h-8 w-12 items-center justify-center rounded-full ${
                    active ? "bg-[var(--eh-accent-soft)]" : ""
                  }`}
                >
                  <Icon size={20} aria-hidden="true" />
                </span>
                <span className="max-w-full truncate">{item.label}</span>
              </Link>
            );
          })}

          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Open more Engineering Hub destinations"
            aria-expanded={menuOpen}
            className={`flex min-w-0 flex-col items-center justify-center gap-1 rounded-xl px-1 py-1.5 text-[10px] font-semibold transition-colors ${
              menuOpen
                ? "text-[var(--eh-accent-strong)]"
                : "text-[var(--eh-muted)]"
            }`}
          >
            <span
              className={`flex h-8 w-12 items-center justify-center rounded-full ${
                menuOpen ? "bg-[var(--eh-accent-soft)]" : ""
              }`}
            >
              <LayoutGrid size={20} aria-hidden="true" />
            </span>
            <span>More</span>
          </button>
        </div>
      </nav>
    </>
  );
}

export function PublicHeader() {
  return (
    <Suspense
      fallback={
        <header className="sticky top-0 z-50 h-16 w-full border-b border-slate-200/80 bg-white/95 shadow-sm backdrop-blur-xl sm:h-20" />
      }
    >
      <PublicHeaderContent />
    </Suspense>
  );
}
