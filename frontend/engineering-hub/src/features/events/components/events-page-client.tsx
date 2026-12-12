"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, CalendarDays, Clock3, MapPin, Search, SlidersHorizontal, Sparkles } from "lucide-react";
import type { EventItem } from "../types/event.types";
import { getPublishedEvents } from "../services/events-api";

const theme = {
  navy: "#102A43", navy2: "#243B53", fog: "#F0F4F8", border: "#D9E2EC",
  aqua: "#2EC4B6", pale: "#CBF3EF", aquaText: "#0F766E", muted: "#627D98",
};
const categories = ["All events", "Workshop", "Seminar", "Competition", "Conference", "Career", "Community", "Other"];
const dateLabel = (value: string) => new Intl.DateTimeFormat("en-KE", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Nairobi" }).format(new Date(value));
const timeLabel = (value: string) => new Intl.DateTimeFormat("en-KE", { hour: "numeric", minute: "2-digit", timeZone: "Africa/Nairobi" }).format(new Date(value));

export function EventsPageClient() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All events");
  const [view, setView] = useState<"upcoming" | "past" | "all">("upcoming");
  const [now, setNow] = useState<number | null>(null);

  async function load() {
    setLoading(true); setError("");
    try {
      setEvents(await getPublishedEvents());
      setNow(Date.now());
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load events.");
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    let active = true;
    getPublishedEvents()
      .then((items) => {
        if (!active) return;
        setEvents(items);
        setNow(Date.now());
        setError("");
      })
      .catch((cause: unknown) => {
        if (!active) return;
        setError(cause instanceof Error ? cause.message : "Unable to load events.");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return events.filter((event) => {
      const matchesCategory = category === "All events" || event.category.toLowerCase() === category.toLowerCase();
      const matchesQuery = !q || [event.title, event.summary, event.description, event.category, event.venue].some((v) => v?.toLowerCase().includes(q));
      const eventEnded = now !== null && new Date(event.endsAt).getTime() < now;
      const matchesDate = view === "all" || now === null || (view === "past" ? eventEnded && event.lifecycle !== "CANCELLED" : !eventEnded);
      return matchesCategory && matchesQuery && matchesDate;
    });
  }, [events, query, category, view, now]);

  const orderedEvents = view === "past" ? [...filtered].sort((a, b) => new Date(b.startsAt).getTime() - new Date(a.startsAt).getTime()) : filtered;
  const featured = view === "past" ? orderedEvents[0] : orderedEvents.find((event) => event.lifecycle !== "COMPLETED" && event.lifecycle !== "CANCELLED");
  const remaining = orderedEvents.filter((event) => event.id !== featured?.id);

  return (
    <main style={{ background: theme.fog, color: theme.navy }}>
      <section className="relative overflow-hidden" style={{ background: theme.navy }}>
        <div className="pointer-events-none absolute -right-28 -top-40 h-[28rem] w-[28rem] rounded-full opacity-20 blur-3xl" style={{ background: theme.aqua }} />
        <div className="pointer-events-none absolute -bottom-56 left-1/4 h-[30rem] w-[30rem] rounded-full bg-blue-300/10 blur-3xl" />
        <div className="relative mx-auto max-w-7xl px-5 pb-20 pt-16 sm:px-8 sm:pb-24 sm:pt-24">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-xs font-semibold uppercase tracking-[.18em] text-[#CBF3EF]">
            <Sparkles size={14} /> Engineering Hub · Events
          </div>
          <div className="mt-8 grid gap-12 lg:grid-cols-[1.15fr_.85fr] lg:items-end">
            <div>
              <p className="text-sm font-semibold tracking-wide text-[#8DE3DA]">CONNECT · LEARN · BUILD</p>
              <h1 className="mt-4 max-w-3xl text-4xl font-semibold leading-[1.08] tracking-tight text-white sm:text-6xl">
                Where engineering ideas become shared experiences.
              </h1>
              <p className="mt-6 max-w-2xl text-base leading-8 text-slate-300 sm:text-lg">
                Discover workshops, technical talks, competitions and community experiences happening across the engineering community at Chuka University.
              </p>
              <a href="#discover-events" className="mt-8 inline-flex items-center gap-3 rounded-xl px-5 py-3.5 text-sm font-bold transition hover:-translate-y-0.5" style={{ background: theme.aqua, color: theme.navy }}>
                Explore upcoming events <ArrowRight size={17} />
              </a>
            </div>
            <div className="rounded-3xl border border-white/15 bg-white/[.07] p-6 backdrop-blur sm:p-8">
              <p className="text-sm font-semibold text-[#8DE3DA]">MORE THAN A CALENDAR</p>
              <div className="mt-5 grid grid-cols-2 gap-5">
                <div><p className="text-3xl font-semibold text-white">{events.length}</p><p className="mt-1 text-sm text-slate-300">Published events</p></div>
                <div><p className="text-3xl font-semibold text-white">01</p><p className="mt-1 text-sm text-slate-300">Engineering community</p></div>
              </div>
              <div className="mt-7 border-t border-white/15 pt-5 text-sm leading-6 text-slate-300">
                Register, follow event updates, access shared resources and keep track of your participation from one place.
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="discover-events" className="mx-auto max-w-7xl px-5 py-14 sm:px-8 sm:py-20">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div><p className="text-xs font-bold uppercase tracking-[.18em]" style={{ color: theme.aquaText }}>{view === "past" ? "Explore our event history" : "Find your next experience"}</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">{view === "past" ? "Past events" : "Discover events"}</h2>
            <p className="mt-3 max-w-xl text-sm leading-7" style={{ color: theme.muted }}>{view === "past" ? "Explore previous workshops, talks, competitions and community activities, with access to their published documentation and resources." : "Explore what is happening, find opportunities to participate and connect with the people building what comes next."}</p>
          </div>
          <div className="flex rounded-xl border p-1" style={{ borderColor: theme.border, background: "white" }}>
            <button onClick={() => setView("upcoming")} className="rounded-lg px-4 py-2 text-sm font-semibold" style={{ background: view === "upcoming" ? theme.navy : "transparent", color: view === "upcoming" ? "white" : theme.muted }}>Upcoming</button>
            <button onClick={() => setView("past")} className="rounded-lg px-4 py-2 text-sm font-semibold" style={{ background: view === "past" ? theme.navy : "transparent", color: view === "past" ? "white" : theme.muted }}>Past events</button>
            <button onClick={() => setView("all")} className="rounded-lg px-4 py-2 text-sm font-semibold" style={{ background: view === "all" ? theme.navy : "transparent", color: view === "all" ? "white" : theme.muted }}>All events</button>
          </div>
        </div>

        <div className="mt-8 grid gap-3 lg:grid-cols-[minmax(0,1fr)_auto]">
          <label className="flex h-12 items-center gap-3 rounded-xl border bg-white px-4" style={{ borderColor: theme.border }}>
            <Search size={18} style={{ color: theme.muted }} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search events, topics or venues..." className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400" />
          </label>
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <SlidersHorizontal size={16} className="shrink-0" style={{ color: theme.muted }} />
            {categories.map((item) => <button key={item} onClick={() => setCategory(item)} className="shrink-0 rounded-full border px-4 py-2 text-xs font-semibold transition" style={{ borderColor: category === item ? theme.navy : theme.border, background: category === item ? theme.navy : "white", color: category === item ? "white" : theme.muted }}>{item}</button>)}
          </div>
        </div>

        {loading ? <div className="mt-12 grid gap-5 md:grid-cols-2"><div className="h-72 animate-pulse rounded-3xl bg-white" /><div className="h-72 animate-pulse rounded-3xl bg-white" /></div> :
        error ? <div className="mt-10 rounded-2xl border bg-white p-8 text-center" style={{ borderColor: theme.border }}><p className="font-semibold">Events could not be loaded</p><p className="mt-2 text-sm" style={{ color: theme.muted }}>{error}</p><button onClick={() => void load()} className="mt-5 rounded-lg px-4 py-2 text-sm font-semibold text-white" style={{ background: theme.navy }}>Try again</button></div> :
        filtered.length === 0 ? <div className="mt-10 rounded-2xl border bg-white px-6 py-16 text-center" style={{ borderColor: theme.border }}><CalendarDays className="mx-auto" size={30} style={{ color: theme.aquaText }} /><h3 className="mt-4 text-lg font-semibold">No matching events</h3><p className="mt-2 text-sm" style={{ color: theme.muted }}>Try a different search or category.</p><button onClick={() => { setQuery(""); setCategory("All events"); setView("all"); }} className="mt-5 text-sm font-bold" style={{ color: theme.aquaText }}>Clear filters</button></div> :
        <div className="mt-10">
          {featured && <Link href={`/events/${featured.slug}`} className="group grid overflow-hidden rounded-3xl border bg-white shadow-sm transition hover:shadow-lg motion-reduce:transition-none lg:grid-cols-[.95fr_1.05fr]" style={{ borderColor: theme.border }}>
            <div className="relative min-h-64 overflow-hidden" style={{ background: featured.coverImageUrl ? `linear-gradient(0deg,rgba(16,42,67,.12),rgba(16,42,67,.12)),url("${featured.coverImageUrl}") center/cover` : `linear-gradient(135deg, ${theme.navy}, ${theme.navy2})` }}>
              <span className="absolute left-6 top-6 rounded-full px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider" style={{ background: theme.pale, color: theme.aquaText }}>{view === "past" ? "Past event archive" : "Featured event"}</span>
              <div className="absolute bottom-6 left-6 right-6"><p className="text-sm font-semibold text-white/75">{featured.category}</p><p className="mt-2 text-2xl font-semibold text-white sm:text-3xl">{featured.title}</p></div>
            </div>
            <div className="flex flex-col justify-center p-7 sm:p-10">
              <p className="text-xs font-bold uppercase tracking-[.16em]" style={{ color: theme.aquaText }}>{view === "past" ? "From our archive" : featured.lifecycle === "ONGOING" ? "Happening now" : "Next up"}</p>
              <h3 className="mt-3 text-2xl font-semibold leading-tight sm:text-3xl">{featured.title}</h3>
              <p className="mt-4 line-clamp-3 text-sm leading-7" style={{ color: theme.muted }}>{featured.summary}</p>
              <div className="mt-6 grid gap-3 text-sm sm:grid-cols-2">
                <span className="flex items-center gap-2" style={{ color: theme.muted }}><CalendarDays size={16} />{dateLabel(featured.startsAt)}</span>
                <span className="flex items-center gap-2" style={{ color: theme.muted }}><MapPin size={16} />{featured.venue || "Venue to be announced"}</span>
                <span className="flex items-center gap-2" style={{ color: theme.muted }}><Clock3 size={16} />{timeLabel(featured.startsAt)} EAT</span>
              </div>
              <span className="mt-8 inline-flex items-center gap-2 text-sm font-bold" style={{ color: theme.aquaText }}>{view === "past" ? "Explore event archive" : "View event details"} <ArrowRight size={16} className="transition group-hover:translate-x-1 motion-reduce:transform-none motion-reduce:transition-none" /></span>
            </div>
          </Link>}
          {remaining.length > 0 && <div className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {remaining.map((event) => <Link key={event.id} href={`/events/${event.slug}`} className="group overflow-hidden rounded-2xl border bg-white transition hover:-translate-y-1 hover:shadow-lg motion-reduce:transform-none motion-reduce:transition-none" style={{ borderColor: theme.border }}>
              <div className="relative h-44" style={{ background: event.coverImageUrl ? `url("${event.coverImageUrl}") center/cover` : `linear-gradient(135deg, ${theme.navy2}, ${theme.navy})` }}>
                <span className="absolute left-4 top-4 rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wider" style={{ background: theme.pale, color: theme.aquaText }}>{event.category}</span>
              </div>
              <div className="p-5"><h3 className="text-lg font-semibold leading-snug group-hover:underline">{event.title}</h3><p className="mt-2 line-clamp-2 text-sm leading-6" style={{ color: theme.muted }}>{event.summary}</p>
                <div className="mt-5 space-y-2 text-xs" style={{ color: theme.muted }}><p className="flex items-center gap-2"><CalendarDays size={14} />{dateLabel(event.startsAt)}</p><p className="flex items-center gap-2"><MapPin size={14} />{event.venue || "Venue to be announced"}</p></div>
                <div className="mt-5 flex items-center justify-between border-t pt-4 text-sm" style={{ borderColor: theme.border }}><span className="font-bold" style={{ color: theme.aquaText }}>Explore event</span><ArrowRight size={16} style={{ color: theme.aquaText }} /></div>
              </div>
            </Link>)}
          </div>}
        </div>}
      </section>
      <section className="px-5 pb-16 sm:px-8 sm:pb-20"><div className="mx-auto flex max-w-7xl flex-col gap-6 rounded-3xl p-8 sm:flex-row sm:items-center sm:justify-between sm:p-10" style={{ background: "#CBF3EF" }}>
        <div><p className="text-xs font-bold uppercase tracking-[.16em]" style={{ color: theme.aquaText }}>Be part of the community</p><h2 className="mt-2 text-2xl font-semibold" style={{ color: theme.navy }}>Have an event worth sharing?</h2><p className="mt-2 max-w-xl text-sm leading-6" style={{ color: theme.navy2 }}>Authorized class representatives and community leaders can submit and manage engineering events.</p></div>
        <Link href="/events/manage" className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-bold text-white" style={{ background: theme.navy }}>Event management <ArrowRight size={16} /></Link>
      </div></section>
    </main>
  );
}
