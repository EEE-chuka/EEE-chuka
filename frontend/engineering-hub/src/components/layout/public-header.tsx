
"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Menu, X, ChevronRight } from "lucide-react";

const navigation = [
  { label: "Home", href: "/" },
  { label: "Explore", href: "#explore" },
  { label: "Communities", href: "#communities" },
  { label: "Events", href: "#upcoming-events" },
  { label: "News", href: "#latest-news" },
  { label: "Marketplace", href: "/marketplace" },
];

export function PublicHeader() {
  const [menuOpen, setMenuOpen] = useState(false);

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="sticky top-0 z-50 w-full border-b border-slate-200/80 bg-white/95 shadow-sm backdrop-blur-xl">
      <div className="relative mx-auto flex h-16 w-full max-w-7xl items-center justify-between px-4 sm:h-20 sm:px-6 lg:px-8">

        {/* LOGO */}
        <Link
          href="/"
          onClick={closeMenu}
          className="flex min-w-0 shrink items-center"
          aria-label="Engineering Hub home"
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

        {/* DESKTOP NAVIGATION */}
        <nav
          aria-label="Main navigation"
          className="hidden items-center gap-5 xl:flex"
        >
          {navigation.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className="whitespace-nowrap text-sm font-semibold text-slate-600 transition-colors hover:text-[#292469]"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* DESKTOP ACTIONS */}
        <div className="hidden shrink-0 items-center gap-2 xl:flex">
          <Link
            href="/login"
            className="rounded-xl px-4 py-2.5 text-sm font-bold text-[#292469] transition-colors hover:bg-[#EEF0FF]"
          >
            Login
          </Link>

          <Link
            href="/student/login"
            className="inline-flex items-center justify-center whitespace-nowrap rounded-xl bg-[#292469] px-4 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#201d55]"
          >
            Student Portal
          </Link>
        </div>

        {/* MOBILE MENU BUTTON */}
        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          aria-label="Open navigation menu"
          aria-expanded={menuOpen}
          aria-controls="mobile-public-navigation"
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-[#292469] transition-colors hover:bg-[#F5F3FF] xl:hidden"
        >
          <Menu size={23} strokeWidth={2} />
        </button>
      </div>

      {/* MOBILE SIDEBAR */}
      
{/* MOBILE SIDEBAR */}
<div
  className={`fixed inset-0 z-[60] xl:hidden ${
    menuOpen ? "visible" : "invisible pointer-events-none"
  }`}
>
  {/* BACKDROP */}
  <div
    onClick={closeMenu}
    className={`absolute inset-0 z-0 bg-black/40 backdrop-blur-[2px] transition-opacity duration-300 ${
      menuOpen ? "opacity-100" : "opacity-0"
    }`}
  />

  {/* SIDEBAR PANEL */}
  <aside
    id="mobile-public-navigation"
    role="dialog"
    aria-modal="true"
    aria-label="Main navigation"
    className={`absolute left-0 top-0 z-10 flex h-[100dvh] w-[min(82vw,320px)] flex-col border-r border-slate-200 bg-white shadow-2xl transition-transform duration-300 ease-out ${
      menuOpen ? "translate-x-0" : "-translate-x-full"
    }`}
  >
    {/* SIDEBAR HEADER */}
    <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-100 px-5">
      <Link
        href="/"
        onClick={closeMenu}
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
        onClick={closeMenu}
        aria-label="Close navigation menu"
        className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-[#292469]"
      >
        <X size={21} />
      </button>
    </div>

    {/* NAVIGATION */}
    <div className="flex-1 overflow-y-auto px-3 py-5">
      <p className="mb-3 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
        Public navigation
      </p>

      <nav className="space-y-1">
        {navigation.map((item) => (
          <Link
            key={item.label}
            href={item.href}
            onClick={closeMenu}
            className="group flex min-h-11 items-center justify-between rounded-lg px-3 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-[#292469]"
          >
            <span>{item.label}</span>
            <ChevronRight
              size={16}
              className="text-slate-300 transition-transform group-hover:translate-x-1 group-hover:text-[#292469]"
            />
          </Link>
        ))}
      </nav>
    </div>

    {/* ACCOUNT SECTION */}
    <div className="shrink-0 border-t border-slate-100 bg-slate-50/70 p-4">
      <Link
        href="/login"
        onClick={closeMenu}
        className="mb-2 flex min-h-11 items-center justify-center rounded-lg border border-slate-200 bg-white text-sm font-semibold text-[#292469] transition-colors hover:bg-slate-100"
      >
        Login
      </Link>

      <Link
        href="/student/login"
        onClick={closeMenu}
        className="flex min-h-11 items-center justify-center rounded-lg bg-[#292469] text-sm font-semibold text-white transition-colors hover:bg-[#201d55]"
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
  );
}

