"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { CheckCircle2, Loader2, RefreshCw, Send, ShieldCheck, XCircle } from "lucide-react";

type Submission = {
  id: string;
  entityType: "ARTICLE" | "NEWS" | "NEWSLETTER" | "CALL_FOR_PAPERS";
  status: string;
  message: string | null;
  submittedAt: string;
  submittedBy: { id: string; name: string; email: string | null };
  assignedEditor: { id: string; name: string } | null;
  item: { id: string; title: string; slug: string; category: string; excerpt?: string; summary?: string; status?: string; publicationStatus?: string } | null;
  reviews: Array<{ id: string; decision: string; comment: string | null; reviewer: { id: string; name: string }; createdAt: string }>;
};

async function apiRequest(path: string, init?: RequestInit) {
  const response = await fetch(`/api/publication/${path}`, {
    ...init,
    credentials: "same-origin",
    headers: { "Content-Type": "application/json", ...init?.headers },
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok || !payload?.success) {
    throw new Error(payload?.error?.message || payload?.message || "The editorial request failed.");
  }
  return payload.data;
}

const typeLabel: Record<Submission["entityType"], string> = {
  ARTICLE: "Article",
  NEWS: "News",
  NEWSLETTER: "Newsletter",
  CALL_FOR_PAPERS: "Call for Papers",
};

export function EditorialPublicationWorkspace() {
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [comments, setComments] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [externalProfile, setExternalProfile] = useState<{ id: string; slug: string } | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await apiRequest("editorial/submissions");
      setSubmissions(data);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to load editorial submissions.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // The initial async fetch is intentionally started from this effect.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refresh();
  }, [refresh]);

  async function createExternalContributor(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    setError("");
    setMessage("");
    try {
      const profile = await apiRequest("contributors", {
        method: "POST",
        body: JSON.stringify({
          displayName: form.get("displayName"),
          email: form.get("email"),
          bio: form.get("bio"),
          websiteUrl: form.get("websiteUrl"),
          expertise: String(form.get("expertise") || "").split(",").map((item) => item.trim()).filter(Boolean),
        }),
      });
      setExternalProfile({ id: profile.id, slug: profile.slug });
      setMessage("External contributor profile created. Copy its ID into the author profile field when creating their publication.");
      formElement.reset();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to create external contributor profile.");
    }
  }

  async function review(submission: Submission, decision: "COMMENT" | "REQUEST_CHANGES" | "APPROVE" | "REJECT") {
    const comment = comments[submission.id]?.trim() || "";
    if (decision !== "COMMENT" && !comment) {
      setError("Add an editorial comment before requesting changes, approving or rejecting.");
      return;
    }
    setBusyId(submission.id);
    setError("");
    setMessage("");
    try {
      await apiRequest(`editorial/submissions/${submission.id}/reviews`, {
        method: "POST",
        body: JSON.stringify({ decision, comment }),
      });
      setMessage(`${typeLabel[submission.entityType]} review recorded.`);
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to record the editorial decision.");
    } finally {
      setBusyId("");
    }
  }

  async function publish(submission: Submission) {
    setBusyId(submission.id);
    setError("");
    setMessage("");
    try {
      await apiRequest(`editorial/submissions/${submission.id}/publish`, { method: "POST" });
      setMessage("Publication is now live.");
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to publish this item.");
    } finally {
      setBusyId("");
    }
  }

  return (
    <main className="min-h-screen bg-[#f7f8fc] px-5 py-10 sm:px-8 sm:py-14">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.2em] text-indigo-700">Editorial workspace</p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">Publication review queue</h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600">Review submissions within your editorial permissions, record decisions and publish approved work.</p>
          </div>
          <button type="button" onClick={() => void refresh()} className="inline-flex items-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:self-auto"><RefreshCw size={14} /> Refresh queue</button>
        </div>

        {message && <p role="status" className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{message}</p>}
        <details className="mt-7 rounded-2xl border border-slate-200 bg-white p-5">
          <summary className="cursor-pointer text-sm font-semibold text-slate-900">Create an external contributor profile</summary>
          <p className="mt-2 text-xs leading-5 text-slate-500">For invited authors who do not yet have an Engineering Hub account. Editors can assign this profile to a News or Article draft.</p>
          <form onSubmit={createExternalContributor} className="mt-4 grid gap-3 sm:grid-cols-2">
            <input name="displayName" required minLength={2} maxLength={100} placeholder="Contributor display name" className="rounded-lg border border-slate-200 px-3 py-2.5 text-sm" />
            <input name="email" type="email" placeholder="Email (optional)" className="rounded-lg border border-slate-200 px-3 py-2.5 text-sm" />
            <input name="websiteUrl" type="url" placeholder="Website URL (optional)" className="rounded-lg border border-slate-200 px-3 py-2.5 text-sm" />
            <input name="expertise" placeholder="Expertise, comma separated" className="rounded-lg border border-slate-200 px-3 py-2.5 text-sm" />
            <textarea name="bio" rows={2} placeholder="Short biography" className="rounded-lg border border-slate-200 px-3 py-2.5 text-sm sm:col-span-2" />
            <button type="submit" className="w-fit rounded-lg bg-indigo-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-indigo-800">Create contributor profile</button>
          </form>
          {externalProfile && <p className="mt-3 break-all rounded-lg bg-indigo-50 p-3 text-xs text-indigo-900">Profile ID: {externalProfile.id} · Public slug: {externalProfile.slug}</p>}
        </details>


        {error && <p role="alert" className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

        {loading ? (
          <div className="mt-10 flex items-center gap-2 text-sm text-slate-500"><Loader2 size={16} className="animate-spin" /> Loading review queue…</div>
        ) : submissions.length ? (
          <div className="mt-8 space-y-5">
            {submissions.map((submission) => {
              const item = submission.item;
              const busy = busyId === submission.id;
              return (
                <article key={submission.id} className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-indigo-50 px-3 py-1 text-[10px] font-bold uppercase tracking-[.16em] text-indigo-800">{typeLabel[submission.entityType]}</span>
                        <span className="text-xs text-slate-500">{item?.category}</span>
                      </div>
                      <h2 className="mt-3 text-xl font-bold text-slate-950">{item?.title || "Publication item unavailable"}</h2>
                      <p className="mt-2 text-sm leading-6 text-slate-600">{item?.excerpt || item?.summary}</p>
                      <p className="mt-3 text-xs text-slate-500">Submitted by {submission.submittedBy.name} · {new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(new Date(submission.submittedAt))}</p>
                      {submission.message && <p className="mt-2 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">Contributor note: {submission.message}</p>}
                      {submission.assignedEditor && <p className="mt-2 text-[11px] text-slate-500">Assigned editor: {submission.assignedEditor.name}</p>}
                    </div>
                    <span className="rounded-full bg-amber-50 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wide text-amber-800">{submission.status.replaceAll("_", " ")}</span>
                  </div>

                  {submission.reviews.length > 0 && (
                    <div className="mt-5 border-t border-slate-100 pt-4">
                      <p className="text-xs font-bold text-slate-800">Review history</p>
                      <div className="mt-3 space-y-2">
                        {submission.reviews.map((review) => <div key={review.id} className="rounded-lg bg-slate-50 px-3 py-2"><p className="text-[11px] font-semibold text-slate-700">{review.decision.replaceAll("_", " ")} · {review.reviewer.name}</p>{review.comment && <p className="mt-1 text-xs leading-5 text-slate-600">{review.comment}</p>}</div>)}
                      </div>
                    </div>
                  )}

                  <div className="mt-5 border-t border-slate-100 pt-5">
                    {submission.status === "APPROVED" ? (
                      <button type="button" disabled={busy} onClick={() => void publish(submission)} className="inline-flex items-center gap-2 rounded-xl bg-indigo-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-indigo-800 disabled:opacity-60"><Send size={14} /> {busy ? "Publishing…" : "Publish approved item"}</button>
                    ) : (
                      <>
                        <label className="block"><span className="mb-1.5 block text-xs font-semibold text-slate-700">Editorial feedback</span><textarea value={comments[submission.id] || ""} onChange={(event) => setComments((current) => ({ ...current, [submission.id]: event.target.value }))} rows={3} className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100" placeholder="Explain your decision and any changes required." /></label>
                        <div className="mt-3 flex flex-wrap gap-2">
                          <button type="button" disabled={busy} onClick={() => void review(submission, "APPROVE")} className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-3.5 py-2.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"><CheckCircle2 size={14} /> Approve</button>
                          <button type="button" disabled={busy} onClick={() => void review(submission, "REQUEST_CHANGES")} className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-60">Request changes</button>
                          <button type="button" disabled={busy} onClick={() => void review(submission, "REJECT")} className="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-800 hover:bg-red-100 disabled:opacity-60"><XCircle size={14} /> Reject</button>
                          <button type="button" disabled={busy} onClick={() => void review(submission, "COMMENT")} className="rounded-lg border border-slate-200 px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60">Add comment</button>
                        </div>
                      </>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
            <ShieldCheck className="mx-auto text-slate-300" size={32} />
            <h2 className="mt-4 text-lg font-bold text-slate-900">Your review queue is clear</h2>
            <p className="mt-2 text-sm text-slate-500">New submissions within your editorial scope will appear here.</p>
          </div>
        )}
      </div>
    </main>
  );
}
