
import Image from "next/image";
import Link from "next/link";

export function PublicFooter() {
  return (
    <footer className="bg-[#172033] text-white">
      <div className="mx-auto max-w-7xl px-6 py-16">
        <div className="grid gap-12 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div className="lg:col-span-2">
            <Link href="/" className="inline-flex items-center">
              <Image
                src="/logo.png"
                alt="Engineering Hub"
                width={200}
                height={75}
                className="h-14 w-auto object-contain"
              />
            </Link>

            <p className="mt-6 max-w-md text-sm leading-7 text-slate-400">
              A digital space connecting engineering students through
              academics, innovation, communities and opportunities.
            </p>
          </div>

          {/* Explore */}
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-white">
              Explore
            </h3>

            <ul className="mt-5 space-y-3 text-sm text-slate-400">
              <li>
                <Link href="#explore" className="transition-colors hover:text-white">
                  Explore Engineering Hub
                </Link>
              </li>
              <li>
                <Link href="#communities" className="transition-colors hover:text-white">
                  Communities
                </Link>
              </li>
              <li>
                <Link href="#upcoming-events" className="transition-colors hover:text-white">
                  Upcoming Events
                </Link>
              </li>
              <li>
                <Link href="#latest-news" className="transition-colors hover:text-white">
                  Latest News
                </Link>
              </li>
            </ul>
          </div>

          {/* Quick links */}
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-white">
              Quick Links
            </h3>

            <ul className="mt-5 space-y-3 text-sm text-slate-400">
              <li>
                <Link href="/marketplace" className="transition-colors hover:text-white">
                  Marketplace
                </Link>
              </li>
              <li>
                <Link href="/student/login" className="transition-colors hover:text-white">
                  Student Portal
                </Link>
              </li>
              <li>
                <Link href="/login" className="transition-colors hover:text-white">
                  Login
                </Link>
              </li>
              <li>
                <Link href="/register" className="transition-colors hover:text-white">
                  Register
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-14 flex flex-col gap-4 border-t border-white/10 pt-7 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © 2026 Engineering Hub. All rights reserved.
       </p>

          <p>
            Built for the Engineering community at Chuka University.
          </p>
        </div>
      </div>
    </footer>
  );
}
