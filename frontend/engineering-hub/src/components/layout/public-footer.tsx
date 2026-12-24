import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { CurrentYear } from "@/components/layout/current-year";

const exploreLinks = [
  { label: "Explore Engineering Hub", href: "/#explore" },
  { label: "Communities", href: "/#communities" },
  { label: "Upcoming events", href: "/#upcoming-events" },
  { label: "News & articles", href: "/#latest-news" },
  { label: "Publication hub", href: "/news-and-articles" },
];

const accessLinks = [
  { label: "Student portal", href: "/student/login" },
  { label: "Marketplace", href: "/marketplace" },
  { label: "Login", href: "/login" },
  { label: "Create an account", href: "/register" },
];

function FooterLink({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      className="inline-flex w-fit rounded-sm text-sm text-slate-300 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300 focus-visible:ring-offset-4 focus-visible:ring-offset-[#172033]"
    >
      {children}
    </Link>
  );
}

export function PublicFooter() {
  return (
    <footer className="bg-[#172033] text-white">
      <div className="mx-auto max-w-7xl px-6 py-14 sm:px-8 lg:py-16">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr] lg:gap-16">
          <div>
            <Link
              href="/"
              aria-label="Engineering Hub home"
              className="inline-flex rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300 focus-visible:ring-offset-4 focus-visible:ring-offset-[#172033]"
            >
              <Image
                src="/logo.png"
                alt="Engineering Hub"
                width={200}
                height={75}
                className="h-14 w-auto object-contain"
              />
            </Link>

            <p className="mt-5 max-w-md text-sm leading-7 text-slate-300">
              A shared space for engineering students at Chuka University to
              learn, connect, build ideas and discover opportunities.
            </p>

            <p className="mt-5 text-xs font-medium tracking-wide text-slate-400">
              Learn. Connect. Innovate.
            </p>
          </div>

          <nav aria-label="Explore Engineering Hub">
            <h2 className="text-xs font-bold uppercase tracking-[0.16em] text-white">
              Explore
            </h2>
            <ul className="mt-5 space-y-3">
              {exploreLinks.map((item) => (
                <li key={item.href}>
                  <FooterLink href={item.href}>{item.label}</FooterLink>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Account and services">
            <h2 className="text-xs font-bold uppercase tracking-[0.16em] text-white">
              Your Engineering Hub
            </h2>
            <ul className="mt-5 space-y-3">
              {accessLinks.map((item) => (
                <li key={item.href}>
                  <FooterLink href={item.href}>{item.label}</FooterLink>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs leading-6 text-slate-400 sm:flex-row sm:items-center sm:justify-between">
          <p>© <CurrentYear /> Engineering Hub. All rights reserved.</p>
          <p>Built for the Engineering community at Chuka University.</p>
        </div>
      </div>
    </footer>
  );
}
