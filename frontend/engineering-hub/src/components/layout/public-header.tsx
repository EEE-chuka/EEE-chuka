
import Image from "next/image";
import Link from "next/link";

const navigation = [
  { label: "Home", href: "/" },
  { label: "Explore", href: "#explore" },
  { label: "Communities", href: "#communities" },
  { label: "Events", href: "#upcoming-events" },
  { label: "News", href: "#latest-news" },
  { label: "Marketplace", href: "/marketplace" },
];

export function PublicHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/95 shadow-sm backdrop-blur-xl">
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between gap-6 px-6">
        <Link
          href="/"
          className="flex shrink-0 items-center"
          aria-label="Engineering Hub home"
        >
          <Image
            src="/logo.png"
            alt="Engineering Hub"
            width={180}
            height={65}
            priority
            className="h-12 w-auto object-contain"
          />
        </Link>

        <nav
          aria-label="Main navigation"
          className="hidden items-center gap-5 lg:flex"
        >
          {navigation.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className="text-sm font-semibold text-slate-600 transition-colors hover:text-[#292469]"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <Link
            href="/login"
            className="hidden rounded-xl px-4 py-2.5 text-sm font-bold text-[#292469] transition-colors hover:bg-[#EEF0FF] sm:inline-flex"
          >
            Login
          </Link>

          <Link
            href="/student/login"
            className="inline-flex items-center justify-center rounded-xl bg-[#292469] px-4 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#201d55]"
          >
            Student Portal
          </Link>
        </div>
      </div>

      <nav
        aria-label="Mobile navigation"
        className="flex gap-5 overflow-x-auto border-t border-slate-100 px-6 py-3 lg:hidden"
      >
        {navigation.map((item) => (
          <Link
            key={item.label}
            href={item.href}
            className="shrink-0 text-xs font-semibold text-slate-600 transition-colors hover:text-[#292469]"
          >
            {item.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
