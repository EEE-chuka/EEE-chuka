"use client";

import Link from "next/link";
import { EventArchiveWorkspace } from "./event-archive-workspace";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { ArrowLeft, BadgeCheck, Camera, RefreshCw, Users, FileText, Images, CalendarDays, ArrowUpRight, CheckCircle2, Clock3, CloudUpload } from "lucide-react";

type UserSummary = { name?: string | null; email?: string | null };
type AttendanceRow = { id: string; userId?: string; user?: UserSummary | null; checkedInAt: string; method: string };
type RegistrationRow = { id: string; userId?: string; user?: UserSummary | null; status: string; attendance?: AttendanceRow | null };
type EventResource = { id: string; title: string; type: string; isPublished: boolean; url?: string | null };
type EventAlbum = { id: string; title: string };
type ManagedEvent = { id: string; title: string; startsAt?: string; endsAt: string; archiveSummary?: string | null; outcomes?: string | null; reportSummary?: string | null; archiveContributors?: Array<{ name: string; role?: string; organization?: string }> | null; archivePublished?: boolean };
const inputClass = "mt-1 w-full rounded-xl border border-[#D9E2EC] bg-white px-3.5 py-3 text-sm text-[#102A43] outline-none transition placeholder:text-[#9FB3C8] focus:border-[#2EC4B6] focus:ring-4 focus:ring-[#2EC4B6]/10";
const panelClass = "rounded-2xl border border-[#D9E2EC] bg-white shadow-[0_8px_30px_rgba(16,42,67,0.04)]";
async function api<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const response = await fetch(path, { method, headers: body ? { "Content-Type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined, cache: "no-store" });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || "Request failed.");
  return data.data as T;
}
function formatDate(value?: string) {
  if (!value) return "Date not available";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Date not available" : new Intl.DateTimeFormat(undefined, { day: "numeric", month: "long", year: "numeric" }).format(date);
}
function SectionHeading({ eyebrow, title, description, icon: Icon }: { eyebrow: string; title: string; description: string; icon: typeof FileText }) {
  return <div className="mb-5 flex items-start gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#E6F7F5] text-[#0F766E]"><Icon size={19}/></span><div><p className="text-[10px] font-bold uppercase tracking-[.18em] text-[#0F766E]">{eyebrow}</p><h2 className="mt-1 text-lg font-semibold tracking-tight text-[#102A43]">{title}</h2><p className="mt-1 text-sm leading-5 text-[#627D98]">{description}</p></div></div>;
}
export function EventOperationsClient({ eventId }: { eventId: string }) {
  const [registrations, setRegistrations] = useState<RegistrationRow[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRow[]>([]);
  const [resources, setResources] = useState<EventResource[]>([]);
  const [albums, setAlbums] = useState<EventAlbum[]>([]);
  const [managedEvent, setManagedEvent] = useState<ManagedEvent | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const load = useCallback(async () => {
    const results = await Promise.allSettled([
      api<RegistrationRow[]>(`/api/content/events/${eventId}/registrations`),
      api<AttendanceRow[]>(`/api/content/events/${eventId}/attendance`),
      api<EventResource[]>(`/api/content/events/${eventId}/resources`),
      api<EventAlbum[]>(`/api/content/events/${eventId}/albums/manage`),
      api<ManagedEvent[]>( "/api/content/events/manage"),
    ] as const);
    const [r, a, media, albumRows, managed] = results;
    const failures: string[] = [];
    if (managed.status === "fulfilled") setManagedEvent(managed.value.find((row) => row.id === eventId) || null); else failures.push("event archive details");
    if (r.status === "fulfilled") setRegistrations(r.value); else failures.push("registrations");
    if (a.status === "fulfilled") setAttendance(a.value); else failures.push("attendance");
    if (media.status === "fulfilled") setResources(media.value); else failures.push("event resources");
    if (albumRows.status === "fulfilled") setAlbums(albumRows.value); else failures.push("event albums");
    setError(failures.length ? `Some operations data could not be loaded: ${failures.join(", ")}. The archive can still be managed if its event details loaded.` : "");
    setLoading(false);
  }, [eventId]);
  useEffect(() => { void Promise.resolve().then(load); }, [load]);
  async function submit(e: FormEvent<HTMLFormElement>, path: string, method: string, success: string) {
    e.preventDefault(); const form = e.currentTarget; const values: Record<string, FormDataEntryValue | boolean> = Object.fromEntries(new FormData(form).entries());
    for (const key of ["enabled", "requireAttendance", "isPublished"]) {
      const checkbox = form.elements.namedItem(key);
      if (checkbox instanceof HTMLInputElement && checkbox.type === "checkbox") values[key] = checkbox.checked;
    }
    setBusy(true); setError(""); setNotice("");
    try { await api(path, method, values); setNotice(success); form.reset(); await load(); }
    catch (err) { setError(err instanceof Error ? err.message : "Action failed."); }
    finally { setBusy(false); }
  }
  async function uploadResource(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); const form = e.currentTarget; const data = new FormData(form);
    if (data.get("isPublished") === "on") data.set("isPublished", "true");
    setBusy(true); setError(""); setNotice("");
    try {
      const response = await fetch(`/api/content/events/${eventId}/resources`, { method: "POST", body: data });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Media upload failed.");
      setNotice("Event resource uploaded."); form.reset(); await load();
    } catch (err) { setError(err instanceof Error ? err.message : "Media upload failed."); }
    finally { setBusy(false); }
  }
  async function issueCertificates() {
    setBusy(true); setError(""); setNotice("");
    try { const result = await api<{ issued: unknown[]; skipped: number }>(`/api/content/events/${eventId}/certificates/issue`, "POST", {}); setNotice(`Issued ${result.issued.length} certificates. Skipped ${result.skipped} registrations.`); }
    catch (e) { setError(e instanceof Error ? e.message : "Certificate issuance failed."); }
    finally { setBusy(false); }
  }
  if (loading) return <main className="min-h-[60vh] bg-[#F0F4F8] p-10 text-[#102A43]"><div className="mx-auto max-w-7xl animate-pulse space-y-5"><div className="h-5 w-40 rounded bg-[#D9E2EC]"/><div className="h-48 rounded-3xl bg-[#D9E2EC]"/><div className="grid gap-5 md:grid-cols-2"><div className="h-72 rounded-2xl bg-white"/><div className="h-72 rounded-2xl bg-white"/></div></div></main>;
  const attendedCount = attendance.length;
  const attendanceRate = registrations.length ? Math.round((attendedCount / registrations.length) * 100) : 0;
  return <main className="min-h-screen bg-[#F0F4F8] px-4 pb-16 pt-7 text-[#102A43] sm:px-7 lg:px-10"><div className="mx-auto max-w-7xl">
    <Link href="/events/manage" className="inline-flex items-center gap-2 text-sm font-semibold text-[#486581] transition hover:text-[#0F766E]"><ArrowLeft size={16}/> Back to event management</Link>
    <header className="relative mt-6 overflow-hidden rounded-[28px] bg-[#102A43] px-6 py-8 text-white shadow-[0_20px_60px_rgba(16,42,67,0.16)] sm:px-9 sm:py-10">
      <div className="pointer-events-none absolute -right-20 -top-32 h-80 w-80 rounded-full border-[1px] border-white/10"/><div className="pointer-events-none absolute -right-5 -top-20 h-64 w-64 rounded-full border border-[#2EC4B6]/25"/><div className="pointer-events-none absolute bottom-0 right-0 h-48 w-48 translate-x-1/3 translate-y-1/3 rounded-full bg-[#2EC4B6]/10 blur-3xl"/>
      <div className="relative flex flex-wrap items-start justify-between gap-6"><div className="max-w-3xl"><div className="flex flex-wrap items-center gap-2"><span className="rounded-full border border-[#2EC4B6]/30 bg-[#2EC4B6]/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[.18em] text-[#8DE3DA]">Organizer workspace</span><span className="rounded-full bg-white/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-[.14em] text-white/70">Post-event closeout</span></div><h1 className="mt-5 text-3xl font-semibold tracking-tight sm:text-4xl">{managedEvent?.title || "Event operations"}</h1><p className="mt-3 max-w-2xl text-sm leading-6 text-[#D9E2EC]">Bring the event to a proper close. Document its impact, recognise contributors, review participation and preserve the media that tells its story.</p><div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#BCCCDC]"><span className="inline-flex items-center gap-2"><CalendarDays size={14} className="text-[#6ED6CC]"/> {managedEvent?.startsAt ? formatDate(managedEvent.startsAt) : "Event date"}{managedEvent?.endsAt ? ` – ${formatDate(managedEvent.endsAt)}` : ""}</span><span className="inline-flex items-center gap-2"><Clock3 size={14} className="text-[#6ED6CC]"/> Closeout workspace</span></div></div><button onClick={() => { setLoading(true); void load(); }} className="relative inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/15"><RefreshCw size={15}/> Refresh data</button></div>
      <nav className="relative mt-8 flex flex-wrap gap-2 border-t border-white/10 pt-5 text-xs font-semibold"><a href="#archive" className="rounded-lg bg-white/10 px-3 py-2 text-white hover:bg-white/15">01&nbsp; Archive</a><a href="#recognition" className="rounded-lg px-3 py-2 text-[#D9E2EC] hover:bg-white/10">02&nbsp; Recognition</a><a href="#participation" className="rounded-lg px-3 py-2 text-[#D9E2EC] hover:bg-white/10">03&nbsp; Participation</a><a href="#media" className="rounded-lg px-3 py-2 text-[#D9E2EC] hover:bg-white/10">04&nbsp; Media library</a></nav>
    </header>
    {notice && <p role="status" className="mt-5 flex items-center gap-2 rounded-xl border border-[#B8E9E3] bg-[#E6F7F5] p-4 text-sm text-[#0F766E]"><CheckCircle2 size={17}/>{notice}</p>}
    {error && <p role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</p>}
    <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4"><div className={panelClass+" p-4 sm:p-5"}><p className="text-xs font-medium text-[#627D98]">Registrations</p><p className="mt-2 text-3xl font-semibold tracking-tight">{registrations.length}</p><p className="mt-1 text-[11px] text-[#829AB1]">Total participant records</p></div><div className={panelClass+" p-4 sm:p-5"}><p className="text-xs font-medium text-[#627D98]">Attendance</p><p className="mt-2 text-3xl font-semibold tracking-tight">{attendedCount}</p><p className="mt-1 text-[11px] text-[#829AB1]">Recorded attendees</p></div><div className={panelClass+" p-4 sm:p-5"}><p className="text-xs font-medium text-[#627D98]">Attendance rate</p><p className="mt-2 text-3xl font-semibold tracking-tight">{attendanceRate}%</p><p className="mt-1 text-[11px] text-[#829AB1]">Of registered participants</p></div><div className={panelClass+" p-4 sm:p-5"}><p className="text-xs font-medium text-[#627D98]">Archive resources</p><p className="mt-2 text-3xl font-semibold tracking-tight">{resources.length}</p><p className="mt-1 text-[11px] text-[#829AB1]">{albums.length} media {albums.length === 1 ? "album" : "albums"} created</p></div></div>
    <section id="archive" className="mt-8 scroll-mt-6">{managedEvent ? <EventArchiveWorkspace event={managedEvent}/> : <div className={panelClass+" p-6"}><p className="font-semibold">Event archive details unavailable</p><p className="mt-1 text-sm text-[#627D98]">The event could not be matched to the organiser event list. Refresh the page or check your access.</p></div>}</section>
    <div className="mt-8 grid items-start gap-6 lg:grid-cols-[.92fr_1.08fr]">
      <section id="recognition" className={panelClass+" scroll-mt-6 p-5 sm:p-7"}><SectionHeading eyebrow="02 · Recognition" title="Certificates and recognition" description="Configure participation certificates and issue them to eligible attendees." icon={BadgeCheck}/>
        <form className="space-y-4" onSubmit={(e) => void submit(e, `/api/content/events/${eventId}/certificates/config`, "PUT", "Certificate settings saved.")}>
          <label className="block text-xs font-semibold text-[#486581]">Certificate title<input name="certificateTitle" defaultValue="Certificate of Participation" className={inputClass}/></label>
          <label className="block text-xs font-semibold text-[#486581]">Issuing organisation / department<input name="issuerName" placeholder="e.g. Chuka University · EEE Department" className={inputClass}/></label>
          <label className="block text-xs font-semibold text-[#486581]">Authorised signatory<input name="signerName" placeholder="Full name of signatory" className={inputClass}/></label>
          <div className="space-y-3 rounded-xl bg-[#F5F9FC] p-4"><label className="flex items-center gap-3 text-sm text-[#243B53]"><input type="checkbox" name="enabled" defaultChecked className="h-4 w-4 accent-[#0F766E]"/> Enable certificates for this event</label><label className="flex items-center gap-3 text-sm text-[#243B53]"><input type="checkbox" name="requireAttendance" defaultChecked className="h-4 w-4 accent-[#0F766E]"/> Require verified attendance</label></div>
          <button disabled={busy} className="w-full rounded-xl border border-[#D9E2EC] bg-white px-5 py-3 text-sm font-semibold text-[#243B53] transition hover:border-[#2EC4B6] disabled:opacity-50">Save certificate settings</button>
        </form>
        <div className="mt-5 rounded-xl bg-[#102A43] p-4 text-white"><div className="flex items-center gap-2"><BadgeCheck size={17} className="text-[#6ED6CC]"/><p className="text-sm font-semibold">Ready to recognise participants?</p></div><p className="mt-2 text-xs leading-5 text-[#BCCCDC]">Issuance uses the saved certificate configuration and the attendance eligibility rule.</p><button disabled={busy} onClick={() => void issueCertificates()} className="mt-4 w-full rounded-xl bg-[#2EC4B6] px-5 py-3 text-sm font-bold text-[#102A43] transition hover:bg-[#6ED6CC] disabled:opacity-50">Issue eligible certificates <ArrowUpRight size={15} className="ml-1 inline"/></button></div>
      </section>
      <section id="participation" className={panelClass+" scroll-mt-6 p-5 sm:p-7"}><SectionHeading eyebrow="03 · Participant records" title="Participation overview" description="Review the registration list alongside recorded attendance. This is a read-only closeout view." icon={Users}/>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#F5F9FC] p-4"><div><p className="text-xs text-[#627D98]">Attendance recorded</p><p className="mt-1 text-2xl font-semibold text-[#102A43]">{attendedCount}<span className="ml-1 text-sm font-medium text-[#829AB1]">/ {registrations.length}</span></p></div><div className="h-2 w-28 overflow-hidden rounded-full bg-[#D9E2EC]"><div className="h-full rounded-full bg-[#2EC4B6]" style={{width:`${attendanceRate}%`}}/></div></div>
        <div className="max-h-[440px] space-y-2 overflow-y-auto pr-1">{registrations.length === 0 ? <div className="rounded-xl border border-dashed border-[#D9E2EC] p-8 text-center text-sm text-[#829AB1]">No registration records found.</div> : registrations.map((row) => <div key={row.id} className="flex items-center justify-between gap-3 rounded-xl border border-[#E7EEF4] p-3 transition hover:border-[#B8DAD6]"><div className="min-w-0"><p className="truncate text-sm font-semibold text-[#243B53]">{row.user?.name || "Participant"}</p><p className="mt-1 truncate text-xs text-[#829AB1]">{row.user?.email || row.userId || "No contact details"} · {row.status}</p></div><span className={`shrink-0 rounded-full px-2.5 py-1 text-[9px] font-bold tracking-wide ${row.attendance ? "bg-[#E6F7F5] text-[#0F766E]" : "bg-[#F0F4F8] text-[#627D98]"}`}>{row.attendance ? "ATTENDED" : "NOT RECORDED"}</span></div>)}</div>
      </section>
    </div>
    <section className={panelClass+" mt-6 p-5 sm:p-7"}><SectionHeading eyebrow="04 · Event media" title="Albums and supporting material" description="Organise the photographs, recordings, reports and other evidence that complete the event archive." icon={Images}/>
      <div className="grid gap-6 lg:grid-cols-[.8fr_1.2fr]">
        <div className="rounded-xl border border-[#E7EEF4] p-4 sm:p-5"><div className="mb-4 flex items-center gap-2"><Camera size={17} className="text-[#0F766E]"/><h3 className="text-sm font-semibold text-[#243B53]">Create a new album</h3></div><form className="space-y-3" onSubmit={(e) => void submit(e, `/api/content/events/${eventId}/albums`, "POST", "Album created.")}><input name="title" required placeholder="Album title" className={inputClass}/><input name="description" placeholder="What does this album contain?" className={inputClass}/><button disabled={busy} className="w-full rounded-xl bg-[#102A43] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#243B53]">Create album</button></form><div className="mt-5 border-t border-[#E7EEF4] pt-4"><p className="text-xs font-semibold text-[#486581]">Existing albums <span className="ml-1 text-[#829AB1]">({albums.length})</span></p>{albums.length ? <div className="mt-2 flex flex-wrap gap-2">{albums.map((album) => <span key={album.id} className="rounded-lg bg-[#F0F4F8] px-3 py-2 text-xs font-medium text-[#486581]">{album.title}</span>)}</div> : <p className="mt-2 text-xs text-[#829AB1]">No albums created yet.</p>}</div></div>
        <div className="rounded-xl border border-[#E7EEF4] p-4 sm:p-5"><div className="mb-4 flex items-center gap-2"><CloudUpload size={17} className="text-[#0F766E]"/><h3 className="text-sm font-semibold text-[#243B53]">Add event resources</h3></div><form className="grid gap-3 sm:grid-cols-2" onSubmit={(e) => void uploadResource(e)}>
          <label className="block text-xs font-semibold text-[#486581] sm:col-span-2">Resource type<select name="type" className={inputClass}><option value="IMAGE">Image</option><option value="VIDEO">Video</option><option value="DOCUMENT">Document / report</option><option value="CERTIFICATE">Certificate file</option><option value="OTHER">Other file</option><option value="LINK">External link</option><option value="CONTACT">Contact information</option></select></label>
          <label className="block text-xs font-semibold text-[#486581] sm:col-span-2">Resource title<input name="title" required placeholder="Give this resource a clear title" className={inputClass}/></label>
          <label className="block text-xs font-semibold text-[#486581]">Add to album<select name="albumId" className={inputClass}><option value="">No album</option>{albums.map((album) => <option key={album.id} value={album.id}>{album.title}</option>)}</select></label>
          <label className="block text-xs font-semibold text-[#486581]">Select file<input name="file" type="file" className={inputClass}/></label>
          <label className="block text-xs font-semibold text-[#486581] sm:col-span-2">Or provide a URL<input name="url" type="url" placeholder="https://" className={inputClass}/></label>
          <label className="flex items-center gap-2 text-xs text-[#486581] sm:col-span-2"><input type="checkbox" name="isPublished" className="h-4 w-4 accent-[#0F766E]"/> Publish resource immediately</label>
          <button disabled={busy} className="rounded-xl bg-[#2EC4B6] px-5 py-3 text-sm font-bold text-[#102A43] transition hover:bg-[#6ED6CC] disabled:opacity-50 sm:col-span-2">Upload / add resource</button>
        </form></div>
      </div>
      <div className="mt-6"><div className="mb-3 flex items-center justify-between"><h3 className="text-sm font-semibold text-[#243B53]">Resource library</h3><span className="text-xs text-[#829AB1]">{resources.length} {resources.length === 1 ? "item" : "items"}</span></div>{resources.length ? <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{resources.map((resource) => <div key={resource.id} className="rounded-xl border border-[#E7EEF4] bg-[#FBFDFF] p-4"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="truncate text-sm font-semibold text-[#243B53]">{resource.title}</p><p className="mt-1 text-[10px] font-bold uppercase tracking-wider text-[#829AB1]">{resource.type}</p></div><span className={`shrink-0 rounded-full px-2 py-1 text-[9px] font-bold ${resource.isPublished ? "bg-[#E6F7F5] text-[#0F766E]" : "bg-[#F0F4F8] text-[#627D98]"}`}>{resource.isPublished ? "PUBLIC" : "DRAFT"}</span></div>{resource.url && <a href={resource.url} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#0F766E] hover:underline">Open resource <ArrowUpRight size={13}/></a>}</div>)}</div> : <div className="rounded-xl border border-dashed border-[#D9E2EC] p-7 text-center"><FileText size={22} className="mx-auto text-[#9FB3C8]"/><p className="mt-2 text-sm font-medium text-[#486581]">Your event library is empty</p><p className="mt-1 text-xs text-[#829AB1]">Uploaded reports, photos and recordings will appear here.</p></div>}</div>
    </section>
  </div></main>;
}
