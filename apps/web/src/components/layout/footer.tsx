import Link from "next/link";

export function Footer() {
  return (
    <footer className="bg-[#172033] text-white">
      <div className="mx-auto max-w-7xl px-6 py-14">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <h2 className="text-xl font-bold">Engineering Hub</h2>

            <p className="mt-4 max-w-sm text-sm leading-6 text-slate-300">
              The digital community for engineering students at Chuka
              University.
            </p>
          </div>

          <div>
            <h3 className="font-semibold">Explore</h3>

            <div className="mt-4 flex flex-col gap-3 text-sm text-slate-300">
              <Link href="/academics" className="hover:text-white">
                Academics
              </Link>

              <Link href="/clubs" className="hover:text-white">
                Clubs
              </Link>

              <Link href="/marketplace" className="hover:text-white">
                Marketplace
              </Link>

              <Link href="/events" className="hover:text-white">
                Events
              </Link>
            </div>
          </div>

          <div>
            <h3 className="font-semibold">Community</h3>

            <div className="mt-4 flex flex-col gap-3 text-sm text-slate-300">
              <Link href="/news" className="hover:text-white">
                News
              </Link>

              <Link href="/clubs" className="hover:text-white">
                Engineering Clubs
              </Link>

              <Link href="/auth/register" className="hover:text-white">
                Join Engineering Hub
              </Link>
            </div>
          </div>

          <div>
            <h3 className="font-semibold">Connect</h3>

            <p className="mt-4 text-sm leading-6 text-slate-300">
              Chuka University
              <br />
              Chuka, Kenya
            </p>
          </div>
        </div>

        <div className="mt-12 border-t border-white/10 pt-6 text-sm text-slate-400">
          © 2026 Engineering Hub. Chuka University.
        </div>
      </div>
    </footer>
  );
}