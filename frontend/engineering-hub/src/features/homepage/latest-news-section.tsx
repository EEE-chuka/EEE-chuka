
export function LatestNewsSection() {
  return (
    <section
      id="latest-news"
      className="relative overflow-hidden bg-white py-20 md:py-28"
    >
      <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-[#6C7EEA]/10 blur-3xl" />

      <div className="relative mx-auto max-w-7xl px-6">
        {/* Section heading */}
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <p className="text-sm font-bold uppercase tracking-[0.22em] text-[#6C7EEA]">
              Latest News
            </p>

            <h2 className="mt-4 text-4xl font-bold tracking-tight text-[#172033] md:text-5xl">
              Engineering updates
              <br />
              <span className="text-[#6C7EEA]">
                and announcements.
              </span>
            </h2>

            <p className="mt-5 text-base leading-7 text-slate-600 md:text-lg md:leading-8">
              Stay informed about developments, opportunities and
              announcements from the Engineering community.
            </p>
          </div>

          <div className="hidden h-16 w-16 items-center justify-center rounded-2xl bg-[#EEF0FF] text-[#29258F] md:flex">
            <svg
              width="30"
              height="30"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              aria-hidden="true"
            >
              <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
              <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z" />
              <path d="M8 7h8M8 11h8" />
            </svg>
          </div>
        </div>

        {/* Empty state */}
        <div className="mt-14 rounded-2xl border border-slate-200 bg-[#F8FAFD] px-6 py-14 text-center md:px-10">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-white text-[#29258F] shadow-sm">
            <svg
              width="28"
              height="28"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              aria-hidden="true"
            >
              <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
              <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z" />
              <path d="M8 7h8M8 11h8M8 14h5" />
            </svg>
          </div>

          <h3 className="mt-6 text-xl font-bold text-[#172033]">
            News and announcements coming soon
          </h3>

          <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-slate-500">
            Updates, engineering stories and important announcements
            will be published here.
          </p>

          <div className="mx-auto mt-7 h-1 w-16 rounded-full bg-[#6C7EEA]/30" />
        </div>
      </div>
    </section>
  );
}
