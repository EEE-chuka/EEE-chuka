"use client";

import { useMemo, useState } from "react";
import { Eye, FileText, Users, ClipboardList, CheckCircle2, AlertCircle } from "lucide-react";

type Contributor = { name: string; role?: string; organization?: string; bio?: string };
type ArchiveEvent = {
  id: string;
  title: string;
  endsAt: string;
  archiveSummary?: string | null;
  outcomes?: string | null;
  reportSummary?: string | null;
  archiveContributors?: Contributor[] | null;
  archivePublished?: boolean;
};

const fieldClass = "mt-2 w-full rounded-xl border border-[#D9E2EC] bg-white px-4 py-3 text-sm leading-6 text-[#102A43] outline-none transition focus:border-[#2EC4B6] focus:ring-2 focus:ring-[#2EC4B6]/15";
const labelClass = "block text-sm font-semibold text-[#243B53]";

async function saveEventArchive(eventId: string, payload: Record<string, unknown>) {
  const response = await fetch(`/api/content/events/${eventId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    cache: "no-store",
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || "Could not save the event archive.");
}

function parseContributors(value: string) {
  return value.split("\n").map((line) => line.trim()).filter(Boolean).map((line) => {
    const parts = line.split("|").map((part) => part.trim());
    return { name: parts[0] || "", role: parts[1] || "", organization: parts[2] || "", extraFields: parts.length > 3 };
  });
}

export function EventArchiveWorkspace({ event }: { event: ArchiveEvent }) {
  const [summary, setSummary] = useState(event.archiveSummary || "");
  const [outcomes, setOutcomes] = useState(event.outcomes || "");
  const [report, setReport] = useState(event.reportSummary || "");
  const [contributorsText, setContributorsText] = useState((event.archiveContributors || []).map((person) => [person.name, person.role || "", person.organization || ""].join(" | ")).join("\n"));
  const [published, setPublished] = useState(event.archivePublished === true);
  const [preview, setPreview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const contributors = useMemo(() => parseContributors(contributorsText), [contributorsText]);
  const invalidContributors = contributors.filter((person) => !person.name || !person.role || !person.organization || person.extraFields);
  const summaryReady = summary.trim().length > 0;
  const outcomesReady = outcomes.trim().length > 0;
  const canPublish = summaryReady && outcomesReady && invalidContributors.length === 0;
  const [now] = useState(() => Date.now());
  const completed = new Date(event.endsAt).getTime() <= now;

  async function persistArchive(publishTarget: boolean) {
    setError("");
    setNotice("");
    if (publishTarget && !canPublish) {
      setError("Complete the archive summary and outcomes, and correct every contributor entry before publishing.");
      return;
    }
    setBusy(true);
    try {
      const archiveContributors: Contributor[] = contributors.map(({ name, role, organization }) => ({ name, role, organization }));
      await saveEventArchive(event.id, { archiveSummary: summary, outcomes, reportSummary: report, archiveContributors, archivePublished: publishTarget });
      setPublished(publishTarget);
      setNotice(publishTarget ? "Archive saved and published. The public event page can now display these details." : "Archive draft saved. It remains hidden from public visitors.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save the event archive.");
    } finally {
      setBusy(false);
    }
  }

  const checklist = [
    { label: "Event highlights documented", ready: summaryReady },
    { label: "Outcomes and impact recorded", ready: outcomesReady },
    { label: "Contributor entries valid", ready: invalidContributors.length === 0 },
  ];
  const completedCount = checklist.filter((item) => item.ready).length;

  return (
    <section className="overflow-hidden rounded-2xl border border-[#D9E2EC] bg-white shadow-sm">
      <div className="border-b border-[#E2E8F0] bg-gradient-to-r from-[#F0F7F7] to-white p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.16em] text-[#0F766E]">Event closeout · Post-event documentation</p>
            <h2 className="mt-2 text-2xl font-semibold text-[#102A43]">Build the event archive</h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-[#627D98]">Create a reliable institutional record of the event: what happened, what changed, who contributed and where the supporting evidence can be found.</p>
          </div>
          <span className={`rounded-full px-3 py-1.5 text-xs font-semibold ${published ? "bg-[#CBF3EF] text-[#0F766E]" : "bg-[#F0F4F8] text-[#486581]"}`}>{published ? "Published archive" : "Private draft"}</span>
        </div>
        <div className="mt-6 rounded-xl border border-[#D9E2EC] bg-white p-4">
          <div className="flex items-center justify-between gap-3">
            <div><p className="text-sm font-semibold text-[#243B53]">Archive readiness</p><p className="mt-1 text-xs text-[#829AB1]">{completedCount} of {checklist.length} publishing checks complete</p></div>
            <p className="text-lg font-bold tabular-nums text-[#0F766E]">{Math.round((completedCount / checklist.length) * 100)}%</p>
          </div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#E2E8F0]"><div className="h-full rounded-full bg-[#2EC4B6] transition-all" style={{ width: `${(completedCount / checklist.length) * 100}%` }} /></div>
          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            {checklist.map((item) => <div key={item.label} className="flex items-center gap-2 text-xs"><span className={item.ready ? "text-[#0F766E]" : "text-[#9FB3C8]"}>{item.ready ? <CheckCircle2 size={15} /> : <AlertCircle size={15} />}</span><span className={item.ready ? "text-[#486581]" : "text-[#829AB1]"}>{item.label}</span></div>)}
          </div>
        </div>
      </div>

      {!completed ? <div className="m-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">Post-event documentation and publication become available after the event end time.</div> : (
        <form onSubmit={(e) => { e.preventDefault(); void persistArchive(published); }} className="p-6 sm:p-8">
          {notice && <p role="status" className="mb-5 rounded-xl bg-[#CBF3EF] p-4 text-sm text-[#0F766E]">{notice}</p>}
          {error && <p role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</p>}

          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
            <div className="space-y-7">
              <section>
                <div className="flex items-center gap-2"><FileText size={18} className="text-[#0F766E]" /><h3 className="font-semibold text-[#102A43]">01 · Event story</h3></div>
                <label className={`${labelClass} mt-4`}>Highlights and archive summary <span className="font-normal text-red-600">*</span>
                  <textarea value={summary} onChange={(e) => setSummary(e.target.value)} rows={5} maxLength={12000} className={fieldClass} placeholder="Describe the purpose, key moments, programme highlights and overall experience." />
                  <span className="mt-1 block text-right text-xs font-normal text-[#829AB1]">{summary.length.toLocaleString()} / 12,000 characters</span>
                </label>
                <label className={`${labelClass} mt-5`}>Outcomes and impact <span className="font-normal text-red-600">*</span>
                  <textarea value={outcomes} onChange={(e) => setOutcomes(e.target.value)} rows={5} maxLength={12000} className={fieldClass} placeholder="What was achieved? What knowledge, skills or connections did participants gain? Include measurable results where available." />
                  <span className="mt-1 block text-right text-xs font-normal text-[#829AB1]">{outcomes.length.toLocaleString()} / 12,000 characters</span>
                </label>
              </section>

              <section className="border-t border-[#E2E8F0] pt-6">
                <div className="flex items-center gap-2"><ClipboardList size={18} className="text-[#0F766E]" /><h3 className="font-semibold text-[#102A43]">02 · Reports and follow-up</h3></div>
                <label className={`${labelClass} mt-4`}>Official report / proceedings summary <span className="font-normal text-[#829AB1]">(optional)</span>
                  <textarea value={report} onChange={(e) => setReport(e.target.value)} rows={4} maxLength={12000} className={fieldClass} placeholder="Summarise the official report, proceedings, key decisions or recommendations. Upload the full document under Event resources." />
                </label>
              </section>

              <section className="border-t border-[#E2E8F0] pt-6">
                <div className="flex items-center gap-2"><Users size={18} className="text-[#0F766E]" /><h3 className="font-semibold text-[#102A43]">03 · People and organisations</h3></div>
                <label className={`${labelClass} mt-4`}>Contributors <span className="font-normal text-[#829AB1]">(optional)</span>
                  <textarea value={contributorsText} onChange={(e) => setContributorsText(e.target.value)} rows={5} className={fieldClass} placeholder={"One contributor per line: Name | Role | Organisation\nExample: Jane Doe | Keynote speaker | EEE Chuka"} />
                  <span className="mt-1 block text-xs font-normal text-[#829AB1]">Each non-empty line must contain all three fields, separated by |.</span>
                </label>
                {invalidContributors.length > 0 && <p className="mt-2 text-xs text-red-600">{invalidContributors.length} contributor line(s) need attention. Complete the name, role and organisation, and use only three fields.</p>}
                {contributors.length > 0 && invalidContributors.length === 0 && <p className="mt-2 text-xs text-[#0F766E]">{contributors.length} contributor(s) ready to include in the archive.</p>}
              </section>
            </div>

            <aside className="space-y-4">
              <div className="rounded-xl border border-[#D9E2EC] bg-[#F8FAFC] p-4">
                <p className="text-sm font-semibold text-[#243B53]">Archive publishing</p>
                <p className="mt-2 text-xs leading-5 text-[#627D98]">Drafts are visible only to authorised organisers. Publishing makes the archive details available on the public event page.</p>
                <label className="mt-4 flex items-start gap-3 text-sm"><input type="checkbox" checked={published} onChange={(e) => setPublished(e.target.checked)} className="mt-0.5 accent-[#0F766E]" /><span><strong className="block text-[#243B53]">Publish archive details</strong><span className="mt-1 block text-xs leading-5 text-[#627D98]">You can unpublish later without deleting the documentation.</span></span></label>
                {published && !canPublish && <p className="mt-3 rounded-lg bg-amber-50 p-3 text-xs leading-5 text-amber-800">Complete the required fields and fix contributor errors before publishing.</p>}
              </div>
              <button type="button" onClick={() => setPreview((value) => !value)} className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#D9E2EC] bg-white px-4 py-3 text-sm font-semibold text-[#243B53] hover:bg-[#F8FAFC]"><Eye size={16} />{preview ? "Close public preview" : "Preview public archive"}</button>
              <div className="rounded-xl border border-[#D9E2EC] p-4">
                <p className="text-sm font-semibold text-[#243B53]">Before you publish</p>
                <ul className="mt-3 space-y-2 text-xs leading-5 text-[#627D98]">
                  <li>• Confirm names, dates and outcomes are accurate.</li>
                  <li>• Add supporting reports, presentations and media under Event resources.</li>
                  <li>• Check that public materials are approved for sharing.</li>
                  <li>• Review the preview before making the archive public.</li>
                </ul>
              </div>
            </aside>
          </div>

          {preview && <section className="mt-8 rounded-2xl border border-[#B8DAD6] bg-[#F8FCFB] p-6">
            <p className="text-xs font-bold uppercase tracking-[.14em] text-[#0F766E]">Public archive preview</p>
            <h3 className="mt-2 text-xl font-semibold text-[#102A43]">{event.title}</h3>
            <p className="mt-1 text-xs text-[#829AB1]">Past event archive · Preview only, not yet published</p>
            <div className="mt-5 grid gap-5 md:grid-cols-2">
              <div><h4 className="text-sm font-semibold text-[#243B53]">Event highlights</h4><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-[#486581]">{summary.trim() || "No highlights have been added yet."}</p></div>
              <div><h4 className="text-sm font-semibold text-[#243B53]">Outcomes and impact</h4><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-[#486581]">{outcomes.trim() || "No outcomes have been added yet."}</p></div>
            </div>
            {report.trim() && <div className="mt-5 border-t border-[#D9E2EC] pt-4"><h4 className="text-sm font-semibold text-[#243B53]">Report summary</h4><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-[#486581]">{report}</p></div>}
            {contributors.length > 0 && <div className="mt-5 border-t border-[#D9E2EC] pt-4"><h4 className="text-sm font-semibold text-[#243B53]">Contributors</h4><div className="mt-3 grid gap-2 sm:grid-cols-2">{contributors.map((person, index) => <div key={index} className="rounded-lg bg-white p-3"><p className="text-sm font-semibold text-[#243B53]">{person.name || "Unnamed contributor"}</p><p className="mt-1 text-xs text-[#627D98]">{[person.role, person.organization].filter(Boolean).join(" · ") || "Details incomplete"}</p></div>)}</div></div>}
          </section>}

          <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E8F0] pt-5">
            <p className="max-w-xl text-xs leading-5 text-[#829AB1]">Supporting programmes, presentations, reports, photos, videos and certificates are managed in Event resources below.</p>
            <div className="flex flex-wrap gap-2">
              <button type="button" disabled={busy} onClick={() => void persistArchive(false)} className="rounded-xl border border-[#D9E2EC] bg-white px-5 py-3 text-sm font-semibold text-[#243B53] disabled:opacity-50">{busy ? "Saving…" : "Save draft"}</button>
              <button type="button" disabled={busy || !canPublish} onClick={() => void persistArchive(true)} className="rounded-xl bg-[#102A43] px-5 py-3 text-sm font-bold text-white disabled:opacity-50">{busy ? "Saving…" : published ? "Save and publish" : "Publish archive"}</button>
            </div>
          </div>
        </form>
      )}
    </section>
  );
}
