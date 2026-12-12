"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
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
  const [registrationStatus, setRegistrationStatus] = useState<"REGISTERED" | "WAITLISTED" | "CANCELLED" | null>(null);
  const [waitlistPosition, setWaitlistPosition] = useState<number | null>(null);
  const [pass, setPass] = useState<{ registration: { id: string }; qr: { registrationId: string; signature: string } } | null>(null);
  const [authRequired, setAuthRequired] = useState(false);
  const qrRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    let active = true;
    getEventBySlug(slug).then(async (loaded) => {
      if (!active) return;
      setEvent(loaded);
      try {
        const response = await fetch("/api/content/events/" + loaded.id + "/pass", { cache: "no-store" });
        if (!response.ok) return;
        const result = await response.json();
        if (active && result.data?.registration) {
          setPass(result.data);
          setRegistrationStatus("REGISTERED");
        }
      } catch { /* Public event details remain available without a session. */ }
    }).catch((e) => { if (active) setMessage(e instanceof Error ? e.message : "Unable to load event."); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [slug]);

  useEffect(() => {
    if (!pass || !qrRef.current) return;
    let cancelled = false;
    const draw = () => {
      if (cancelled || !qrRef.current) return;
      const qrWindow = window as unknown as { QRCode?: new (element: HTMLElement, options: { text: string; width: number; height: number; colorDark: string; colorLight: string; correctLevel: number }) => unknown; QRCodeCorrectLevel?: { M: number } };
      if (!qrWindow.QRCode) return;
      qrRef.current.replaceChildren();
      new qrWindow.QRCode(qrRef.current, {
        text: JSON.stringify(pass.qr),
        width: 224,
        height: 224,
        colorDark: "#102A43",
        colorLight: "#FFFFFF",
        correctLevel: qrWindow.QRCodeCorrectLevel?.M ?? 0,
      });
    };
    const qrWindow = window as unknown as { QRCode?: unknown };
    if (qrWindow.QRCode) draw();
    else {
      let script = document.querySelector<HTMLScriptElement>('script[data-engineering-hub-qr="true"]');
      if (!script) {
        script = document.createElement("script");
        script.src = "/vendor/qrcode.js";
        script.async = true;
        script.dataset.engineeringHubQr = "true";
        document.head.appendChild(script);
      }
      script.addEventListener("load", draw, { once: true });
      script.addEventListener("error", () => { if (!cancelled) setMessage("Unable to load the event pass QR generator. Please refresh the page."); }, { once: true });
    }
    return () => { cancelled = true; };
  }, [pass]);

  async function register() {
    if (!event) return;
    setBusy(true); setMessage("");
    try {
      const response = await fetch(`/api/content/events/${event.id}/register`, { method: "POST" });
      const data = await response.json();
      if (response.status === 401) { setAuthRequired(true); throw new Error("Sign in to register for this event."); }
      if (!response.ok) throw new Error(data.message || "Registration failed.");
      const status = data.data?.status;
      setRegistrationStatus(status === "WAITLISTED" ? "WAITLISTED" : "REGISTERED");
      setWaitlistPosition(data.data?.waitlistPosition ?? null);
      setMessage(status === "WAITLISTED" ? "You are on the waitlist (position " + data.data.waitlistPosition + ")." : "Your registration is confirmed.");
      if (status !== "WAITLISTED") {
        const passResponse = await fetch("/api/content/events/" + event.id + "/pass", { cache: "no-store" });
        if (passResponse.ok) { const passData = await passResponse.json(); setPass(passData.data); }
      }
    } catch (e) { setMessage(e instanceof Error ? e.message : "Registration failed."); }
    finally { setBusy(false); }
  }
  async function cancelRegistration() {
    if (!event) return;
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/content/events/" + event.id + "/register/cancel", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ reason: "Cancelled by participant" }) });
      const data = await response.json();
      if (response.status === 401) { setAuthRequired(true); throw new Error("Sign in to manage your registration."); }
      if (!response.ok) throw new Error(data.message || "Could not cancel registration.");
      setRegistrationStatus("CANCELLED"); setPass(null); setWaitlistPosition(null);
      setMessage("Your registration has been cancelled.");
    } catch (e) { setMessage(e instanceof Error ? e.message : "Cancellation failed."); }
    finally { setBusy(false); }
  }
  async function pay() {
    if (!event) return;
    setBusy(true); setMessage("");
    try {
      const response = await fetch(`/api/content/events/${event.id}/payments/stk`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ phoneNumber: phone, amount: Number(amount) }) });
      const data = await response.json();
      if (response.status === 401) { setAuthRequired(true); throw new Error("Sign in before making a payment."); }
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
      if (response.status === 401) { setAuthRequired(true); throw new Error("Sign in before submitting a payment."); }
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
      if (response.status === 401) { setAuthRequired(true); throw new Error("Sign in before setting a reminder."); }
      if (!response.ok) throw new Error(data.message || "Could not schedule reminder.");
      setMessage("Reminder scheduled.");
      setReminderAt("");
    } catch (e) { setMessage(e instanceof Error ? e.message : "Reminder could not be scheduled."); }
    finally { setBusy(false); }
  }

  function addToGoogleCalendar() {
    if (!event) return;
    const format = (value: string) => new Date(value).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
    const params = new URLSearchParams({
      action: "TEMPLATE",
      text: event.title,
      dates: format(event.startsAt) + "/" + format(event.endsAt),
      details: [event.summary, event.description, "Event details: " + window.location.href].filter(Boolean).join("\n\n"),
      location: event.venue || "Venue to be announced",
    });
    window.open("https://calendar.google.com/calendar/render?" + params.toString(), "_blank", "noopener,noreferrer");
  }
  function downloadCalendarFile() {
    if (!event) return;
    const escapeIcs = (value: string) => value.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");
    const format = (value: string) => new Date(value).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
    const details = [event.summary, event.description, "Event details: " + window.location.href].filter(Boolean).join("\\n\\n");
    const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Engineering Hub//Events//EN", "CALSCALE:GREGORIAN", "BEGIN:VEVENT", "UID:" + event.id + "@engineeringhub", "DTSTAMP:" + format(new Date().toISOString()), "DTSTART:" + format(event.startsAt), "DTEND:" + format(event.endsAt), "SUMMARY:" + escapeIcs(event.title), "DESCRIPTION:" + escapeIcs(details), "LOCATION:" + escapeIcs(event.venue || "Venue to be announced"), "URL:" + window.location.href, "END:VEVENT", "END:VCALENDAR"].join("\r\n");
    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = (event.slug || "engineering-hub-event") + ".ics";
    anchor.click();
    URL.revokeObjectURL(url);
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
          <div><span className="rounded-full bg-[#CBF3EF] px-3 py-1.5 text-xs font-bold text-[#0F766E]">{event.lifecycle === "COMPLETED" ? "PAST EVENT ARCHIVE" : event.category}</span><h1 className="mt-5 max-w-3xl text-3xl font-semibold leading-tight sm:text-5xl">{event.title}</h1><p className="mt-5 max-w-2xl text-base leading-8 text-slate-300">{event.summary}</p></div>
          <div className="rounded-2xl border border-white/15 bg-white/10 p-5"><p className="text-xs font-bold uppercase tracking-wider text-[#8DE3DA]">Event schedule</p><p className="mt-3 flex items-center gap-2 text-sm"><CalendarDays size={16}/>{dateText(event.startsAt)}</p><p className="mt-2 flex items-center gap-2 text-sm"><Clock3 size={16}/>{timeText(event.startsAt)} – {timeText(event.endsAt)} EAT</p><p className="mt-2 flex items-center gap-2 text-sm"><MapPin size={16}/>{event.venue || "Venue to be announced"}</p></div>
        </div>
      </div>
    </div>
    <div className="mx-auto grid max-w-6xl gap-8 px-5 py-10 sm:px-8 lg:grid-cols-[1fr_340px]">
      <div className="min-w-0">
        {event.coverImageUrl && <div className="group mb-8 overflow-hidden rounded-3xl bg-[#E2E8F0]"><Image src={event.coverImageUrl} alt={`${event.title} event poster`} width={1200} height={900} unoptimized className="max-h-[34rem] w-full object-contain transition-transform duration-700 ease-out group-hover:scale-[1.01]"/></div>}
        <section className="rounded-2xl border border-[#D9E2EC] bg-white p-6 transition-shadow duration-300 hover:shadow-sm sm:p-8"><h2 className="text-xl font-semibold">{event.lifecycle === "COMPLETED" ? "Event overview" : "About this event"}</h2><div className="mt-5 whitespace-pre-wrap text-sm leading-8 text-[#486581]">{event.description}</div></section>
        {event.lifecycle === "COMPLETED" && event.archivePublished && <>
          {event.archiveSummary && <section className="mt-6 rounded-2xl border border-[#D9E2EC] bg-white p-6 sm:p-8"><h2 className="text-xl font-semibold">Event highlights</h2><p className="mt-4 whitespace-pre-wrap text-sm leading-8 text-[#486581]">{event.archiveSummary}</p></section>}
          {event.outcomes && <section className="mt-6 rounded-2xl border border-[#D9E2EC] bg-white p-6 sm:p-8"><h2 className="text-xl font-semibold">Outcomes and impact</h2><p className="mt-4 whitespace-pre-wrap text-sm leading-8 text-[#486581]">{event.outcomes}</p></section>}
          {event.reportSummary && <section className="mt-6 rounded-2xl border border-[#D9E2EC] bg-white p-6 sm:p-8"><h2 className="text-xl font-semibold">Event report</h2><p className="mt-4 whitespace-pre-wrap text-sm leading-8 text-[#486581]">{event.reportSummary}</p></section>}
          {event.archiveContributors && event.archiveContributors.length > 0 && <section className="mt-6 rounded-2xl border border-[#D9E2EC] bg-white p-6 sm:p-8"><h2 className="text-xl font-semibold">Speakers, facilitators and partners</h2><div className="mt-4 grid gap-3 sm:grid-cols-2">{event.archiveContributors.map((person, index) => <div key={person.name + index} className="rounded-xl bg-[#F0F4F8] p-4"><h3 className="font-semibold">{person.name}</h3>{person.role && <p className="mt-1 text-sm text-[#0F766E]">{person.role}</p>}{person.organization && <p className="mt-1 text-xs text-[#627D98]">{person.organization}</p>}{person.bio && <p className="mt-3 text-sm leading-6 text-[#486581]">{person.bio}</p>}</div>)}</div></section>}
        </>}
        {event.resources?.some((resource) => resource.type === "VIDEO" && resource.url) ? <section className="mt-6 rounded-2xl border border-[#D9E2EC] bg-white p-6"><h2 className="text-lg font-semibold">Event videos</h2><div className="mt-4 grid gap-5">{event.resources.filter((resource) => resource.type === "VIDEO" && resource.url).map((resource) => <div key={resource.id}><video controls preload="metadata" className="w-full rounded-xl bg-slate-950" src={resource.url || undefined}><track kind="captions" /></video><p className="mt-2 text-sm font-semibold">{resource.title}</p>{resource.description && <p className="mt-1 text-xs text-[#627D98]">{resource.description}</p>}</div>)}</div></section> : null}
        {event.resources?.some((resource) => resource.type === "DOCUMENT" && resource.url) ? <section className="mt-6 rounded-2xl border border-[#D9E2EC] bg-white p-6"><h2 className="text-lg font-semibold">Programmes, presentations & reports</h2><div className="mt-4 grid gap-3 sm:grid-cols-2">{event.resources.filter((resource) => resource.type === "DOCUMENT" && resource.url).map((resource) => <a key={resource.id} href={resource.url || "#"} target="_blank" rel="noreferrer" className="flex items-center justify-between rounded-xl border border-[#D9E2EC] p-4 text-sm transition hover:-translate-y-0.5 hover:border-[#2EC4B6] hover:shadow-sm"><span><strong className="block">{resource.title}</strong>{resource.description && <small className="mt-1 block text-[#627D98]">{resource.description}</small>}</span><ExternalLink size={15}/></a>)}</div></section> : null}
        {event.resources?.some((resource) => resource.type === "CERTIFICATE" && resource.url) ? <section className="mt-6 rounded-2xl border border-[#D9E2EC] bg-white p-6"><h2 className="text-lg font-semibold">Certificates and credentials</h2><div className="mt-4 grid gap-3 sm:grid-cols-2">{event.resources.filter((resource) => resource.type === "CERTIFICATE" && resource.url).map((resource) => <a key={resource.id} href={resource.url || "#"} target="_blank" rel="noreferrer" className="flex items-center justify-between rounded-xl border border-[#D9E2EC] p-4 text-sm hover:border-[#2EC4B6]"><span><strong className="block">{resource.title}</strong>{resource.description && <small className="mt-1 block text-[#627D98]">{resource.description}</small>}</span><ExternalLink size={15}/></a>)}</div></section> : null}
        {event.resources?.some((resource) => resource.type === "IMAGE" && resource.url) ? <section className="mt-6 rounded-2xl border border-[#D9E2EC] bg-white p-6"><h2 className="text-lg font-semibold">Event photos</h2><div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">{event.resources.filter((resource) => resource.type === "IMAGE" && resource.url && resource.url !== event.coverImageUrl).map((resource) => <a key={resource.id} href={resource.url || "#"} target="_blank" rel="noreferrer" className="group overflow-hidden rounded-xl bg-[#F0F4F8]"><Image src={resource.url || ""} alt={resource.title} width={640} height={480} unoptimized loading="lazy" className="aspect-[4/3] w-full object-cover transition-transform duration-500 group-hover:scale-105"/><span className="block p-2 text-xs font-medium">{resource.title}</span></a>)}</div></section> : null}
        {albums.length > 0 && <section className="mt-6 rounded-2xl border border-[#D9E2EC] bg-white p-6"><h2 className="text-lg font-semibold">Event gallery</h2>{albums.map((album) => <div key={album.id} className="mt-4"><h3 className="font-semibold">{album.title}</h3><p className="mt-1 text-sm text-slate-500">{album.description}</p><div className="mt-3 grid gap-3 sm:grid-cols-2">{album.resources.map((resource) => <a key={resource.id} href={resource.url || "#"} target="_blank" rel="noreferrer" className="rounded-xl bg-[#F0F4F8] p-3 text-sm text-[#0F766E]">{resource.title}</a>)}</div></div>)}</section>}
      </div>
      <aside className="space-y-5">
        {event.lifecycle === "COMPLETED" ? <section className="rounded-2xl border border-[#D9E2EC] bg-white p-6 shadow-sm"><p className="text-xs font-bold uppercase tracking-wider text-[#0F766E]">Past event</p><h2 className="mt-2 text-lg font-semibold">Event archive</h2><p className="mt-2 text-sm leading-6 text-[#627D98]">{event.archivePublished ? "This event’s documentation and published resources are available below." : "This event has ended. Its documentation is being prepared by the organisers."}</p><div className="mt-4 grid grid-cols-2 gap-3"><div className="rounded-xl bg-[#F0F4F8] p-3"><p className="text-xs text-[#627D98]">Registrations</p><p className="mt-1 text-xl font-semibold">{event._count?.registrations ?? 0}</p></div><div className="rounded-xl bg-[#F0F4F8] p-3"><p className="text-xs text-[#627D98]">Resources</p><p className="mt-1 text-xl font-semibold">{event.resources?.filter((resource) => resource.url).length ?? 0}</p></div></div></section> : <section className="rounded-2xl border border-[#D9E2EC] bg-white p-6 shadow-sm"><h2 className="text-lg font-semibold">Take part</h2><p className="mt-2 text-sm leading-6 text-[#627D98]">{event._count?.registrations ?? 0} registered{event.capacity ? ` · ${event.capacity} places` : ""}</p>
          {registrationStatus === "REGISTERED" ? <div className="mt-5 rounded-xl bg-[#CBF3EF] p-4"><p className="text-sm font-bold text-[#0F766E]">You’re registered</p><p className="mt-1 text-xs text-[#486581]">Your place at this event is confirmed.</p><button disabled={busy} onClick={() => void cancelRegistration()} className="mt-3 text-xs font-semibold text-red-700 underline">Cancel registration</button></div> :
            registrationStatus === "WAITLISTED" ? <div className="mt-5 rounded-xl bg-amber-50 p-4"><p className="text-sm font-bold text-amber-800">You’re on the waitlist</p><p className="mt-1 text-xs text-amber-700">{waitlistPosition ? "Position " + waitlistPosition : "We’ll update your place if a seat opens."}</p><button disabled={busy} onClick={() => void cancelRegistration()} className="mt-3 text-xs font-semibold text-red-700 underline">Leave waitlist</button></div> :
            event.registrationMode === "EXTERNAL" ? <a href={event.registrationUrl || "#"} target="_blank" rel="noreferrer" className="mt-5 flex items-center justify-center gap-2 rounded-xl bg-[#102A43] px-4 py-3 text-sm font-bold text-white">Register externally <ExternalLink size={15}/></a> :
            <button disabled={busy || event.lifecycle === "COMPLETED" || event.lifecycle === "CANCELLED"} onClick={() => void register()} className="mt-5 w-full rounded-xl bg-[#102A43] px-4 py-3 text-sm font-bold text-white disabled:opacity-50">{busy ? "Please wait…" : event.lifecycle === "COMPLETED" ? "Registration closed" : event.lifecycle === "CANCELLED" ? "Event cancelled" : "Register for this event"}</button>}
          {event.registrationMode === "BOTH" && event.registrationUrl && <a href={event.registrationUrl} target="_blank" rel="noreferrer" className="mt-3 block text-center text-sm font-semibold text-[#0F766E]">Or register using external link</a>}
          {authRequired && <div className="mt-4 rounded-xl border border-[#D9E2EC] p-3 text-sm"><p className="font-semibold">Sign in required</p><div className="mt-2 flex gap-3"><Link href="/login" className="font-bold text-[#0F766E] underline">Login</Link><Link href="/student/login" className="font-bold text-[#0F766E] underline">Student portal</Link></div></div>}
          {message && <p role="status" className="mt-4 rounded-xl bg-[#CBF3EF] p-3 text-sm text-[#0F766E]">{message}</p>}
        </section>}
        {event.lifecycle !== "COMPLETED" && pass && <section className="rounded-2xl border border-[#D9E2EC] bg-white p-5"><h2 className="text-sm font-semibold">Your event pass</h2><p className="mt-1 text-xs text-[#627D98]">Present this QR code at the event entrance.</p><div className="mx-auto mt-4 flex w-fit rounded-2xl border border-[#D9E2EC] bg-white p-3"><div ref={qrRef} aria-label="Secure event check-in QR code" /></div><p className="mt-3 break-all text-center text-[11px] text-[#627D98]">Registration ID: {pass.registration.id}</p><button onClick={() => navigator.clipboard.writeText(JSON.stringify(pass.qr))} className="mt-3 w-full text-xs font-bold text-[#0F766E] underline">Copy backup check-in code</button><p className="mt-2 text-center text-[11px] text-slate-500">Keep this pass private. It can be scanned once at the event entrance.</p></section>}
        {event.lifecycle !== "COMPLETED" && registrationStatus === "REGISTERED" && <section className="rounded-2xl border border-[#D9E2EC] bg-white p-5"><h2 className="text-sm font-semibold">Save this event to your calendar</h2><p className="mt-2 text-xs leading-5 text-[#627D98]">Add the confirmed event details to Google Calendar or download a calendar file for Outlook, Apple Calendar and other apps.</p><button onClick={addToGoogleCalendar} className="mt-4 w-full rounded-xl bg-[#102A43] px-4 py-3 text-sm font-bold text-white">Add to Google Calendar</button><button onClick={downloadCalendarFile} className="mt-2 w-full rounded-xl border border-[#D9E2EC] px-4 py-3 text-sm font-bold text-[#102A43]">Download .ics file</button></section>}
        {event.lifecycle !== "COMPLETED" && finance && <section className="rounded-2xl border border-[#D9E2EC] bg-white p-6"><div className="flex items-center gap-2"><ShieldCheck size={18} className="text-[#0F766E]"/><h2 className="text-lg font-semibold">Event contribution</h2></div><p className="mt-2 text-sm text-[#627D98]">{finance.mode === "SAVINGS_GOAL" ? "Contribution target" : "Registration contribution"}</p><p className="mt-1 text-2xl font-semibold">KES {Number(finance.targetAmount).toLocaleString("en-KE")}</p>{finance.minimumDeposit && <p className="mt-1 text-xs text-slate-500">Minimum deposit: KES {Number(finance.minimumDeposit).toLocaleString("en-KE")}</p>}
          {!pass && <p className="mt-3 rounded-lg bg-amber-50 p-3 text-xs text-amber-800">Register for this event first to unlock payments.</p>}
          <label className="mt-5 block text-xs font-semibold text-[#486581]">M-Pesa phone number<input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="07XXXXXXXX" className="mt-2 w-full rounded-lg border border-[#D9E2EC] px-3 py-2.5 text-sm outline-none focus:border-[#2EC4B6]"/></label>
          <label className="mt-3 block text-xs font-semibold text-[#486581]">Amount (KES)<input type="number" min="1" step="1" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder={String(finance.minimumDeposit || finance.targetAmount)} className="mt-2 w-full rounded-lg border border-[#D9E2EC] px-3 py-2.5 text-sm outline-none focus:border-[#2EC4B6]"/></label>
          <button onClick={() => void pay()} disabled={busy || !pass || !phone.trim() || !amount} className="mt-4 w-full rounded-xl bg-[#2EC4B6] px-4 py-3 text-sm font-bold text-[#102A43] disabled:opacity-50">Pay with M-Pesa</button>
          <p className="mt-3 text-xs leading-5 text-slate-500">You must be registered before making a payment. Confirmation is recorded after the payment provider confirms the transaction.</p>
          <div className="mt-5 border-t border-[#D9E2EC] pt-5">
            <p className="text-sm font-semibold">Or submit an offline payment</p>
            <select value={manualMethod} onChange={(e) => setManualMethod(e.target.value)} className="mt-3 w-full rounded-lg border border-[#D9E2EC] px-3 py-2.5 text-sm"><option value="MPESA_MANUAL">M-Pesa (manual receipt)</option><option value="BANK_TRANSFER">Bank transfer</option><option value="CASH">Cash</option><option value="OTHER">Other</option></select>
            <input value={reference} onChange={(e) => setReference(e.target.value)} placeholder="Transaction reference / receipt number" className="mt-3 w-full rounded-lg border border-[#D9E2EC] px-3 py-2.5 text-sm"/>
            <button onClick={() => void submitManualPayment()} disabled={busy || !pass || !amount} className="mt-3 w-full rounded-xl border border-[#D9E2EC] px-4 py-3 text-sm font-bold">Submit payment for review</button>
          </div>
        </section>}
        {event.lifecycle !== "COMPLETED" && <section className="rounded-2xl border border-[#D9E2EC] bg-white p-5"><h2 className="text-sm font-semibold">Set an event reminder</h2><input type="datetime-local" value={reminderAt} onChange={(e) => setReminderAt(e.target.value)} className="mt-3 w-full rounded-lg border border-[#D9E2EC] px-3 py-2.5 text-sm"/><button onClick={() => void scheduleReminder()} disabled={busy || !pass || !reminderAt} className="mt-3 w-full rounded-xl bg-[#102A43] px-4 py-3 text-sm font-bold text-white">Schedule reminder</button><p className="mt-2 text-xs leading-5 text-slate-500">This saves a reminder request. Delivery notifications will be enabled when the platform notification worker is connected.</p></section>}
        {event.lifecycle !== "COMPLETED" && <div className="rounded-2xl bg-[#CBF3EF] p-5"><div className="flex items-center gap-2 text-sm font-bold text-[#0F766E]"><Users size={17}/> Stay connected</div><p className="mt-2 text-sm leading-6 text-[#243B53]">Keep your registration details and event updates accessible through Engineering Hub.</p></div>}
      </aside>
    </div>
  </main>;
}
