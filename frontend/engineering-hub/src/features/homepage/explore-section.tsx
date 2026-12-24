import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Users,
  ShoppingBag,
  CalendarDays,
  Newspaper,
} from "lucide-react";

const destinations = [
  {
    title: "Student Portal",
    description:
      "Access academic resources, timetables, units and your student dashboard.",
    href: "/student/login",
    number: "01",
    icon: BookOpen,
  },
  {
    title: "Communities",
    description:
      "Connect with engineering communities, societies and student innovators.",
    href: "#communities",
    number: "02",
    icon: Users,
  },
  {
    title: "Marketplace",
    description:
      "Buy, sell and discover engineering equipment, components, projects and services.",
    href: "/marketplace",
    number: "03",
    icon: ShoppingBag,
  },
  {
    title: "Events",
    description:
      "Discover workshops, competitions, seminars, technical talks and more.",
    href: "#upcoming-events",
    number: "04",
    icon: CalendarDays,
  },
  {
    title: "News",
    description:
      "Stay informed about engineering stories, announcements and opportunities.",
    href: "#latest-news",
    number: "05",
    icon: Newspaper,
  },
];

export function ExploreSection() {
  return (
    <section id="explore" className="bg-[#F5F8FC] py-20 md:py-28">
      <div className="mx-auto max-w-7xl px-6">
        {/* Section heading */}
        <div className="max-w-2xl">
          <p className="text-sm font-bold uppercase tracking-[0.22em] text-[#6C7EEA]">
            Explore Engineering Hub
          </p>

          <h2 className="mt-4 text-4xl font-bold tracking-tight text-[#172033] md:text-5xl">
            Everything engineering,
            <br />
            <span className="text-[#6C7EEA]">
              in one place.
            </span>
          </h2>

          <p className="mt-6 text-base leading-7 text-slate-600 md:text-lg md:leading-8">
            Discover the academic resources, communities, opportunities
            and experiences that make up the Engineering Hub community.
          </p>
        </div>

        {/* Destination grid */}
        <div className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-6">
          {destinations.map((destination, index) => {
            const Icon = destination.icon;

            return (
              <Link
                key={destination.title}
                href={destination.href}
                className={`group relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-7 transition-all duration-300 hover:-translate-y-1 hover:border-[#6C7EEA]/40 hover:shadow-xl ${
                  index < 2
                    ? "lg:col-span-3"
                    : "lg:col-span-2"
                }`}
              >
                {/* Number */}
                <div className="absolute right-6 top-6 text-sm font-semibold text-slate-200 transition-colors group-hover:text-[#6C7EEA]/30">
                  {destination.number}
                </div>

                {/* Icon */}
                <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-[#EEF0FF] text-[#29258F] transition-all duration-300 group-hover:bg-[#29258F] group-hover:text-white">
                  <Icon size={27} strokeWidth={1.7} />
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

                  <ArrowRight
                    size={17}
                    className="transition-transform duration-300 group-hover:translate-x-1"
                  />
                </div>

                {/* Decorative gradient */}
                <div className="pointer-events-none absolute -bottom-20 -right-20 h-40 w-40 rounded-full bg-[#6C7EEA]/5 blur-3xl transition-all duration-500 group-hover:bg-[#6C7EEA]/15" />
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}