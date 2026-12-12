"use client";

import Image from "next/image";
import Link from "next/link";
import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft, ArrowRight, CalendarPlus, CalendarClock, Check, ExternalLink, FileImage,
  FileText, Film, ImagePlus, Loader2, MapPin, RefreshCw, Search, Sparkles,
  Users, X, PencilLine,
} from "lucide-react";
import type { EventItem } from "../types/event.types";
import { createEvent, getManagedEvents, publishEvent, updateEvent } from "../services/events-api";

const field = "mt-1 w-full rounded-xl border border-[#D9E2EC] bg-white px-3 py-2.5 text-sm text-[#102A43] outline-none transition focus:border-[#2EC4B6] focus:ring-4 focus:ring-[#2EC4B6]/10";
const steps = ["Event details", "Media & poster", "Review & publish"];
const eventFilters = ["All", "Drafts", "Published", "Upcoming", "Completed", "Cancelled"] as const;
type EventFilter = (typeof eventFilters)[number];

function formatEventDate(start: string, end: string) {
  const date = new Intl.DateTimeFormat("en-KE", {
    weekday: "short", day: "numeric", month: "short", year: "numeric",
    timeZone: "Africa/Nairobi",
  }).format(new Date(start));
  const time = (value: string) => new Intl.DateTimeFormat("en-KE", {
    hour: "numeric", minute: "2-digit", timeZone: "Africa/Nairobi",
  }).format(new Date(value));
  return { date, time: `${time(start)} – ${time(end)}` };
}

function eventStatus(event: EventItem) {
  if (event.lifecycle === "CANCELLED" || event.cancelledAt) return "Cancelled";
  if (event.lifecycle === "COMPLETED") return "Completed";
  if (event.publicationStatus === "DRAFT") return "Draft";
  if (event.publicationStatus === "PUBLISHED" && event.lifecycle === "ONGOING") return "Ongoing";
  if (event.publicationStatus === "PUBLISHED") return "Published";
  return event.publicationStatus.toLowerCase().replaceAll("_", " ");
}

function statusStyle(status: string) {
  if (status === "Published" || status === "Ongoing") return "bg-[#CBF3EF] text-[#0F766E]";
  if (status === "Cancelled") return "bg-red-50 text-red-700";
  if (status === "Completed") return "bg-slate-100 text-slate-600";
  return "bg-[#FFF4E5] text-[#9A5B12]";
}

type MediaKind = "VIDEO" | "DOCUMENT";
type UploadItem = { file: File; kind: MediaKind; title: string };

function StepIndicator({ current }: { current: number }) {
  return (
    <ol className="grid grid-cols-3 gap-2" aria-label="Event setup progress">
      {steps.map((step, index) => (
        <li key={step} className="min-w-0">
          <div className={`mb-2 h-1.5 rounded-full transition-colors duration-300 ${index <= current ? "bg-[#0F766E]" : "bg-[#E2E8F0]"}`} />
          <span className={`text-[11px] font-semibold sm:text-xs ${index === current ? "text-[#0F766E]" : "text-[#829AB1]"}`}>
            <span className="mr-1">{index + 1}.</span>{step}
          </span>
        </li>
      ))}
    </ol>
  );
}

