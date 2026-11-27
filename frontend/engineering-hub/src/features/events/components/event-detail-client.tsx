"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, CalendarDays, Clock3, ExternalLink, MapPin, ShieldCheck, Users } from "lucide-react";
import type { EventItem } from "@/features/events/types/event.types";
import { getEventBySlug } from "@/features/events/services/events-api";

type Props = { slug: string };
const dateText = (value: string) => new Intl.DateTimeFormat("en-KE", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Nairobi" }).format(new Date(value));
const timeText = (value: string) => new Intl.DateTimeFormat("en-KE", { hour: "numeric", minute: "2-digit", timeZone: "Africa/Nairobi" }).format(new Date(value));

export function EventDetailClient({ slug }: Props) {
  const [event, setEvent] = useState<EventItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [phone, setPhone] = useState("");
  const [amount, setAmount] = useState("");
  const [manualMethod, setManualMethod] = useState("MPESA_MANUAL");
  const [reference, setReference] = useState("");
  const [reminderAt, setReminderAt] = useState("");
  useEffect(() => {
    getEventBySlug(slug).then(setEvent).catch((e) => setMessage(e instanceof Error ? e.message : "Unable to load event.")).finally(() => setLoading(false));
  }, [slug]);

  async function register() {
    if (!event) return;
    setBusy(true); setMessage("");
    try {
      const response = await fetch(`/api/content/events/${event.id}/register`, { method: "POST" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Registration failed.");
      setMessage(data.data?.status === "WAITLISTED" ? `You are on the waitlist (position ${data.data.waitlistPosition}).` : "Your registration is confirmed.");
    } catch (e) { setMessage(e instanceof Error ? e.message : "Registration failed."); }
    finally { setBusy(false); }
  }
  async function pay() {
    if (!event) return;
    setBusy(true); setMessage("");
    try {
      const response = await fetch(`/api/content/events/${event.id}/payments/stk`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ phoneNumber: phone, amount: Number(amount) }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Could not start payment.");
      setMessage("M-Pesa prompt sent. Complete the payment on your phone, then wait for confirmation.");
    } catch (e) { setMessage(e instanceof Error ? e.message : "Payment could not be started."); }
    finally { setBusy(false); }
  }

  async function submitManualPayment() {
    if (!event) return;
    setBusy(true); setMessage("");
    try {
      const response = await fetch(`/api/content/events/${event.id}/payments/manual`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: Number(amount), method: manualMethod, transactionCode: reference }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Could not submit payment.");
      setMessage("Payment details submitted. An event organizer must verify this payment.");
      setReference("");
    } catch (e) { setMessage(e instanceof Error ? e.message : "Payment submission failed."); }
    finally { setBusy(false); }
  }
  async function scheduleReminder() {
    if (!event || !reminderAt) return;
    setBusy(true); setMessage("");
    try {
      const response = await fetch(`/api/content/events/${event.id}/reminders`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ remindAt: new Date(reminderAt).toISOString() }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Could not schedule reminder.");
      setMessage("Reminder scheduled.");
      setReminderAt("");
    } catch (e) { setMessage(e instanceof Error ? e.message : "Reminder could not be scheduled."); }
    finally { setBusy(false); }
  }

  if (loading) return <main className="min-h-[60vh] bg-[#F0F4F8] px-5 py-20"><div className="mx-auto max-w-5xl animate-pulse rounded-3xl bg-white p-12">Loading event details…</div></main>;
  if (!event) return <main className="min-h-[60vh] bg-[#F0F4F8] px-5 py-20"><div className="mx-auto max-w-3xl rounded-3xl bg-white p-10 text-center"><h1 className="text-2xl font-semibold text-[#102A43]">Event unavailable</h1><p className="mt-3 text-sm text-slate-500">{message}</p><Link href="/events" className="mt-6 inline-flex text-sm font-bold text-[#0F766E]">Back to events</Link></div></main>;

  const finance = (event as EventItem & { financialConfig?: { mode: string; targetAmount: string | number; minimumDeposit?: string | number | null; allowInstallments: boolean } }).financialConfig;
  const albums = (event as EventItem & { albums?: Array<{ id: string; title: string; description?: string | null; resources: Array<{ id: string; title: string; url?: string | null; type: string }> }> }).albums || [];
  return <main className="min-h-screen bg-[#F0F4F8] text-[#102A43]">
    <div className="bg-[#102A43] text-white">
      <div className="mx-auto max-w-6xl px-5 pb-12 pt-8 sm:px-8 sm:pb-16">
        <Link href="/events" className="inline-flex items-center gap-2 text-sm font-semibold text-[#CBF3EF]"><ArrowLeft size={16}/> All events</Link>
        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_320px] lg:items-end">
          <div><span className="rounded-full bg-[#CBF3EF] px-3 py-1.5 text-xs font-bold text-[#0F766E]">{event.category}</span><h1 className="mt-5 max-w-3xl text-3xl font-semibold leading-tight sm:text-5xl">{event.title}</h1><p className="mt-5 max-w-2xl text-base leading-8 text-slate-300">{event.summary}</p></div>
          <div className="rounded-2xl border border-white/15 bg-white/10 p-5"><p className="text-xs font-bold uppercase tracking-wider text-[#8DE3DA]">Event schedule</p><p className="mt-3 flex items-center gap-2 text-sm"><CalendarDays size={16}/>{dateText(event.startsAt)}</p><p className="mt-2 flex items-center gap-2 text-sm"><Clock3 size={16}/>{timeText(event.startsAt)} – {timeText(event.endsAt)} EAT</p><p className="mt-2 flex items-center gap-2 text-sm"><MapPin size={16}/>{event.venue || "Venue to be announced"}</p></div>
        </div>
      </div>
    </div>
    <div className="mx-auto grid max-w-6xl gap-8 px-5 py-10 sm:px-8 lg:grid-cols-[1fr_340px]">
      <div className="min-w-0">
        {event.coverImageUrl && <div className="mb-8 h-64 overflow-hidden rounded-3xl bg-cover bg-center sm:h-96" style={{ backgroundImage: `url("${event.coverImageUrl}")` }} />}
        <section className="rounded-2xl border border-[#D9E2EC] bg-white p-6 sm:p-8"><h2 className="text-xl font-semibold">About this event</h2><div className="mt-5 whitespace-pre-wrap text-sm leading-8 text-[#486581]">{event.description}</div></section>
        {event.resources?.length ? <section className="mt-6 rounded-2xl border border-[#D9E2EC] bg-white p-6"><h2 className="text-lg font-semibold">Event resources</h2><div className="mt-4 grid gap-3 sm:grid-cols-2">{event.resources.map((resource) => <a key={resource.id} href={resource.url || "#"} target="_blank" rel="noreferrer" className="flex items-center justify-between rounded-xl border border-[#D9E2EC] p-4 text-sm hover:border-[#2EC4B6]"><span>{resource.title}</span><ExternalLink size={15}/></a>)}</div></section> : null}
        {albums.length > 0 && <section className="mt-6 rounded-2xl border border-[#D9E2EC] bg-white p-6"><h2 className="text-lg font-semibold">Event gallery</h2>{albums.map((album) => <div key={album.id} className="mt-4"><h3 className="font-semibold">{album.title}</h3><p className="mt-1 text-sm text-slate-500">{album.description}</p><div className="mt-3 grid gap-3 sm:grid-cols-2">{album.resources.map((resource) => <a key={resource.id} href={resource.url || "#"} target="_blank" rel="noreferrer" className="rounded-xl bg-[#F0F4F8] p-3 text-sm text-[#0F766E]">{resource.title}</a>)}</div></div>)}</section>}
      </div>
      <aside className="space-y-5">
        <section className="rounded-2xl border border-[#D9E2EC] bg-white p-6 shadow-sm"><h2 className="text-lg font-semibold">Take part</h2><p className="mt-2 text-sm leading-6 text-[#627D98]">{event._count?.registrations ?? 0} registered{event.capacity ? ` · ${event.capacity} places` : ""}</p>
          {event.registrationMode === "EXTERNAL" ? <a href={event.registrationUrl || "#"} target="_blank" rel="noreferrer" className="mt-5 flex items-center justify-center gap-2 rounded-xl bg-[#102A43] px-4 py-3 text-sm font-bold text-white">Register externally <ExternalLink size={15}/></a> : <button disabled={busy} onClick={() => void register()} className="mt-5 w-full rounded-xl bg-[#102A43] px-4 py-3 text-sm font-bold text-white disabled:opacity-50">{busy ? "Please wait…" : "Register for this event"}</button>}
          {event.registrationMode === "BOTH" && event.registrationUrl && <a href={event.registrationUrl} target="_blank" rel="noreferrer" className="mt-3 block text-center text-sm font-semibold text-[#0F766E]">Or register using external link</a>}
          {message && <p role="status" className="mt-4 rounded-xl bg-[#CBF3EF] p-3 text-sm text-[#0F766E]">{message}</p>}
        </section>
        {finance && <section className="rounded-2xl border border-[#D9E2EC] bg-white p-6"><div className="flex items-center gap-2"><ShieldCheck size={18} className="text-[#0F766E]"/><h2 className="text-lg font-semibold">Event contribution</h2></div><p className="mt-2 text-sm text-[#627D98]">{finance.mode === "SAVINGS_GOAL" ? "Contribution target" : "Registration contribution"}</p><p className="mt-1 text-2xl font-semibold">KES {Number(finance.targetAmount).toLocaleString("en-KE")}</p>{finance.minimumDeposit && <p className="mt-1 text-xs text-slate-500">Minimum deposit: KES {Number(finance.minimumDeposit).toLocaleString("en-KE")}</p>}
          <label className="mt-5 block text-xs font-semibold text-[#486581]">M-Pesa phone number<input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="07XXXXXXXX" className="mt-2 w-full rounded-lg border border-[#D9E2EC] px-3 py-2.5 text-sm outline-none focus:border-[#2EC4B6]"/></label>
          <label className="mt-3 block text-xs font-semibold text-[#486581]">Amount (KES)<input type="number" min="1" step="1" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder={String(finance.minimumDeposit || finance.targetAmount)} className="mt-2 w-full rounded-lg border border-[#D9E2EC] px-3 py-2.5 text-sm outline-none focus:border-[#2EC4B6]"/></label>
          <button onClick={() => void pay()} disabled={busy || !phone.trim() || !amount} className="mt-4 w-full rounded-xl bg-[#2EC4B6] px-4 py-3 text-sm font-bold text-[#102A43] disabled:opacity-50">Pay with M-Pesa</button>
          <p className="mt-3 text-xs leading-5 text-slate-500">You must be registered before making a payment. Confirmation is recorded after the payment provider confirms the transaction.</p>
          <div className="mt-5 border-t border-[#D9E2EC] pt-5">
            <p className="text-sm font-semibold">Or submit an offline payment</p>
            <select value={manualMethod} onChange={(e) => setManualMethod(e.target.value)} className="mt-3 w-full rounded-lg border border-[#D9E2EC] px-3 py-2.5 text-sm"><option value="MPESA_MANUAL">M-Pesa (manual receipt)</option><option value="BANK_TRANSFER">Bank transfer</option><option value="CASH">Cash</option><option value="OTHER">Other</option></select>
            <input value={reference} onChange={(e) => setReference(e.target.value)} placeholder="Transaction reference / receipt number" className="mt-3 w-full rounded-lg border border-[#D9E2EC] px-3 py-2.5 text-sm"/>
            <button onClick={() => void submitManualPayment()} disabled={busy || !amount} className="mt-3 w-full rounded-xl border border-[#D9E2EC] px-4 py-3 text-sm font-bold">Submit payment for review</button>
          </div>
        </section>}
        <section className="rounded-2xl border border-[#D9E2EC] bg-white p-5"><h2 className="text-sm font-semibold">Set an event reminder</h2><input type="datetime-local" value={reminderAt} onChange={(e) => setReminderAt(e.target.value)} className="mt-3 w-full rounded-lg border border-[#D9E2EC] px-3 py-2.5 text-sm"/><button onClick={() => void scheduleReminder()} disabled={busy || !reminderAt} className="mt-3 w-full rounded-xl bg-[#102A43] px-4 py-3 text-sm font-bold text-white">Schedule reminder</button><p className="mt-2 text-xs leading-5 text-slate-500">This saves a reminder request. Delivery notifications will be enabled when the platform notification worker is connected.</p></section>
        <div className="rounded-2xl bg-[#CBF3EF] p-5"><div className="flex items-center gap-2 text-sm font-bold text-[#0F766E]"><Users size={17}/> Stay connected</div><p className="mt-2 text-sm leading-6 text-[#243B53]">Keep your registration details and event updates accessible through Engineering Hub.</p></div>
      </aside>
    </div>
  </main>;
}
