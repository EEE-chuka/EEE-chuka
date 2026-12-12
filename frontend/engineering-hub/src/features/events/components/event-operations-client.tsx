"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, BadgeCheck, Banknote, Camera, ClipboardCheck, RefreshCw, Users } from "lucide-react";

type UserSummary = { name?: string | null; email?: string | null };
type AttendanceRow = { id: string; userId?: string; user?: UserSummary | null; checkedInAt: string; method: string };
type RegistrationRow = { id: string; userId?: string; user?: UserSummary | null; status: string; attendance?: AttendanceRow | null };
type PaymentRow = { id: string; amount: number | string; method: string; status: string; transactionCode?: string | null; account?: { user?: UserSummary | null } | null };
type FinanceReport = { totals?: { confirmed?: number | string | null }; payments?: PaymentRow[] };
type EventResource = { id: string; title: string; type: string; isPublished: boolean; url?: string | null };
type EventAlbum = { id: string; title: string };
type ManagedEvent = { id: string; title: string; endsAt: string; archiveSummary?: string | null; outcomes?: string | null; reportSummary?: string | null; archiveContributors?: Array<{ name: string; role?: string; organization?: string }> | null; archivePublished?: boolean };
type CheckInResult = { alreadyCheckedIn?: boolean };
const inputClass = "mt-1 w-full rounded-lg border border-[#D9E2EC] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#2EC4B6]";
async function api<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const response = await fetch(path, { method, headers: body ? { "Content-Type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined, cache: "no-store" });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || "Request failed.");
  return data.data as T;
}
export function EventOperationsClient({ eventId }: { eventId: string }) {
  const [finance, setFinance] = useState<FinanceReport | null>(null);
  const [registrations, setRegistrations] = useState<RegistrationRow[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRow[]>([]);
  const [resources, setResources] = useState<EventResource[]>([]);
  const [albums, setAlbums] = useState<EventAlbum[]>([]);
  const [managedEvent, setManagedEvent] = useState<ManagedEvent | null>(null);
  const [archiveSummary, setArchiveSummary] = useState("");
  const [outcomes, setOutcomes] = useState("");
  const [reportSummary, setReportSummary] = useState("");
  const [contributorsText, setContributorsText] = useState("");
  const [archivePublished, setArchivePublished] = useState(false);
  const [scannerActive, setScannerActive] = useState(false);
  const [scannerStatus, setScannerStatus] = useState("Camera scanner is off.");
  const [scanBusy, setScanBusy] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const load = useCallback(async () => {
    try {
      const [f, r, a, media, albumRows, managed] = await Promise.all([
        api<FinanceReport>(`/api/content/events/${eventId}/finance/report`),
        api<RegistrationRow[]>(`/api/content/events/${eventId}/registrations`),
        api<AttendanceRow[]>(`/api/content/events/${eventId}/attendance`),
        api<EventResource[]>(`/api/content/events/${eventId}/resources`),
        api<EventAlbum[]>(`/api/content/events/${eventId}/albums/manage`),
        api<ManagedEvent[]>("/api/content/events/manage"),
      ]);
      const currentEvent = managed.find((row) => row.id === eventId) || null;
      setManagedEvent(currentEvent);
      setArchiveSummary(currentEvent?.archiveSummary || "");
      setOutcomes(currentEvent?.outcomes || "");
      setReportSummary(currentEvent?.reportSummary || "");
      setContributorsText((currentEvent?.archiveContributors || []).map((person) => [person.name, person.role || "", person.organization || ""].join(" | ")).join("\n"));
      setArchivePublished(currentEvent?.archivePublished === true);
      setError("");
      setFinance(f); setRegistrations(r); setAttendance(a); setResources(media); setAlbums(albumRows);
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause.message : "Unable to load event operations.");
    } finally {
      setLoading(false);
    }
  }, [eventId]);
  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);
  useEffect(() => {
    if (!scannerActive) return;
    let stopped = false;
    let stream: MediaStream | null = null;
    let frame = 0;
    let handling = false;
    let detector: { detect: (source: HTMLVideoElement) => Promise<Array<{ rawValue: string }>> } | null = null;
    const stop = () => {
      stopped = true;
      if (frame) cancelAnimationFrame(frame);
      stream?.getTracks().forEach((track) => track.stop());
    };
    async function start() {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error("Camera access requires HTTPS (or localhost) and a supported browser.");
        const BarcodeDetectorApi = (window as unknown as { BarcodeDetector?: new (options?: { formats: string[] }) => { detect: (source: HTMLVideoElement) => Promise<Array<{ rawValue: string }>> } }).BarcodeDetector;
        if (!BarcodeDetectorApi) throw new Error("This browser does not support native QR scanning. Use the manual check-in field below or open this page in a current Chrome browser.");
        detector = new BarcodeDetectorApi({ formats: ["qr_code"] });
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
        if (stopped) { stream.getTracks().forEach((track) => track.stop()); return; }
        if (!videoRef.current) return;
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        setScannerStatus("Camera ready. Point it at an attendee's event QR pass.");
        const scan = async () => {
          if (stopped || !videoRef.current || !detector) return;
          try {
            const codes = await detector.detect(videoRef.current);
            const raw = codes[0]?.rawValue;
            if (raw && !handling) {
              let payload: { registrationId: string; signature: string } | null = null;
              try {
                const parsed = JSON.parse(raw);
                if (parsed && typeof parsed.registrationId === "string" && typeof parsed.signature === "string") payload = parsed;
              } catch {
                const [registrationId, signature] = raw.split(":");
                if (registrationId && signature) payload = { registrationId, signature };
              }
              if (!payload) setScannerStatus("QR code detected, but it is not a valid Engineering Hub event pass.");
              else {
                handling = true;
                setScanBusy(true);
                try {
                  const result = await api<CheckInResult>(`/api/content/events/${eventId}/check-in/qr`, "POST", payload);
                  setScannerStatus(result.alreadyCheckedIn ? "This attendee was already checked in." : "Check-in successful. Attendee marked as present.");
                  setScannerActive(false);
                  await load();
                } catch (error) {
                  setScannerStatus(error instanceof Error ? error.message : "Unable to verify this QR pass.");
                } finally { handling = false; setScanBusy(false); }
              }
            }
          } catch { /* Ignore transient camera frames and continue scanning. */ }
          if (!stopped) frame = requestAnimationFrame(() => void scan());
        };
        frame = requestAnimationFrame(() => void scan());
      } catch (error) {
        setScannerStatus(error instanceof Error ? error.message : "Unable to start the camera.");
        setScannerActive(false);
      }
    }
    void start();
    return stop;
  }, [scannerActive, eventId, load]);

  async function submit(e: FormEvent<HTMLFormElement>, path: string, method: string, success: string) {
    e.preventDefault(); const form = e.currentTarget; const values: Record<string, FormDataEntryValue | boolean> = Object.fromEntries(new FormData(form).entries());
    for (const key of ["allowInstallments", "allowSavings", "enabled", "requireAttendance", "isPublished"]) {
      const checkbox = form.elements.namedItem(key);
      if (checkbox instanceof HTMLInputElement && checkbox.type === "checkbox") values[key] = checkbox.checked;
    }
    setBusy(true); setError(""); setNotice("");
    try { await api(path, method, values); setNotice(success); form.reset(); await load(); }
    catch (err) { setError(err instanceof Error ? err.message : "Action failed."); }
    finally { setBusy(false); }
  }
  async function saveArchive(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true); setError(""); setNotice("");
    const archiveContributors = contributorsText.split("\n").map((line) => line.split("|").map((part) => part.trim())).filter((parts) => parts[0]).map(([name, role, organization]) => ({ name, role, organization }));
    try {
      await api(`/api/content/events/${eventId}`, "PATCH", { archiveSummary, outcomes, reportSummary, archiveContributors, archivePublished });
      setNotice(archivePublished ? "Event archive saved and published." : "Event archive draft saved.");
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save the event archive.");
    } finally {
      setBusy(false);
    }
  }
  async function uploadResource(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    if (data.get("isPublished") === "on") data.set("isPublished", "true");
    setBusy(true); setError(""); setNotice("");
    try {
      const response = await fetch(`/api/content/events/${eventId}/resources`, { method: "POST", body: data });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Media upload failed.");
      setNotice("Event resource uploaded.");
      form.reset();
      await load();
    } catch (err) { setError(err instanceof Error ? err.message : "Media upload failed."); }
    finally { setBusy(false); }
  }
  async function issueCertificates() {
    setBusy(true); setError(""); setNotice("");
    try { const result = await api<{ issued: unknown[]; skipped: number }>(`/api/content/events/${eventId}/certificates/issue`, "POST", {}); setNotice(`Issued ${result.issued.length} certificates. Skipped ${result.skipped} registrations.`); }
    catch (e) { setError(e instanceof Error ? e.message : "Certificate issuance failed."); }
    finally { setBusy(false); }
  }
  async function reviewPayment(paymentId: string, status: "CONFIRMED" | "FAILED") {
    setBusy(true); setError(""); setNotice("");
    try { await api(`/api/content/events/payments/${paymentId}/review`, "PATCH", { status }); setNotice(`Payment marked ${status.toLowerCase()}.`); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : "Payment review failed."); }
    finally { setBusy(false); }
  }
  if (loading) return <main className="min-h-[60vh] bg-[#F0F4F8] p-10 text-[#102A43]">Loading event operations…</main>;
  return <main className="min-h-screen bg-[#F0F4F8] px-5 py-10 text-[#102A43] sm:px-8"><div className="mx-auto max-w-7xl">
    <Link href="/events/manage" className="inline-flex items-center gap-2 text-sm font-semibold text-[#0F766E]"><ArrowLeft size={16}/> Event management</Link>
    <div className="mt-7 flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[.16em] text-[#0F766E]">Organizer workspace</p><h1 className="mt-2 text-3xl font-semibold">Event operations</h1><p className="mt-2 text-sm text-[#627D98]">Registration, collections, attendance and certificates.</p></div><button onClick={() => { setLoading(true); void load(); }} className="inline-flex items-center gap-2 rounded-xl border border-[#D9E2EC] bg-white px-4 py-2.5 text-sm font-semibold"><RefreshCw size={15}/> Refresh</button></div>
    {notice && <p role="status" className="mt-5 rounded-xl bg-[#CBF3EF] p-4 text-sm text-[#0F766E]">{notice}</p>}
    {error && <p role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</p>}
    <section className="mt-8 rounded-2xl border border-[#D9E2EC] bg-white p-6 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><p className="text-xs font-bold uppercase tracking-[.16em] text-[#0F766E]">Post-event documentation</p><h2 className="mt-2 text-xl font-semibold">Past event archive</h2><p className="mt-2 max-w-2xl text-sm leading-6 text-[#627D98]">Record what happened, the outcomes achieved and the people who contributed. Published archive details appear on the public event page.</p></div>
        <span className="rounded-full bg-[#F0F4F8] px-3 py-1.5 text-xs font-semibold text-[#486581]">{managedEvent?.archivePublished ? "Archive published" : "Archive draft"}</span>
      </div>
      {!managedEvent ? <p className="mt-5 text-sm text-slate-500">Loading event record…</p> : new Date(managedEvent.endsAt) > new Date() ? <p className="mt-5 rounded-xl bg-amber-50 p-4 text-sm text-amber-800">Post-event documentation becomes available after the event has ended.</p> : (
        <form className="mt-6 space-y-4" onSubmit={(e) => void saveArchive(e)}>
          <label className="block text-xs font-semibold">Event highlights / archive summary<textarea value={archiveSummary} onChange={(e) => setArchiveSummary(e.target.value)} rows={3} maxLength={12000} className={inputClass} placeholder="Summarise what happened and the key moments."/></label>
          <label className="block text-xs font-semibold">Outcomes and impact<textarea value={outcomes} onChange={(e) => setOutcomes(e.target.value)} rows={4} maxLength={12000} className={inputClass} placeholder="What was achieved? What did participants learn? What recommendations or follow-up actions emerged?"/></label>
          <label className="block text-xs font-semibold">Event report summary<textarea value={reportSummary} onChange={(e) => setReportSummary(e.target.value)} rows={3} maxLength={12000} className={inputClass} placeholder="Provide a short summary of the official report or proceedings. Upload the full report under Event resources."/></label>
          <label className="block text-xs font-semibold">Speakers, facilitators and participating organisations<textarea value={contributorsText} onChange={(e) => setContributorsText(e.target.value)} rows={4} className={inputClass} placeholder={"One person or organisation per line: Name | Role | Organisation\nExample: Jane Doe | Keynote speaker | Engineering Society"}/></label>
          <label className="flex items-start gap-3 rounded-xl bg-[#F0F4F8] p-4 text-sm"><input type="checkbox" checked={archivePublished} onChange={(e) => setArchivePublished(e.target.checked)} className="mt-0.5"/><span><strong className="block">Publish archive details</strong><span className="mt-1 block text-xs leading-5 text-[#627D98]">When enabled, the overview, outcomes, report summary and contributor details become visible to visitors. You can unpublish them later without deleting the content.</span></span></label>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E8F0] pt-4"><p className="text-xs text-[#829AB1]">Programmes, presentations, reports, photos, videos and certificates are managed in Event resources below.</p><button disabled={busy} className="rounded-xl bg-[#102A43] px-5 py-3 text-sm font-bold text-white disabled:opacity-50">{busy ? "Saving…" : archivePublished ? "Save and publish archive" : "Save archive draft"}</button></div>
        </form>
      )}
    </section>
    <div className="mt-8 grid gap-6 lg:grid-cols-2">
      <section className="rounded-2xl border border-[#D9E2EC] bg-white p-6"><div className="flex items-center gap-2"><Banknote size={18} className="text-[#0F766E]"/><h2 className="text-lg font-semibold">Configure event finances</h2></div>
        <form className="mt-5 space-y-4" onSubmit={(e) => void submit(e, `/api/content/events/${eventId}/finance`, "PUT", "Financial settings saved.")}>
          <label className="block text-xs font-semibold">Collection type<select name="mode" className={inputClass}><option value="REGISTRATION_FEE">Registration fee</option><option value="SAVINGS_GOAL">Group savings goal</option></select></label>
          <label className="block text-xs font-semibold">Target amount (KES)<input name="targetAmount" type="number" min="1" step="0.01" required className={inputClass}/></label>
          <label className="block text-xs font-semibold">Minimum deposit (optional)<input name="minimumDeposit" type="number" min="0" step="0.01" className={inputClass}/></label>
          <label className="block text-xs font-semibold">Payment due date<input name="dueAt" type="datetime-local" className={inputClass}/></label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="allowInstallments" defaultChecked/> Allow instalments</label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="allowSavings"/> Allow additional savings</label>
          <label className="block text-xs font-semibold">Refund policy<textarea name="refundPolicy" rows={2} className={inputClass}/></label>
          <button disabled={busy} className="rounded-xl bg-[#102A43] px-5 py-3 text-sm font-bold text-white disabled:opacity-50">Save financial settings</button>
        </form>
      </section>
      <section className="rounded-2xl border border-[#D9E2EC] bg-white p-6"><div className="flex items-center gap-2"><BadgeCheck size={18} className="text-[#0F766E]"/><h2 className="text-lg font-semibold">Certificates</h2></div>
        <form className="mt-5 space-y-4" onSubmit={(e) => void submit(e, `/api/content/events/${eventId}/certificates/config`, "PUT", "Certificate settings saved.")}>
          <label className="block text-xs font-semibold">Certificate title<input name="certificateTitle" defaultValue="Certificate of Participation" className={inputClass}/></label>
          <label className="block text-xs font-semibold">Issuer name<input name="issuerName" className={inputClass}/></label>
          <label className="block text-xs font-semibold">Signatory name<input name="signerName" className={inputClass}/></label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="enabled" defaultChecked/> Enable certificates</label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="requireAttendance" defaultChecked/> Require attendance</label>
          <button disabled={busy} className="rounded-xl border border-[#D9E2EC] px-5 py-3 text-sm font-bold">Save certificate settings</button>
        </form>
        <div className="mt-5 border-t border-[#D9E2EC] pt-5"><button disabled={busy} onClick={() => void issueCertificates()} className="w-full rounded-xl bg-[#2EC4B6] px-5 py-3 text-sm font-bold text-[#102A43]">Issue certificates to eligible attendees</button><p className="mt-2 text-xs leading-5 text-slate-500">Certificates are issued to registered participants who satisfy the configured attendance requirement.</p></div>
      </section>
      <section className="rounded-2xl border border-[#D9E2EC] bg-white p-6"><div className="flex items-center gap-2"><ClipboardCheck size={18} className="text-[#0F766E]"/><h2 className="text-lg font-semibold">Attendance check-in</h2></div>
        <form className="mt-5 space-y-3" onSubmit={(e) => void submit(e, `/api/content/events/${eventId}/check-in/manual`, "POST", "Participant checked in.")}>
          <label className="block text-xs font-semibold">Registration ID<input name="registrationId" required className={inputClass} placeholder="Paste registration ID"/></label>
          <label className="block text-xs font-semibold">Check-in note (optional)<input name="notes" className={inputClass}/></label>
          <button disabled={busy} className="rounded-xl bg-[#102A43] px-5 py-3 text-sm font-bold text-white">Record manual check-in</button>
        </form>
        <div className="mt-5 rounded-xl border border-[#D9E2EC] bg-[#F0F4F8] p-4">
          <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-sm font-semibold">Camera QR scanner</p><p className="mt-1 text-xs text-slate-500">Use the rear camera on a phone or tablet. Camera access requires HTTPS.</p></div><button type="button" onClick={() => { setScannerStatus("Starting camera…"); setScannerActive((value) => !value); }} className="rounded-lg bg-[#102A43] px-4 py-2.5 text-xs font-bold text-white">{scannerActive ? "Stop camera" : "Start camera scanner"}</button></div>
          {scannerActive && <video ref={videoRef} muted playsInline className="mt-4 aspect-video w-full rounded-xl bg-slate-950 object-cover" />}
          <p role="status" className="mt-3 text-xs leading-5 text-[#486581]">{scanBusy ? "Verifying pass…" : scannerStatus}</p>
        </div>
        <h3 className="mt-6 font-semibold">Attendance ({attendance.length})</h3>
        <div className="mt-3 max-h-56 space-y-2 overflow-y-auto">{attendance.map((row) => <div key={row.id} className="rounded-lg bg-[#F0F4F8] p-3 text-sm"><p className="font-semibold">{row.user?.name || row.userId}</p><p className="mt-1 text-xs text-slate-500">{new Date(row.checkedInAt).toLocaleString("en-KE")} · {row.method}</p></div>)}</div>
      </section>
      <section className="rounded-2xl border border-[#D9E2EC] bg-white p-6"><div className="flex items-center gap-2"><Users size={18} className="text-[#0F766E]"/><h2 className="text-lg font-semibold">Registrations & collections</h2></div>
        <div className="mt-5 grid grid-cols-2 gap-3"><div className="rounded-xl bg-[#F0F4F8] p-4"><p className="text-xs text-slate-500">Registrations</p><p className="mt-1 text-2xl font-semibold">{registrations.length}</p></div><div className="rounded-xl bg-[#F0F4F8] p-4"><p className="text-xs text-slate-500">Confirmed payments</p><p className="mt-1 text-2xl font-semibold">KES {Number(finance?.totals?.confirmed || 0).toLocaleString("en-KE")}</p></div></div>
        <div className="mt-5 max-h-80 space-y-2 overflow-y-auto">{registrations.map((row) => <div key={row.id} className="rounded-xl border border-[#D9E2EC] p-3"><div className="flex justify-between gap-2"><div><p className="text-sm font-semibold">{row.user?.name || row.userId}</p><p className="mt-1 text-xs text-slate-500">{row.user?.email || "No email"} · {row.status}</p><p className="mt-1 break-all text-[10px] text-slate-400">Registration: {row.id}</p></div><span className="text-[10px] font-bold text-[#0F766E]">{row.attendance ? "ATTENDED" : "NOT CHECKED IN"}</span></div></div>)}</div>
        <h3 className="mt-6 font-semibold">Manual payments awaiting review</h3>
        <div className="mt-3 space-y-2">{(finance?.payments || []).filter((p) => p.status === "PENDING" && p.method !== "MPESA_STK").map((p) => <div key={p.id} className="rounded-xl bg-[#F0F4F8] p-3"><p className="text-sm font-semibold">KES {Number(p.amount).toLocaleString("en-KE")} · {p.method}</p><p className="mt-1 text-xs text-slate-500">{p.account?.user?.name || "Participant"} · {p.transactionCode || "No reference"}</p><div className="mt-3 flex gap-3"><button onClick={() => void reviewPayment(p.id, "CONFIRMED")} className="text-xs font-bold text-[#0F766E]">Confirm</button><button onClick={() => void reviewPayment(p.id, "FAILED")} className="text-xs font-bold text-red-600">Reject</button></div></div>)}</div>
      </section>
    </div>
    <section className="mt-6 rounded-2xl border border-[#D9E2EC] bg-white p-6"><div className="flex items-center gap-2"><Camera size={18} className="text-[#0F766E]"/><h2 className="text-lg font-semibold">Create an event album</h2></div>
      <form className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto]" onSubmit={(e) => void submit(e, `/api/content/events/${eventId}/albums`, "POST", "Album created.")}><input name="title" required placeholder="Album title" className={inputClass}/><input name="description" placeholder="Short description" className={inputClass}/><button disabled={busy} className="rounded-xl bg-[#102A43] px-5 py-3 text-sm font-bold text-white">Create album</button></form>
    </section>
    <section className="mt-6 grid gap-6 lg:grid-cols-2">
      <div className="rounded-2xl border border-[#D9E2EC] bg-white p-6">
        <h2 className="text-lg font-semibold">Upload event media</h2>
        <form className="mt-4 space-y-3" onSubmit={(e) => void uploadResource(e)}>
          <label className="block text-xs font-semibold">Resource type<select name="type" className={inputClass}><option value="IMAGE">Image</option><option value="VIDEO">Video</option><option value="DOCUMENT">Document</option><option value="CERTIFICATE">Certificate file</option><option value="OTHER">Other file</option><option value="LINK">External link</option><option value="CONTACT">Contact information</option></select></label>
          <label className="block text-xs font-semibold">Title<input name="title" required className={inputClass}/></label>
          <label className="block text-xs font-semibold">Description<input name="description" className={inputClass}/></label>
          <label className="block text-xs font-semibold">Album (optional)<select name="albumId" className={inputClass}><option value="">No album</option>{albums.map((album) => <option key={album.id} value={album.id}>{album.title}</option>)}</select></label>
          <label className="block text-xs font-semibold">File<input name="file" type="file" className={inputClass}/></label>
          <label className="block text-xs font-semibold">URL<input name="url" type="url" className={inputClass}/></label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="isPublished"/> Publish resource immediately</label>
          <button disabled={busy} className="rounded-xl bg-[#2EC4B6] px-5 py-3 text-sm font-bold text-[#102A43]">Upload / add resource</button>
        </form>
      </div>
      <div className="rounded-2xl border border-[#D9E2EC] bg-white p-6"><h2 className="text-lg font-semibold">Event resources ({resources.length})</h2><div className="mt-4 space-y-2">{resources.map((resource) => <div key={resource.id} className="rounded-xl bg-[#F0F4F8] p-3"><p className="text-sm font-semibold">{resource.title}</p><p className="mt-1 text-xs text-slate-500">{resource.type} · {resource.isPublished ? "Published" : "Hidden"}</p>{resource.url && <a href={resource.url} target="_blank" rel="noreferrer" className="mt-2 block break-all text-xs font-semibold text-[#0F766E]">Open resource</a>}</div>)}</div></div>
    </section>
  </div></main>;
}