export function EventManagementClient() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [eventSearch, setEventSearch] = useState("");
  const [eventFilter, setEventFilter] = useState<EventFilter>("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const [step, setStep] = useState(0);
  const [activeEvent, setActiveEvent] = useState<EventItem | null>(null);
  const [poster, setPoster] = useState<File | null>(null);
  const [posterPreview, setPosterPreview] = useState("");
  const posterPreviewUrl = useRef("");
  const [uploads, setUploads] = useState<UploadItem[]>([]);
  const [uploadStatus, setUploadStatus] = useState("");
  const [uploadProgress, setUploadProgress] = useState(0);
  const [savedMedia, setSavedMedia] = useState<string[]>([]);
  const [draftFormKey, setDraftFormKey] = useState(0);

  const filteredEvents = useMemo(() => events.filter((event) => {
    const status = eventStatus(event);
    const matchesSearch = `${event.title} ${event.summary} ${event.category} ${event.venue || ""}`.toLowerCase().includes(eventSearch.trim().toLowerCase());
    const matchesFilter = eventFilter === "All"
      || (eventFilter === "Drafts" && status === "Draft")
      || (eventFilter === "Published" && ["Published", "Ongoing"].includes(status))
      || (eventFilter === "Upcoming" && status === "Published")
      || (eventFilter === "Completed" && status === "Completed")
      || (eventFilter === "Cancelled" && status === "Cancelled");
    return matchesSearch && matchesFilter;
  }), [events, eventSearch, eventFilter]);

  const eventPreviewDate = useMemo(() => activeEvent ? new Intl.DateTimeFormat("en-KE", {
    weekday: "short", day: "numeric", month: "short", year: "numeric",
    hour: "numeric", minute: "2-digit", timeZone: "Africa/Nairobi",
  }).format(new Date(activeEvent.startsAt)) : "", [activeEvent]);

  useEffect(() => {
    let active = true;

    getManagedEvents()
      .then((items) => {
        if (!active) return;
        setEvents(items);
        setError("");
      })
      .catch((cause: unknown) => {
        if (!active) return;
        setError(cause instanceof Error ? cause.message : "Unable to load events.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  function setSelectedPoster(file: File | null) {
    if (posterPreviewUrl.current) URL.revokeObjectURL(posterPreviewUrl.current);
    const nextUrl = file ? URL.createObjectURL(file) : "";
    posterPreviewUrl.current = nextUrl;
    setPoster(file);
    setPosterPreview(nextUrl);
  }

  useEffect(() => () => {
    if (posterPreviewUrl.current) URL.revokeObjectURL(posterPreviewUrl.current);
  }, []);

  async function load() {
    setLoading(true);
    setError("");
    try { setEvents(await getManagedEvents()); }
    catch (e) { setError(e instanceof Error ? e.message : "Unable to load events."); }
    finally { setLoading(false); }
  }

  function clearMessages() {
    setError("");
    setNotice("");
  }

  async function submitDetails(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    clearMessages();
    const form = new FormData(e.currentTarget);
    const startsAt = new Date(String(form.get("startsAt")));
    const endsAt = new Date(String(form.get("endsAt")));
    if (endsAt <= startsAt) {
      setError("The event end time must be after its start time.");
      setSaving(false);
      return;
    }
    try {
      const created = await createEvent({
        title: String(form.get("title")).trim(),
        summary: String(form.get("summary")).trim(),
        description: String(form.get("description")).trim(),
        category: String(form.get("category")),
        venue: String(form.get("venue") || "").trim(),
        onlineUrl: String(form.get("onlineUrl") || "").trim(),
        startsAt: startsAt.toISOString(),
        endsAt: endsAt.toISOString(),
        registrationMode: String(form.get("registrationMode")) as EventItem["registrationMode"],
        registrationUrl: String(form.get("registrationUrl") || "").trim(),
        capacity: form.get("capacity") ? Number(form.get("capacity")) : null,
      });
      setActiveEvent(created);
      setStep(1);
      setNotice("Your event draft is saved. Add its poster and supporting media next.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the event draft.");
    } finally {
      setSaving(false);
    }
  }

  async function uploadFile(file: File, type: "IMAGE" | MediaKind, title: string, isCover = false) {
    if (!activeEvent) throw new Error("Save the event details before uploading media.");
    const data = new FormData();
    data.set("type", type);
    data.set("title", title);
    data.set("description", isCover ? "Primary event poster and cover image." : "");
    data.set("file", file);
    data.set("isPublished", "true");
    const response = await fetch(`/api/content/events/${encodeURIComponent(activeEvent.id)}/resources`, {
      method: "POST",
      body: data,
    });
    const payload = await response.json().catch(() => null);
    if (!response.ok || payload?.success === false) {
      throw new Error(payload?.message || `Could not upload ${file.name}.`);
    }
    const resource = payload.data;
    if (isCover && resource?.url) {
      await updateEvent(activeEvent.id, {
        coverImageUrl: resource.url,
        ...({ coverImagePublicId: resource.publicId } as Partial<EventItem>),
      });
      setActiveEvent((current) => current ? { ...current, coverImageUrl: resource.url } : current);
    }
    return resource;
  }

  async function uploadMedia() {
    if (!activeEvent) return;
    setSaving(true);
    clearMessages();
    const tasks: Array<{ file: File; type: "IMAGE" | MediaKind; title: string; cover: boolean }> = [];
    if (poster) tasks.push({ file: poster, type: "IMAGE", title: "Event poster", cover: true });
    for (const item of uploads) tasks.push({ file: item.file, type: item.kind, title: item.title, cover: false });
    const oversized = tasks.find((task) => task.file.size > 50 * 1024 * 1024);
    if (oversized) {
      setError(`${oversized.file.name} exceeds the 50 MB upload limit.`);
      setSaving(false);
      return;
    }
    if (tasks.length === 0) {
      setStep(2);
      setNotice("No media added. You can still review and publish this event.");
      setSaving(false);
      return;
    }
    setUploadProgress(0);
    setUploadStatus("Preparing uploads…");
    const completed: string[] = [];
    try {
      for (let index = 0; index < tasks.length; index += 1) {
        const task = tasks[index];
        setUploadStatus(`Uploading ${task.file.name} (${index + 1} of ${tasks.length})…`);
        await uploadFile(task.file, task.type, task.title, task.cover);
        completed.push(task.file.name);
        setUploadProgress(Math.round(((index + 1) / tasks.length) * 100));
      }
      setSavedMedia((current) => [...current, ...completed]);
      setSelectedPoster(null);
      setUploads([]);
      setStep(2);
      setNotice("Your media has been uploaded and attached to the event.");
      await load();
    } catch (err) {
      if (completed.includes(poster?.name || "")) setSelectedPoster(null);
      if (completed.length) {
        setSavedMedia((current) => [...current, ...completed]);
        setUploads((current) => current.filter((item) => !completed.includes(item.file.name)));
      }
      setError(err instanceof Error ? err.message : "One or more media uploads failed. You can retry.");
      setNotice(completed.length ? `Uploaded: ${completed.join(", ")}. Only the remaining files need to be retried.` : "");
    } finally {
      setUploadStatus("");
      setSaving(false);
    }
  }

  async function publish(id: string) {
    setSaving(true);
    clearMessages();
    try {
      await publishEvent(id);
      setNotice("Event published. It is now available on the public Events page.");
      setActiveEvent(null);
      setStep(0);
      setSelectedPoster(null);
      setUploads([]);
      setSavedMedia([]);
      setDraftFormKey((value) => value + 1);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to publish event.");
    } finally {
      setSaving(false);
    }
  }

  function startNewEvent() {
    setActiveEvent(null);
    setSelectedPoster(null);
    setUploads([]);
    setSavedMedia([]);
    setStep(0);
    setDraftFormKey((value) => value + 1);
    clearMessages();
  }

  function addSupportingFiles(kind: MediaKind, files: FileList | null) {
    if (!files) return;
    const selected = Array.from(files);
    const additions = selected.map((file) => ({
      file,
      kind,
      title: file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " "),
    }));
    setUploads((current) => [...current, ...additions]);
  }

  const posterTooLarge = poster && poster.size > 10 * 1024 * 1024;
  const invalidPoster = poster && !["image/jpeg", "image/png", "image/webp"].includes(poster.type);

  return (
    <main className="min-h-screen bg-[#F0F4F8] px-5 py-10 text-[#102A43] sm:px-8">
      <div className="mx-auto max-w-6xl">
        <Link href="/events" className="inline-flex items-center gap-2 text-sm font-semibold text-[#0F766E] transition hover:gap-3">
          <ArrowLeft size={16}/> Public events
        </Link>
        <div className="mt-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.18em] text-[#0F766E]">Organizer workspace</p>
            <h1 className="mt-2 text-3xl font-semibold">Event management</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-[#627D98]">Create an event, give it a visual identity, preview the result and publish when it is ready.</p>
          </div>
          <button type="button" onClick={() => void load()} className="inline-flex items-center gap-2 self-start rounded-xl border border-[#D9E2EC] bg-white px-4 py-2.5 text-sm font-semibold transition hover:-translate-y-0.5 hover:shadow-md motion-reduce:transform-none motion-reduce:transition-none">
            <RefreshCw size={15}/> Refresh
          </button>
        </div>

        {notice && <p role="status" className="mt-5 rounded-xl bg-[#CBF3EF] p-4 text-sm text-[#0F766E]">{notice}</p>}
        {error && <p role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</p>}

        <div className="mt-8 grid items-start gap-7 lg:grid-cols-[minmax(0,1fr)_360px]">
          <section className="min-w-0 rounded-2xl border border-[#D9E2EC] bg-white p-5 shadow-sm sm:p-7">
            {!activeEvent ? (
              <>
                <div className="mb-6 flex items-center gap-2">
                  <CalendarPlus size={19} className="text-[#0F766E]"/>
                  <div><h2 className="text-lg font-semibold">Create an event</h2><p className="text-xs text-[#829AB1]">Step 1 of 3 · Event details</p></div>
                </div>
                <StepIndicator current={0}/>
                <form key={draftFormKey} onSubmit={submitDetails} className="mt-7 space-y-4">
                  <label className="block text-xs font-semibold">Event title<input name="title" required maxLength={140} className={field} placeholder="e.g. Engineering Innovation Workshop"/></label>
                  <label className="block text-xs font-semibold">Short summary<textarea name="summary" required rows={2} maxLength={300} className={field} placeholder="A concise introduction shown on event cards."/></label>
                  <label className="block text-xs font-semibold">Full description<textarea name="description" required rows={4} className={field} placeholder="Describe the event, who should attend and what participants will gain."/></label>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block text-xs font-semibold">Category<select name="category" className={field}><option>Workshop</option><option>Seminar</option><option>Competition</option><option>Conference</option><option>Career</option><option>Community</option><option>Other</option></select></label>
                    <label className="block text-xs font-semibold">Registration mode<select name="registrationMode" className={field}><option value="INTERNAL">Engineering Hub registration</option><option value="EXTERNAL">External registration</option><option value="BOTH">Both</option></select></label>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block text-xs font-semibold">Venue<input name="venue" className={field} placeholder="Engineering Block, Chuka University"/></label>
                    <label className="block text-xs font-semibold">Online meeting URL (optional)<input name="onlineUrl" type="url" className={field} placeholder="https://..."/></label>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block text-xs font-semibold">Starts at<input name="startsAt" type="datetime-local" required className={field}/></label>
                    <label className="block text-xs font-semibold">Ends at<input name="endsAt" type="datetime-local" required className={field}/></label>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block text-xs font-semibold">Capacity (optional)<input name="capacity" type="number" min="1" step="1" className={field} placeholder="e.g. 120"/></label>
                    <label className="block text-xs font-semibold">External registration URL<input name="registrationUrl" type="url" className={field} placeholder="https://..."/></label>
                  </div>
                  <div className="flex items-start gap-3 rounded-xl bg-[#F0F4F8] p-4 text-xs leading-5 text-[#486581]">
                    <Check size={16} className="mt-0.5 shrink-0 text-[#0F766E]"/>
                    <p>Your event is saved as a private draft first. You can add its poster and supporting files before making it public.</p>
                  </div>
                  <button disabled={saving} className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#102A43] px-5 py-3.5 text-sm font-bold text-white transition hover:-translate-y-0.5 hover:bg-[#173B5C] hover:shadow-lg motion-reduce:transform-none motion-reduce:transition-none disabled:translate-y-0 disabled:opacity-50">
                    {saving ? <><Loader2 size={16} className="animate-spin"/> Saving draft…</> : <>Save and continue <ArrowRight size={16}/></>}
                  </button>
                </form>
              </>
            ) : (
              <>
                <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-center gap-2"><Sparkles size={19} className="text-[#0F766E]"/><div><h2 className="text-lg font-semibold">Prepare your event</h2><p className="text-xs text-[#829AB1]">Draft saved · {activeEvent.title}</p></div></div>
                  <button type="button" onClick={startNewEvent} className="text-xs font-semibold text-[#0F766E] underline">Start another event</button>
                </div>
                <StepIndicator current={step}/>
                {step === 1 && (
                  <div className="mt-7 space-y-6">
                    <div>
                      <h3 className="text-base font-semibold">Make your event recognizable</h3>
                      <p className="mt-1 text-sm leading-6 text-[#627D98]">Add the ready-made poster your team has designed. It becomes the event&apos;s main cover image and appears on event cards and the public detail page.</p>
                    </div>
                    <label className="group flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#B8C8D9] bg-[#F8FAFC] px-5 py-8 text-center transition hover:border-[#2EC4B6] hover:bg-[#F0FBFA]">
                      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#CBF3EF] text-[#0F766E]"><ImagePlus size={23}/></span>
                      <span className="mt-3 text-sm font-semibold">Choose event poster</span>
                      <span className="mt-1 text-xs text-[#829AB1]">JPG, PNG or WebP · up to 10 MB</span>
                      <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => setSelectedPoster(e.target.files?.[0] || null)}/>
                    </label>
                    {posterPreview && (
                      <div className="overflow-hidden rounded-2xl border border-[#D9E2EC]">
                        <div className="flex items-center justify-between bg-[#F0F4F8] px-4 py-2"><span className="text-xs font-semibold">Poster preview</span><button type="button" onClick={() => setSelectedPoster(null)} className="inline-flex items-center gap-1 text-xs font-semibold text-red-600"><X size={13}/> Remove</button></div>
                        <div className="grid gap-4 p-4 sm:grid-cols-[minmax(0,1fr)_180px]">
                          <div className="flex max-h-[360px] items-center justify-center overflow-hidden rounded-xl bg-[#E2E8F0]"><Image src={posterPreview} alt="Selected event poster preview" width={1200} height={1200} unoptimized className="max-h-[360px] w-full object-contain"/></div>
                          <div className="space-y-2">
                            <p className="text-xs font-semibold">Event card preview</p>
                            <div className="overflow-hidden rounded-xl border border-[#D9E2EC] bg-white shadow-sm">
                              <div className="relative aspect-[4/3] overflow-hidden bg-[#E2E8F0]"><Image src={posterPreview} alt="" fill sizes="(max-width: 640px) 100vw, 180px" unoptimized className="object-cover transition duration-500 hover:scale-105 motion-reduce:transform-none motion-reduce:transition-none"/></div>
                              <div className="p-3"><p className="line-clamp-2 text-xs font-bold">{activeEvent.title}</p><p className="mt-1 text-[10px] text-[#829AB1]">{activeEvent.category}</p></div>
                            </div>
                            <p className="break-all text-[10px] text-[#829AB1]">{poster?.name || "Selected poster"}</p>
                          </div>
                        </div>
                      </div>
                    )}
                    {(posterTooLarge || invalidPoster) && <p role="alert" className="text-xs font-medium text-red-600">{posterTooLarge ? "The poster exceeds the 10 MB limit." : "Choose a JPG, PNG or WebP image."}</p>}
                    <div className="border-t border-[#E2E8F0] pt-5">
                      <h3 className="text-sm font-semibold">Supporting materials <span className="font-normal text-[#829AB1]">(optional)</span></h3>
                      <p className="mt-1 text-xs leading-5 text-[#627D98]">Add a promotional video or a PDF programme, brochure or presentation. You can also manage more media and galleries later.</p>
                      <div className="mt-4 grid gap-3 sm:grid-cols-2">
                        <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-[#D9E2EC] p-3 transition hover:border-[#2EC4B6] hover:bg-[#F8FAFC]"><span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#E8F1FF] text-[#315B9A]"><Film size={19}/></span><span><span className="block text-xs font-semibold">Promotional video</span><span className="block text-[10px] text-[#829AB1]">MP4, WebM or MOV</span></span><input type="file" accept="video/mp4,video/webm,video/quicktime" multiple className="sr-only" onChange={(e) => addSupportingFiles("VIDEO", e.target.files)}/></label>
                        <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-[#D9E2EC] p-3 transition hover:border-[#2EC4B6] hover:bg-[#F8FAFC]"><span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#FFF4E5] text-[#9A5B12]"><FileText size={19}/></span><span><span className="block text-xs font-semibold">Programme / presentation</span><span className="block text-[10px] text-[#829AB1]">PDF or Word document</span></span><input type="file" accept="application/pdf,.doc,.docx" multiple className="sr-only" onChange={(e) => addSupportingFiles("DOCUMENT", e.target.files)}/></label>
                      </div>
                      {uploads.length > 0 && <ul className="mt-3 space-y-2">{uploads.map((item, index) => <li key={`${item.file.name}-${index}`} className="flex items-center justify-between gap-3 rounded-lg bg-[#F0F4F8] px-3 py-2"><span className="min-w-0 truncate text-xs text-[#486581]">{item.file.name}</span><button type="button" onClick={() => setUploads((current) => current.filter((_, i) => i !== index))} className="shrink-0 text-xs font-semibold text-red-600">Remove</button></li>)}</ul>}
                    </div>
                    {uploadStatus && <div className="rounded-xl bg-[#F0F4F8] p-4"><div className="flex items-center justify-between text-xs font-semibold"><span>{uploadStatus}</span><span>{uploadProgress}%</span></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-[#D9E2EC]"><div className="h-full rounded-full bg-[#0F766E] transition-all duration-300" style={{ width: `${uploadProgress}%` }}/></div></div>}
                    <div className="flex flex-col-reverse gap-3 border-t border-[#E2E8F0] pt-5 sm:flex-row sm:justify-between">
                      <button type="button" onClick={() => setStep(2)} className="rounded-xl border border-[#D9E2EC] px-5 py-3 text-sm font-semibold transition hover:bg-[#F8FAFC]">Skip media for now</button>
                      <button type="button" disabled={saving || Boolean(posterTooLarge || invalidPoster)} onClick={() => void uploadMedia()} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#102A43] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#173B5C] disabled:opacity-50">
                        {saving ? <><Loader2 size={16} className="animate-spin"/> Uploading…</> : <>Upload and continue <ArrowRight size={16}/></>}
                      </button>
                    </div>
                  </div>
                )}
                {step === 2 && (
                  <div className="mt-7 space-y-6">
                    <div className="flex items-start gap-3 rounded-xl bg-[#CBF3EF] p-4"><Check size={18} className="mt-0.5 shrink-0 text-[#0F766E]"/><div><p className="text-sm font-semibold text-[#0F766E]">Your draft is ready for review</p><p className="mt-1 text-xs leading-5 text-[#246A65]">Check the event details and media before publishing. Publishing makes the event visible to students.</p></div></div>
                    <div className="overflow-hidden rounded-2xl border border-[#D9E2EC] bg-white">
                      {activeEvent.coverImageUrl ? <Image src={activeEvent.coverImageUrl} alt="Event poster" width={1200} height={900} unoptimized className="max-h-64 w-full bg-[#E2E8F0] object-contain"/> : <div className="flex h-36 items-center justify-center bg-[#F0F4F8] text-sm text-[#829AB1]"><FileImage size={20} className="mr-2"/> No poster uploaded</div>}
                      <div className="p-5"><div className="flex flex-wrap items-center gap-2"><span className="rounded-full bg-[#CBF3EF] px-2.5 py-1 text-[10px] font-bold uppercase text-[#0F766E]">{activeEvent.category}</span><span className="rounded-full bg-[#F0F4F8] px-2.5 py-1 text-[10px] font-bold uppercase text-[#486581]">Draft</span></div><h3 className="mt-3 text-xl font-semibold">{activeEvent.title}</h3><p className="mt-2 text-sm leading-6 text-[#627D98]">{activeEvent.summary}</p><div className="mt-4 grid gap-3 text-xs text-[#486581] sm:grid-cols-2"><p><strong>Date:</strong> {eventPreviewDate}</p><p><strong>Venue:</strong> {activeEvent.venue || "To be announced"}</p><p><strong>Registration:</strong> {activeEvent.registrationMode}</p><p><strong>Capacity:</strong> {activeEvent.capacity || "Unlimited / not specified"}</p></div><p className="mt-4 whitespace-pre-wrap border-t border-[#E2E8F0] pt-4 text-sm leading-6 text-[#486581]">{activeEvent.description}</p></div>
                    </div>
                    {savedMedia.length > 0 && <div className="rounded-xl bg-[#F0F4F8] p-4"><p className="text-xs font-semibold">Uploaded successfully</p><ul className="mt-2 space-y-1">{savedMedia.map((name) => <li key={name} className="flex items-center gap-2 text-xs text-[#486581]"><Check size={13} className="text-[#0F766E]"/>{name}</li>)}</ul></div>}
                    <div className="flex flex-col-reverse gap-3 border-t border-[#E2E8F0] pt-5 sm:flex-row sm:justify-between">
                      <button type="button" onClick={() => setStep(1)} className="rounded-xl border border-[#D9E2EC] px-5 py-3 text-sm font-semibold transition hover:bg-[#F8FAFC]">Back to media</button>
                      <div className="flex flex-col gap-3 sm:flex-row"><Link href={`/events/manage/${activeEvent.id}`} className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#D9E2EC] px-5 py-3 text-sm font-semibold"><PencilLine size={15}/> Advanced settings</Link><button type="button" disabled={saving} onClick={() => void publish(activeEvent.id)} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F766E] px-5 py-3 text-sm font-bold text-white transition hover:-translate-y-0.5 hover:shadow-lg disabled:opacity-50">{saving ? <Loader2 size={16} className="animate-spin"/> : <Check size={16}/>} Publish event</button></div>
                    </div>
                    <p className="text-center text-[11px] leading-5 text-[#829AB1]">You can continue managing registrations, payments, attendance, certificates and galleries from Advanced settings.</p>
                  </div>
                )}
              </>
            )}
          </section>

          <aside className="space-y-5">
            <section className="rounded-2xl border border-[#D9E2EC] bg-white p-4 sm:p-5">
              <div className="flex items-center justify-between gap-3">
                <div><h2 className="text-base font-semibold">Your events</h2><p className="mt-1 text-xs text-[#829AB1]">A quick view of everything you manage.</p></div>
                <span className="rounded-full bg-[#F0F4F8] px-3 py-1.5 text-xs font-bold text-[#486581]">{events.length} total</span>
              </div>
              <label className="mt-4 flex items-center gap-2 rounded-xl border border-[#D9E2EC] bg-[#F8FAFC] px-3 py-2.5 focus-within:border-[#2EC4B6]">
                <Search size={15} className="shrink-0 text-[#829AB1]"/>
                <input value={eventSearch} onChange={(e) => setEventSearch(e.target.value)} placeholder="Search your events…" className="w-full bg-transparent text-xs text-[#102A43] outline-none placeholder:text-[#9FB3C8]" aria-label="Search managed events"/>
              </label>
              <div className="mt-3 flex gap-2 overflow-x-auto pb-1" aria-label="Filter events">
                {eventFilters.map((filter) => {
                  const count = filter === "All" ? events.length : events.filter((event) => {
                    const status = eventStatus(event);
                    if (filter === "Drafts") return status === "Draft";
                    if (filter === "Published" || filter === "Upcoming") return status === "Published" || (filter === "Published" && status === "Ongoing");
                    if (filter === "Completed") return status === "Completed";
                    return status === "Cancelled";
                  }).length;
                  return <button key={filter} type="button" onClick={() => setEventFilter(filter)} aria-pressed={eventFilter === filter} className={`shrink-0 rounded-full px-3 py-1.5 text-[10px] font-semibold transition motion-reduce:transition-none ${eventFilter === filter ? "bg-[#102A43] text-white" : "bg-[#F0F4F8] text-[#627D98] hover:bg-[#E2E8F0]"}`}>{filter} <span className="ml-1 opacity-70">{count}</span></button>;
                })}
              </div>
              {loading ? <p className="mt-6 text-sm text-slate-500">Loading events…</p> : events.length === 0 ? <p className="mt-5 rounded-xl bg-[#F0F4F8] p-4 text-sm text-slate-500">Your created events will appear here.</p> : filteredEvents.length === 0 ? <p className="mt-5 rounded-xl bg-[#F0F4F8] p-4 text-sm text-slate-500">No events match this search or filter.</p> : (
                <div className="mt-4 space-y-4">
                  {filteredEvents.map((event) => {
                    const status = eventStatus(event);
                    const dates = formatEventDate(event.startsAt, event.endsAt);
                    const registrations = event._count?.registrations ?? 0;
                    const capacity = event.capacity;
                    const fill = capacity ? Math.min(100, Math.round((registrations / capacity) * 100)) : null;
                    const cancelled = status === "Cancelled";
                    const draft = status === "Draft";
                    return (
                      <article key={event.id} className="group overflow-hidden rounded-2xl border border-[#D9E2EC] bg-white transition duration-200 hover:border-[#9CCFC9] hover:shadow-md motion-reduce:transition-none">
                        <Link href={event.publicationStatus === "PUBLISHED" && !cancelled ? `/events/${event.slug}` : `/events/manage/${event.id}`} aria-label={`Open ${event.title}`} className="relative block overflow-hidden bg-[#152A3A]">
                          {event.coverImageUrl ? <Image src={event.coverImageUrl} alt={`${event.title} poster`} width={640} height={360} unoptimized loading="lazy" className="h-36 w-full object-contain transition-transform duration-500 group-hover:scale-[1.015] motion-reduce:transform-none motion-reduce:transition-none"/> : <div className="flex h-36 flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#102A43] via-[#174C5B] to-[#0F766E] text-white"><CalendarPlus size={30} className="opacity-80"/><span className="text-xs font-semibold tracking-wide">{event.category} EVENT</span></div>}
                          <span className={`absolute right-3 top-3 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase shadow-sm ${statusStyle(status)}`}>{status}</span>
                        </Link>
                        <div className="p-3.5">
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="min-w-0 text-sm font-bold leading-5 text-[#102A43]">{event.title}</h3>
                            <span className="shrink-0 rounded-full bg-[#F0F4F8] px-2 py-1 text-[9px] font-semibold text-[#627D98]">{event.category}</span>
                          </div>
                          <p className="mt-1.5 line-clamp-2 text-xs leading-5 text-[#627D98]">{event.summary}</p>
                          <div className="mt-3 space-y-2.5 border-t border-[#E2E8F0] pt-3">
                            <div className="flex items-start gap-2 text-xs text-[#486581]"><CalendarClock size={14} className="mt-0.5 shrink-0 text-[#0F766E]"/><span><strong className="font-semibold text-[#102A43]">{dates.date}</strong><span className="block text-[11px] text-[#829AB1]">{dates.time}</span></span></div>
                            <div className="flex items-start gap-2 text-xs text-[#486581]"><MapPin size={14} className="mt-0.5 shrink-0 text-[#0F766E]"/><span className="line-clamp-2">{event.onlineUrl ? "Online event" : event.venue || "Venue to be announced"}</span></div>
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <span className="flex items-center gap-2 text-[#486581]"><Users size={14} className="text-[#0F766E]"/><strong className="text-[#102A43]">{registrations}{capacity ? ` / ${capacity}` : ""}</strong><span className="text-[#829AB1]">registered</span></span>
                              {capacity && <span className="text-[10px] text-[#829AB1]">{fill}% full</span>}
                            </div>
                            {capacity && <div className="h-1.5 overflow-hidden rounded-full bg-[#E2E8F0]"><div className="h-full rounded-full bg-[#0F766E] transition-[width] duration-500 motion-reduce:transition-none" style={{ width: `${fill}%` }}/></div>}
                          </div>
                          <div className="mt-3 flex items-center justify-between gap-3 border-t border-[#E2E8F0] pt-3">
                            {draft ? <button type="button" onClick={() => { setActiveEvent(event); setStep(2); clearMessages(); }} className="text-xs font-bold text-[#0F766E] hover:underline">Continue review</button> : <Link href={`/events/${event.slug}`} className="inline-flex items-center gap-1 text-xs font-bold text-[#0F766E] hover:underline">View public <ExternalLink size={12}/></Link>}
                            <Link href={`/events/manage/${event.id}`} className="inline-flex items-center gap-1 text-xs font-semibold text-[#486581] hover:text-[#0F766E]">Manage <ArrowRight size={12}/></Link>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
            <section className="rounded-2xl bg-[#102A43] p-5 text-white">
              <div className="flex items-center gap-2 text-[#7DE1D5]"><Sparkles size={17}/><p className="text-sm font-semibold">A better event experience</p></div>
              <p className="mt-2 text-xs leading-6 text-slate-300">A clear poster, useful event information and a simple registration path help students decide quickly and confidently.</p>
            </section>
          </aside>
        </div>
      </div>
    </main>
  );
}
