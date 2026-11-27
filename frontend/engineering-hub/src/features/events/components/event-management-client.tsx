"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { ArrowLeft, CalendarPlus, ExternalLink, RefreshCw } from "lucide-react";
import type { EventItem } from "../types/event.types";
import { createEvent, getManagedEvents } from "../services/events-api";

const field = "mt-1 w-full rounded-xl border border-[#D9E2EC] bg-white px-3 py-2.5 text-sm text-[#102A43] outline-none focus:border-[#2EC4B6]";
export function EventManagementClient() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  async function load() {
    setLoading(true); setError("");
    try { setEvents(await getManagedEvents()); }
    catch (e) { setError(e instanceof Error ? e.message : "Unable to load events."); }
    finally { setLoading(false); }
  }
  useEffect(() => { void load(); }, []);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setSaving(true); setNotice(""); setError("");
    const formElement = e.currentTarget;
    const form = new FormData(formElement);
    const payload = Object.fromEntries(form.entries());
    try {
      await createEvent({
        title: String(payload.title), summary: String(payload.summary), description: String(payload.description),
        category: String(payload.category), venue: String(payload.venue), onlineUrl: String(payload.onlineUrl || ""),
        startsAt: new Date(String(payload.startsAt)).toISOString(), endsAt: new Date(String(payload.endsAt)).toISOString(),
        registrationMode: String(payload.registrationMode) as EventItem["registrationMode"],
        registrationUrl: String(payload.registrationUrl || ""), capacity: payload.capacity ? Number(payload.capacity) : null,
      });
      formElement.reset(); setNotice("Event saved as a draft. Review it and publish when it is ready."); await load();
    } catch (err) { setError(err instanceof Error ? err.message : "Could not create event."); }
    finally { setSaving(false); }
  }
  async function publish(id: string) {
    setError(""); setNotice("");
    try {
      const response = await fetch(`/api/content/events/${id}/publish`, { method: "POST" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Unable to publish event.");
      setNotice("Event published."); await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to publish event."); }
  }
  return <main className="min-h-screen bg-[#F0F4F8] px-5 py-10 text-[#102A43] sm:px-8">
    <div className="mx-auto max-w-6xl">
      <Link href="/events" className="inline-flex items-center gap-2 text-sm font-semibold text-[#0F766E]"><ArrowLeft size={16}/> Public events</Link>
      <div className="mt-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-xs font-bold uppercase tracking-[.18em] text-[#0F766E]">Organizer workspace</p><h1 className="mt-2 text-3xl font-semibold">Event management</h1><p className="mt-2 text-sm text-[#627D98]">Create event drafts, review details and publish when ready.</p></div><button onClick={() => void load()} className="inline-flex items-center gap-2 self-start rounded-xl border border-[#D9E2EC] bg-white px-4 py-2.5 text-sm font-semibold"><RefreshCw size={15}/> Refresh</button></div>
      {notice && <p role="status" className="mt-5 rounded-xl bg-[#CBF3EF] p-4 text-sm text-[#0F766E]">{notice}</p>}
      {error && <p role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</p>}
      <div className="mt-8 grid gap-7 lg:grid-cols-[minmax(0,1fr)_380px]">
        <section className="rounded-2xl border border-[#D9E2EC] bg-white p-6">
          <div className="flex items-center gap-2"><CalendarPlus size={18} className="text-[#0F766E]"/><h2 className="text-lg font-semibold">Create an event</h2></div>
          <form onSubmit={submit} className="mt-5 space-y-4">
            <label className="block text-xs font-semibold">Event title<input name="title" required maxLength={140} className={field}/></label>
            <label className="block text-xs font-semibold">Short summary<textarea name="summary" required rows={2} maxLength={300} className={field}/></label>
            <label className="block text-xs font-semibold">Full description<textarea name="description" required rows={5} className={field}/></label>
            <div className="grid gap-4 sm:grid-cols-2"><label className="block text-xs font-semibold">Category<select name="category" className={field}><option>Workshop</option><option>Seminar</option><option>Competition</option><option>Conference</option><option>Career</option><option>Community</option><option>Other</option></select></label><label className="block text-xs font-semibold">Registration mode<select name="registrationMode" className={field}><option value="INTERNAL">Engineering Hub registration</option><option value="EXTERNAL">External registration</option><option value="BOTH">Both</option></select></label></div>
            <label className="block text-xs font-semibold">Venue<input name="venue" className={field} placeholder="Engineering block, Chuka University"/></label>
            <div className="grid gap-4 sm:grid-cols-2"><label className="block text-xs font-semibold">Starts at<input name="startsAt" type="datetime-local" required className={field}/></label><label className="block text-xs font-semibold">Ends at<input name="endsAt" type="datetime-local" required className={field}/></label></div>
            <div className="grid gap-4 sm:grid-cols-2"><label className="block text-xs font-semibold">Capacity (optional)<input name="capacity" type="number" min="1" step="1" className={field}/></label><label className="block text-xs font-semibold">External registration URL<input name="registrationUrl" type="url" className={field} placeholder="https://..."/></label></div>
            <button disabled={saving} className="w-full rounded-xl bg-[#102A43] px-5 py-3 text-sm font-bold text-white disabled:opacity-50">{saving ? "Saving draft…" : "Save event draft"}</button>
          </form>
        </section>
        <section className="rounded-2xl border border-[#D9E2EC] bg-white p-6">
          <h2 className="text-lg font-semibold">Your events</h2><p className="mt-1 text-xs text-[#829AB1]">Drafts and published events available to your account.</p>
          {loading ? <p className="mt-6 text-sm text-slate-500">Loading…</p> : events.length === 0 ? <p className="mt-6 rounded-xl bg-[#F0F4F8] p-4 text-sm text-slate-500">No managed events yet.</p> : <div className="mt-5 space-y-3">{events.map((event) => <div key={event.id} className="rounded-xl border border-[#D9E2EC] p-4"><div className="flex items-start justify-between gap-3"><div><h3 className="font-semibold">{event.title}</h3><p className="mt-1 text-xs text-[#627D98]">{event.category} · {new Date(event.startsAt).toLocaleDateString("en-KE")}</p></div><span className="rounded-full bg-[#F0F4F8] px-2.5 py-1 text-[10px] font-bold uppercase text-[#486581]">{event.publicationStatus}</span></div><div className="mt-4 flex flex-wrap gap-3">{event.publicationStatus !== "PUBLISHED" && <button onClick={() => void publish(event.id)} className="text-xs font-bold text-[#0F766E]">Publish</button>}<Link href={`/events/manage/${event.id}`} className="text-xs font-bold text-[#102A43]">Operations</Link>{event.publicationStatus === "PUBLISHED" && <Link href={`/events/${event.slug}`} className="inline-flex items-center gap-1 text-xs font-bold text-[#0F766E]">View public page <ExternalLink size={12}/></Link>}</div></div>)}</div>}
        </section>
      </div>
    </div>
  </main>;
}
