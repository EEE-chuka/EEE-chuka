import Link from "next/link";

const events = [
  {
    id: "robotics-workshop",
    title: "Robotics & Automation Workshop",
    description:
      "An interactive session exploring robotics, automation and practical engineering systems.",
    category: "Workshop",
    location: "Engineering Lab",
    dateOffset: 1,
    time: "10:00 AM",
    initials: "RA",
  },
  {
    id: "engineering-talk",
    title: "Engineering Innovation Talk",
    description:
      "Explore emerging engineering technologies and the ideas shaping the future.",
    category: "Talk",
    location: "Main Auditorium",
    dateOffset: 2,
    time: "2:00 PM",
    initials: "EI",
  },
  {
    id: "renewable-energy",
    title: "Renewable Energy Discussion",
    description:
      "A discussion on renewable energy, sustainability and the future of power systems.",
    category: "Discussion",
    location: "Engineering Block",
    dateOffset: 3,
    time: "11:00 AM",
    initials: "RE",
  },
  {
    id: "innovation-meetup",
    title: "Engineering Innovation Meetup",
    description:
      "Meet fellow innovators, share ideas and discover opportunities to build together.",
    category: "Community",
    location: "Innovation Hub",
    dateOffset: 3,
    time: "3:00 PM",
    initials: "IM",
  },
];

function getEventDate(offset: number) {
  const date = new Date();

  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() + offset);

  return date;
}

function formatDay(date: Date) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
  }).format(date);
}

function formatMonth(date: Date) {
  return new Intl.DateTimeFormat("en-GB", {
    month: "short",
  }).format(date);
}

function formatWeekday(date: Date) {
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
  }).format(date);
}

function getRelativeLabel(date: Date) {
  const today = new Date();

  today.setHours(0, 0, 0, 0);

  const difference =
    Math.round((date.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

  if (difference === 0) {
    return "Today";
  }

  if (difference === 1) {
    return "Tomorrow";
  }

  return `In ${difference} days`;
}

export function UpcomingEventsSection() {
  const today = new Date();

  today.setHours(0, 0, 0, 0);

  const threeDaysFromNow = new Date(today);

  threeDaysFromNow.setDate(threeDaysFromNow.getDate() + 3);

  /*
   * Homepage only shows events happening from today
   * through the next three days.
   */
  const upcomingEvents = events
    .map((event) => ({
      ...event,
      date: getEventDate(event.dateOffset),
    }))
    .filter(
      (event) =>
        event.date >= today &&
        event.date <= threeDaysFromNow
    )
    .sort((a, b) => a.date.getTime() - b.date.getTime());

  const featuredEvent = upcomingEvents[0];
  const secondaryEvents = upcomingEvents.slice(1, 3);

  return (
    <section className="bg-[#F5F8FC] py-20 md:py-28">
      <div className="mx-auto max-w-7xl px-6">
        {/* Section heading */}
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.22em] text-[#6C7EEA]">
              Upcoming Events
            </p>

            <h2 className="mt-4 text-4xl font-bold tracking-tight text-[#172033] md:text-5xl">
              What&apos;s happening
              <br />
              <span className="text-[#6C7EEA]">around Engineering Hub.</span>
            </h2>

            <p className="mt-5 max-w-xl text-base leading-7 text-slate-600 md:text-lg md:leading-8">
              Discover workshops, talks, discussions and other engineering
              experiences happening over the next few days.
            </p>
          </div>

          <Link
            href="/events"
            className="group inline-flex items-center gap-2 self-start text-sm font-semibold text-[#29258F] transition-colors hover:text-[#6C7EEA] md:self-auto"
          >
            <span>View all events</span>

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

        {/* Empty state */}
        {upcomingEvents.length === 0 && (
          <div className="mt-14 rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#EEF0FF] text-[#29258F]">
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                aria-hidden="true"
              >
                <rect x="3" y="5" width="18" height="16" rx="2" />
                <path d="M8 3v4M16 3v4M3 10h18" />
              </svg>
            </div>

            <h3 className="mt-5 text-xl font-bold text-[#172033]">
              No events happening soon
            </h3>

            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
              There are currently no engineering events scheduled for today or
              the next three days.
            </p>

            <Link
              href="/events"
              className="mt-6 inline-flex rounded-lg bg-[#29258F] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#201d72]"
            >
              Browse all events
            </Link>
          </div>
        )}

        {/* Events */}
        {upcomingEvents.length > 0 && (
          <div className="mt-14 grid gap-5 lg:grid-cols-3">
            {/* Featured event */}
            {featuredEvent && (
              <Link
                href={`/events/${featuredEvent.id}`}
                className="group relative overflow-hidden rounded-2xl bg-[#172033] p-8 text-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl lg:col-span-2"
              >
                {/* Decorative background */}
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#29258F] via-[#172033] to-[#0EA5A8]/40" />

                <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#6C7EEA]/20 blur-3xl" />

                <div className="relative flex h-full min-h-[360px] flex-col justify-between">
                  <div className="flex items-start justify-between gap-6">
                    <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold uppercase tracking-wide backdrop-blur-sm">
                      {featuredEvent.category}
                    </span>

                    <div className="text-right">
                      <div className="text-4xl font-bold">
                        {formatDay(featuredEvent.date)}
                      </div>

                      <div className="text-sm font-medium uppercase tracking-wider text-white/60">
                        {formatMonth(featuredEvent.date)}
                      </div>
                    </div>
                  </div>

                  <div>
                    <p className="text-sm font-medium text-[#7DD3FC]">
                      {getRelativeLabel(featuredEvent.date)}
                    </p>

                    <h3 className="mt-3 max-w-2xl text-3xl font-bold tracking-tight md:text-4xl">
                      {featuredEvent.title}
                    </h3>

                    <p className="mt-4 max-w-xl text-sm leading-6 text-slate-300">
                      {featuredEvent.description}
                    </p>

                    <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-300">
                      <span>{featuredEvent.time}</span>
                      <span>{featuredEvent.location}</span>
                    </div>

                    <div className="mt-7 inline-flex items-center gap-2 text-sm font-semibold text-white">
                      <span>View event</span>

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
                </div>
              </Link>
            )}

            {/* Secondary events */}
            <div className="flex flex-col gap-5">
              {secondaryEvents.map((event) => (
                <Link
                  key={event.id}
                  href={`/events/${event.id}`}
                  className="group flex flex-1 gap-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-[#6C7EEA]/40 hover:shadow-lg"
                >
                  {/* Date */}
                  <div className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-xl bg-[#EEF0FF] text-[#29258F]">
                    <span className="text-xl font-bold leading-none">
                      {formatDay(event.date)}
                    </span>

                    <span className="mt-1 text-[10px] font-bold uppercase tracking-wider">
                      {formatMonth(event.date)}
                    </span>
                  </div>

                  {/* Content */}
                  <div className="min-w-0">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#6C7EEA]">
                      {getRelativeLabel(event.date)}
                    </p>

                    <h3 className="mt-1 text-lg font-bold leading-6 text-[#172033] transition-colors group-hover:text-[#29258F]">
                      {event.title}
                    </h3>

                    <p className="mt-2 text-sm leading-5 text-slate-500">
                      {event.location}
                    </p>

                    <div className="mt-4 flex items-center gap-2 text-sm font-semibold text-[#29258F]">
                      <span>View event</span>

                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        aria-hidden="true"
                        className="transition-transform duration-300 group-hover:translate-x-1"
                      >
                        <path d="M5 12h14" />
                        <path d="m13 6-6 6" />
                      </svg>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}