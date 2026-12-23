import Link from "next/link";

const newsItems = [
  {
    id: "engineering-innovation-week",
    category: "Engineering",
    date: "Oct 06, 2026",
    title: "Engineering Innovation Week brings students together",
    description:
      "Students come together to explore ideas, demonstrate projects and share practical engineering solutions.",
    initials: "EI",
  },
  {
    id: "renewable-energy-projects",
    category: "Projects",
    date: "Oct 04, 2026",
    title: "Students explore new approaches to renewable energy",
    description:
      "A look at student projects exploring cleaner and more sustainable approaches to energy.",
    initials: "RE",
  },
  {
    id: "engineering-opportunities",
    category: "Opportunities",
    date: "Oct 02, 2026",
    title: "New opportunities for engineering students",
    description:
      "Discover upcoming opportunities, competitions and experiences available to the engineering community.",
    initials: "OP",
  },
];

export function LatestNewsSection() {
  return (
    <section className="bg-white py-20 md:py-28">
      <div className="mx-auto max-w-7xl px-6">
        {/* Section heading */}
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <p className="text-sm font-bold uppercase tracking-[0.22em] text-[#6C7EEA]">
              Latest News
            </p>

            <h2 className="mt-4 text-4xl font-bold tracking-tight text-[#172033] md:text-5xl">
              What&apos;s happening
              <br />
              <span className="text-[#6C7EEA]">in our community.</span>
            </h2>

            <p className="mt-5 max-w-xl text-base leading-7 text-slate-600 md:text-lg md:leading-8">
              Stay informed about engineering stories, announcements,
              achievements and opportunities from the Engineering Hub
              community.
            </p>
          </div>

          <Link
            href="/news"
            className="group inline-flex items-center gap-2 self-start text-sm font-semibold text-[#29258F] transition-colors hover:text-[#6C7EEA] md:self-auto"
          >
            <span>View all news</span>

            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
              className="transition-transform duration-300 group-hover:translate-x-1"
            >
              <path d="M5 12h14" />
              <path d="m13 6 6 6-6 6" />
            </svg>
          </Link>
        </div>

        {/* News grid */}
        <div className="mt-14 grid gap-6 lg:grid-cols-3">
          {newsItems.map((article) => (
            <Link
              key={article.id}
              href={`/news/${article.id}`}
              className="group overflow-hidden rounded-2xl border border-slate-200 bg-white transition-all duration-300 hover:-translate-y-1 hover:border-[#6C7EEA]/40 hover:shadow-xl"
            >
              {/* Image placeholder */}
              <div className="relative flex h-56 items-center justify-center overflow-hidden bg-gradient-to-br from-[#29258F] via-[#6C7EEA] to-[#38BDF8]">
                {/* Decorative grid */}
                <div
                  className="absolute inset-0 opacity-10"
                  style={{
                    backgroundImage: `
                      linear-gradient(#ffffff 1px, transparent 1px),
                      linear-gradient(90deg, #ffffff 1px, transparent 1px)
                    `,
                    backgroundSize: "32px 32px",
                  }}
                />

                {/* Decorative circle */}
                <div className="absolute -right-12 -top-12 h-40 w-40 rounded-full border border-white/20" />

                <div className="absolute -bottom-16 -left-10 h-40 w-40 rounded-full border border-white/10" />

                {/* Temporary article mark */}
                <div className="relative flex h-20 w-20 items-center justify-center rounded-2xl border border-white/20 bg-white/10 text-2xl font-bold text-white shadow-lg backdrop-blur-sm">
                  {article.initials}
                </div>

                {/* Category */}
                <span className="absolute left-5 top-5 rounded-full border border-white/20 bg-black/10 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-sm">
                  {article.category}
                </span>
              </div>

              {/* Article content */}
              <div className="p-7">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  <span>{article.date}</span>
                </div>

                <h3 className="mt-3 text-xl font-bold leading-7 text-[#172033] transition-colors duration-300 group-hover:text-[#29258F]">
                  {article.title}
                </h3>

                <p className="mt-3 text-sm leading-6 text-slate-500">
                  {article.description}
                </p>

                <div className="mt-6 flex items-center gap-2 text-sm font-semibold text-[#29258F]">
                  <span>Read story</span>

                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    aria-hidden="true"
                    className="transition-transform duration-300 group-hover:translate-x-1"
                  >
                    <path d="M5 12h14" />
                    <path d="m13 6 6 6-6 6" />
                  </svg>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}