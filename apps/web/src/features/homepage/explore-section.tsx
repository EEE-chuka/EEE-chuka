import Link from "next/link";

const destinations = [
  {
    title: "Academics",
    description:
      "Explore departments, programmes, class lists and your academic journey.",
    href: "/academics",
    number: "01",
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        className="h-7 w-7"
      >
        <path d="M3 10.5 12 5l9 5.5-9 5.5-9-5.5Z" />
        <path d="M6 12.5V17c2 2 4 3 6 3s4-1 6-3v-4.5" />
        <path d="M21 10.5V16" />
      </svg>
    ),
  },
  {
    title: "Clubs",
    description:
      "Connect with engineering communities, societies and student innovators.",
    href: "/clubs",
    number: "02",
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        className="h-7 w-7"
      >
        <circle cx="9" cy="8" r="3" />
        <circle cx="17" cy="9" r="2.5" />
        <path d="M3.5 19c.7-3.3 2.5-5 5.5-5s4.8 1.7 5.5 5" />
        <path d="M14.5 14.5c2.8-.3 4.7 1.2 5.5 4.5" />
      </svg>
    ),
  },
  {
    title: "Marketplace",
    description:
      "Buy, sell and discover engineering equipment, components, projects and services.",
    href: "/marketplace",
    number: "03",
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        className="h-7 w-7"
      >
        <path d="M4 8h16l-1 11H5L4 8Z" />
        <path d="M8 8a4 4 0 0 1 8 0" />
        <path d="M9 12h6" />
      </svg>
    ),
  },
  {
    title: "Events",
    description:
      "Find workshops, competitions, seminars, technical talks and more.",
    href: "/events",
    number: "04",
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        className="h-7 w-7"
      >
        <rect x="3.5" y="5" width="17" height="16" rx="2" />
        <path d="M7 3v4M17 3v4M3.5 10h17" />
        <path d="M8 14h3M13 14h3M8 17h3" />
      </svg>
    ),
  },
  {
    title: "News",
    description:
      "Stay informed about engineering stories, announcements and opportunities.",
    href: "/news",
    number: "05",
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        className="h-7 w-7"
      >
        <path d="M5 4h14v16H5z" />
        <path d="M8 8h8M8 12h8M8 16h5" />
      </svg>
    ),
  },
];

export function ExploreSection() {
  return (
    <section className="bg-[#F5F8FC] py-20 md:py-28">
      <div className="mx-auto max-w-7xl px-6">
        {/* Section heading */}
        <div className="max-w-2xl">
          <p className="text-sm font-bold uppercase tracking-[0.22em] text-[#6C7EEA]">
            Explore Engineering Hub
          </p>

          <h2 className="mt-4 text-4xl font-bold tracking-tight text-[#172033] md:text-5xl">
            Everything engineering,
            <br />
            <span className="text-[#6C7EEA]">in one place.</span>
          </h2>

          <p className="mt-6 text-base leading-7 text-slate-600 md:text-lg md:leading-8">
            Discover the academic resources, communities, opportunities and
            experiences that make up the Engineering Hub community.
          </p>
        </div>

        {/* Destination grid */}
        <div className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-6">
          {destinations.map((destination, index) => (
            <Link
              key={destination.title}
              href={destination.href}
              className={`group relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-7 transition-all duration-300 hover:-translate-y-1 hover:border-[#6C7EEA]/40 hover:shadow-xl ${
                index < 2 ? "lg:col-span-3" : "lg:col-span-2"
              }`}
            >
              {/* Number */}
              <div className="absolute right-6 top-6 text-sm font-semibold text-slate-200 transition-colors group-hover:text-[#6C7EEA]/30">
                {destination.number}
              </div>

              {/* Icon */}
              <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-[#EEF0FF] text-[#29258F] transition-all duration-300 group-hover:bg-[#29258F] group-hover:text-white">
                {destination.icon}
              </div>

              {/* Content */}
              <div className="mt-8">
                <h3 className="text-2xl font-bold text-[#172033]">
                  {destination.title}
                </h3>

                <p className="mt-3 max-w-md text-sm leading-6 text-slate-500">
                  {destination.description}
                </p>
              </div>

              {/* Arrow */}
              <div className="mt-7 flex items-center gap-2 text-sm font-semibold text-[#29258F]">
                <span>Explore</span>

                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1"
                >
                  <path d="M5 12h14" />
                  <path d="m13 6 6 6-6 6" />
                </svg>
              </div>

              {/* Decorative gradient */}
              <div className="pointer-events-none absolute -bottom-20 -right-20 h-40 w-40 rounded-full bg-[#6C7EEA]/5 blur-3xl transition-all duration-500 group-hover:bg-[#6C7EEA]/15" />
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}