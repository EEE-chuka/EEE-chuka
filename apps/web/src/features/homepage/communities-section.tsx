import Link from "next/link";

const communities = [
  {
    name: "Engineering Community",
    category: "Community",
    description:
      "Connect with fellow engineering students, share ideas and collaborate.",
    initials: "EC",
  },
  {
    name: "Technical Innovation",
    category: "Technical",
    description:
      "Explore technology, innovation and practical engineering projects.",
    initials: "TI",
  },
  {
    name: "Engineering Society",
    category: "Society",
    description:
      "A community for students interested in professional engineering.",
    initials: "ES",
  },
  {
    name: "Robotics & Automation",
    category: "Technical",
    description:
      "Build, experiment and learn through robotics and automation.",
    initials: "RA",
  },
  {
    name: "Renewable Energy",
    category: "Technical",
    description:
      "Explore sustainable energy technologies and engineering solutions.",
    initials: "RE",
  },
  {
    name: "Women in Engineering",
    category: "Community",
    description:
      "Connect, support and empower women pursuing engineering.",
    initials: "WE",
  },
];

export function CommunitiesSection() {
  return (
    <section className="relative overflow-hidden bg-white">
      {/* =========================================================
          ENGINEERING BACKGROUND
          ========================================================= */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {/* Main color transition */}
        <div className="absolute inset-0 bg-gradient-to-br from-[#EEF0FF] via-white to-[#E8F7FF]" />

        {/* Technical blueprint grid */}
        <div
          className="absolute inset-0 opacity-[0.035]"
          style={{
            backgroundImage: `
              linear-gradient(#29258F 1px, transparent 1px),
              linear-gradient(90deg, #29258F 1px, transparent 1px)
            `,
            backgroundSize: "48px 48px",
          }}
        />

        {/* Indigo atmospheric glow */}
        <div className="absolute -left-40 -top-40 h-[520px] w-[520px] rounded-full bg-[#6C7EEA]/15 blur-3xl" />

        {/* Sky atmospheric glow */}
        <div className="absolute -right-40 top-10 h-[520px] w-[520px] rounded-full bg-[#38BDF8]/15 blur-3xl" />

        {/* Teal atmospheric glow */}
        <div className="absolute bottom-0 left-1/2 h-72 w-72 -translate-x-1/2 rounded-full bg-[#0EA5A8]/5 blur-3xl" />

        {/* =====================================================
            SUBTLE ENGINEERING CONNECTIONS
            ===================================================== */}

        {/* Left circuit */}
        <svg
          className="absolute left-[3%] top-[18%] hidden h-56 w-72 text-[#29258F]/10 lg:block"
          viewBox="0 0 300 220"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M10 40H80V100H150V160H220V200H290"
            stroke="currentColor"
            strokeWidth="1.5"
          />

          <circle
            cx="80"
            cy="40"
            r="4"
            fill="currentColor"
          />

          <circle
            cx="150"
            cy="100"
            r="4"
            fill="currentColor"
          />

          <circle
            cx="220"
            cy="160"
            r="4"
            fill="currentColor"
          />

          <circle
            cx="290"
            cy="200"
            r="4"
            fill="currentColor"
          />
        </svg>

        {/* Right circuit */}
        <svg
          className="absolute right-[2%] top-[10%] hidden h-64 w-80 text-[#38BDF8]/10 lg:block"
          viewBox="0 0 320 250"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M10 210H70V150H140V90H210V40H310"
            stroke="currentColor"
            strokeWidth="1.5"
          />

          <circle
            cx="70"
            cy="150"
            r="4"
            fill="currentColor"
          />

          <circle
            cx="140"
            cy="90"
            r="4"
            fill="currentColor"
          />

          <circle
            cx="210"
            cy="40"
            r="4"
            fill="currentColor"
          />

          <circle
            cx="310"
            cy="40"
            r="4"
            fill="currentColor"
          />
        </svg>
      </div>

      {/* =========================================================
          CONTENT
          ========================================================= */}
      <div className="relative mx-auto max-w-7xl px-6 py-20 md:py-28">
        {/* Section heading */}
        <div className="flex flex-col justify-between gap-8 md:flex-row md:items-end">
          <div className="max-w-2xl">
            {/* Section label */}
            <div className="inline-flex items-center gap-2 rounded-full border border-[#6C7EEA]/20 bg-white/70 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.18em] text-[#6C7EEA] shadow-sm backdrop-blur-sm">
              <span className="h-1.5 w-1.5 rounded-full bg-[#0EA5A8]" />
              Engineering Communities
            </div>

            {/* Main heading */}
            <h2 className="mt-5 text-4xl font-bold tracking-tight text-[#172033] md:text-5xl lg:text-6xl">
              Where engineers
              <br />
              <span className="text-[#6C7EEA]">connect and build.</span>
            </h2>

            {/* Description */}
            <p className="mt-6 max-w-xl text-base leading-7 text-slate-600 md:text-lg md:leading-8">
              Discover the clubs, societies and communities that bring
              engineering students together beyond the classroom.
            </p>
          </div>

          {/* View all */}
          <Link
            href="/clubs"
            className="group inline-flex items-center gap-2 self-start text-sm font-semibold text-[#29258F] transition-colors hover:text-[#6C7EEA] md:self-auto"
          >
            <span>Explore all communities</span>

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

        {/* =========================================================
            COMMUNITY GRID
            ========================================================= */}
        <div className="mt-16 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {communities.map((community) => (
            <Link
              key={community.name}
              href="/clubs"
              className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white/80 p-7 shadow-sm backdrop-blur-sm transition-all duration-300 hover:-translate-y-1 hover:border-[#6C7EEA]/40 hover:bg-white hover:shadow-xl"
            >
              {/* Top row */}
              <div className="flex items-start justify-between gap-4">
                {/* Temporary logo */}
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[#EEF0FF] text-lg font-bold text-[#29258F] transition-all duration-300 group-hover:bg-[#29258F] group-hover:text-white">
                  {community.initials}
                </div>

                {/* Category */}
                <span className="rounded-full bg-[#F8FAFD] px-3 py-1.5 text-xs font-semibold text-slate-500">
                  {community.category}
                </span>
              </div>

              {/* Content */}
              <div className="mt-8">
                <h3 className="text-xl font-bold text-[#172033] transition-colors duration-300 group-hover:text-[#29258F]">
                  {community.name}
                </h3>

                <p className="mt-3 text-sm leading-6 text-slate-500">
                  {community.description}
                </p>
              </div>

              {/* Bottom link */}
              <div className="mt-7 flex items-center gap-2 text-sm font-semibold text-[#29258F]">
                <span>View community</span>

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

              {/* Card glow */}
              <div className="pointer-events-none absolute -bottom-16 -right-16 h-32 w-32 rounded-full bg-[#6C7EEA]/5 blur-2xl transition-all duration-500 group-hover:bg-[#6C7EEA]/15" />
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}