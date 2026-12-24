"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, CalendarDays, Clock3, MapPin } from "lucide-react";
import { getPublishedEvents } from "@/features/events/services/events-api";
import type { EventItem } from "@/features/events/types/event.types";

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-KE", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Africa/Nairobi",
  }).format(new Date(value));
}

function formatTime(value: string) {
  return new Intl.DateTimeFormat("en-KE", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Africa/Nairobi",
  }).format(new Date(value));
}

export function UpcomingEventsSection() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    let active = true;

    getPublishedEvents()
      .then((items) => {
        if (active) {
          setEvents(items);
          setNow(Date.now());
          setError("");
        }
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(
            cause instanceof Error
              ? cause.message
              : "Unable to load published events.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const upcomingEvents = useMemo(() => {
    if (now === null) return [];

    return events
      .filter(
        (event) =>
          event.lifecycle !== "CANCELLED" &&
          new Date(event.endsAt).getTime() >= now,
      )
      .sort(
        (a, b) =>
          new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime(),
      )
      .slice(0, 3);
  }, [events, now]);

  return (
    <section id="upcoming-events" className="bg-[#F5F8FC] py-20 md:py-28">
      <div className="mx-auto max-w-7xl px-6">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <p className="text-sm font-bold uppercase tracking-[0.22em] text-[#6C7EEA]">
              Upcoming Events
            </p>
            <h2 className="mt-4 text-4xl font-bold tracking-tight text-[#172033] md:text-5xl">
              What&apos;s happening
              <br />
              <span className="text-[#6C7EEA]">around Engineering Hub.</span>
            </h2>
            <p className="mt-5 text-base leading-7 text-slate-600 md:text-lg md:leading-8">
              Discover workshops, talks, discussions and other engineering
              experiences happening within our community.
            </p>
          </div>
          <Link
            href="/events"
            className="inline-flex w-fit items-center gap-2 rounded-xl bg-[#292469] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#201d55]"
          >
            View all events <ArrowRight size={16} />
          </Link>
        </div>

        {loading ? (
          <div className="mt-14 grid gap-5 md:grid-cols-3" aria-label="Loading upcoming events">
            {[1, 2, 3].map((item) => (
              <div key={item} className="h-64 animate-pulse rounded-2xl bg-white" />
            ))}
          </div>
        ) : error ? (
          <div className="mt-14 rounded-2xl border border-amber-200 bg-white px-6 py-10 text-center">
            <h3 className="text-lg font-bold text-[#172033]">
              Upcoming events are temporarily unavailable
            </h3>
            <p className="mt-2 text-sm text-slate-500">{error}</p>
            <Link href="/events" className="mt-5 inline-flex text-sm font-semibold text-[#292469] underline underline-offset-4">
              Open the events page
            </Link>
          </div>
        ) : upcomingEvents.length === 0 ? (
          <div className="mt-14 rounded-2xl border border-slate-200 bg-white px-6 py-14 text-center shadow-sm md:px-10">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#EEF0FF] text-[#29258F]">
              <CalendarDays size={28} aria-hidden="true" />
            </div>
            <h3 className="mt-6 text-xl font-bold text-[#172033]">
              No upcoming events at the moment
            </h3>
            <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-slate-500">
              Published workshops, talks and community activities will appear
              here. Visit the events page to explore the event archive.
            </p>
          </div>
        ) : (
          <div className="mt-14 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {upcomingEvents.map((event) => (
              <article
                key={event.id}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg motion-reduce:transform-none motion-reduce:transition-none"
              >
                <div
                  className="relative flex h-40 items-end bg-gradient-to-br from-[#172033] to-[#292469] bg-cover bg-center p-5"
                  style={
                    event.coverImageUrl
                      ? {
                          backgroundImage: `linear-gradient(0deg,rgba(7,16,31,.72),rgba(7,16,31,.08)),url("${event.coverImageUrl}")`,
                        }
                      : undefined
                  }
                >
                  <span className="rounded-full bg-white/90 px-3 py-1.5 text-xs font-semibold text-[#292469]">
                    {event.category}
                  </span>
                </div>
                <div className="p-6">
                  <h3 className="text-lg font-bold leading-snug text-[#172033]">
                    {event.title}
                  </h3>
                  <p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-600">
                    {event.summary}
                  </p>
                  <div className="mt-5 space-y-2 text-xs text-slate-500">
                    <p className="flex items-center gap-2">
                      <CalendarDays size={15} aria-hidden="true" />
                      {formatDate(event.startsAt)}
                    </p>
                    <p className="flex items-center gap-2">
                      <Clock3 size={15} aria-hidden="true" />
                      {formatTime(event.startsAt)} EAT
                    </p>
                    <p className="flex items-center gap-2">
                      <MapPin size={15} aria-hidden="true" />
                      <span className="truncate">{event.venue || "Venue to be announced"}</span>
                    </p>
                  </div>
                  <Link
                    href={`/events/${event.slug}`}
                    className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-[#292469] hover:text-[#6C7EEA]"
                  >
                    Event details <ArrowRight size={16} />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
