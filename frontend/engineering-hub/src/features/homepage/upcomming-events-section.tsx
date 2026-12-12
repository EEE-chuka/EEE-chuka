
export function UpcomingEventsSection() {
  return (
    <section
      id="upcoming-events"
      className="bg-[#F5F8FC] py-20 md:py-28"
    >
      <div className="mx-auto max-w-7xl px-6">
        {/* Section heading */}
        <div className="max-w-2xl">
          <p className="text-sm font-bold uppercase tracking-[0.22em] text-[#6C7EEA]">
            Upcoming Events
          </p>

          <h2 className="mt-4 text-4xl font-bold tracking-tight text-[#172033] md:text-5xl">
            What&apos;s happening
            <br />
            <span className="text-[#6C7EEA]">
              around Engineering Hub.
            </span>
          </h2>

          <p className="mt-5 text-base leading-7 text-slate-600 md:text-lg md:leading-8">
            Discover workshops, talks, discussions and other engineering
            experiences happening within our community.
          </p>
        </div>

        {/* Empty state */}
        <div className="mt-14 rounded-2xl border border-slate-200 bg-white px-6 py-14 text-center shadow-sm md:px-10">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#EEF0FF] text-[#29258F]">
            <svg
              width="28"
              height="28"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              aria-hidden="true"
            >
              <rect x="3" y="5" width="18" height="16" rx="2" />
              <path d="M8 3v4M16 3v4M3 10h18" />
              <path d="M8 14h.01M12 14h.01M16 14h.01M8 17h.01M12 17h.01" />
            </svg>
          </div>

          <h3 className="mt-6 text-xl font-bold text-[#172033]">
            Events are coming soon
          </h3>

          <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-slate-500">
            Engineering workshops, talks and community activities will
            appear here when they are published.
          </p>

          <div className="mx-auto mt-7 h-1 w-16 rounded-full bg-[#6C7EEA]/30" />
        </div>
      </div>
    </section>
  );
}
