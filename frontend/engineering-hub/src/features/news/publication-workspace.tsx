"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { FileText, Loader2, Newspaper, Plus, RefreshCw, Send, Pencil, X } from "lucide-react";
import type { PublicationRichTextNode } from "./types/publication.types";

type PublicationTab = "ARTICLE" | "NEWS" | "NEWSLETTER" | "CALL_FOR_PAPERS";
type WorkspaceRecord = {
  id: string;
  title: string;
  slug?: string;
  status?: string;
  publicationStatus?: string;
  updatedAt?: string;
  excerpt?: string;
  summary?: string;
  category?: string;
  body?: string;
  content?: PublicationRichTextNode;
  tags?: string[];
  format?: "ARTICLE" | "CONTRIBUTOR_COLUMN";
  issueNumber?: number | null;
  issueDate?: string | null;
  pdfUrl?: string | null;
  scope?: string;
  submissionGuidelines?: string;
  organizer?: string;
  submissionDeadline?: string;
  submissionUrl?: string | null;
  submissionEmail?: string | null;
};
type WorkspaceState = {
  articles: WorkspaceRecord[];
  news: WorkspaceRecord[];
  newsletters: WorkspaceRecord[];
  callsForPapers: WorkspaceRecord[];
};

const emptyWorkspace: WorkspaceState = {
  articles: [],
  news: [],
  newsletters: [],
  callsForPapers: [],
};

const tabs: Array<{ value: PublicationTab; label: string }> = [
  { value: "ARTICLE", label: "Article / Column" },
  { value: "NEWS", label: "News" },
  { value: "NEWSLETTER", label: "Newsletter" },
  { value: "CALL_FOR_PAPERS", label: "Call for Papers" },
];

function toRichTextDocument(value: string) {
  const paragraphs = value.split(/\n\s*\n/).map((part) => part.trim()).filter(Boolean);
  return {
    type: "doc",
    content: paragraphs.map((text) => ({
      type: "paragraph",
      content: [{ type: "text", text }],
    })),
  };
}

async function apiRequest(path: string, init?: RequestInit) {
  const response = await fetch(`/api/publication/${path}`, {
    ...init,
    credentials: "same-origin",
    headers: {
      ...(init?.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
      ...init?.headers,
    },
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok || !payload?.success) {
    throw new Error(payload?.error?.message || payload?.message || "The publication request failed.");
  }
  return payload.data;
}

function documentToText(node?: PublicationRichTextNode): string {
  if (!node) return "";
  if (node.type === "text") return node.text ?? "";
  const children = node.content?.map((child) => documentToText(child)) ?? [];
  return children.join(node.type === "doc" ? "\n\n" : "");
}

function statusOf(item: WorkspaceRecord) {
  return item.status || item.publicationStatus || "DRAFT";
}

export function PublicationWorkspace() {
  const [activeTab, setActiveTab] = useState<PublicationTab>("ARTICLE");
  const [workspace, setWorkspace] = useState<WorkspaceState>(emptyWorkspace);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [editing, setEditing] = useState<{ tab: PublicationTab; item: WorkspaceRecord } | null>(null);

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [articles, news, newsletters, callsForPapers] = await Promise.all([
        apiRequest("workspace/articles"),
        apiRequest("workspace/news"),
        apiRequest("workspace/newsletters"),
        apiRequest("workspace/calls-for-papers"),
      ]);
      setWorkspace({ articles, news, newsletters, callsForPapers });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to load your publication workspace.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // The initial async fetch is intentionally started from this effect.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadWorkspace();
  }, [loadWorkspace]);

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setMessage("");
    setError("");

    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const text = String(form.get("body") || "");
    const tags = String(form.get("tags") || "").split(",").map((tag) => tag.trim()).filter(Boolean);
    let endpoint = "";
    let payload: Record<string, unknown> = {};

    if (activeTab === "ARTICLE") {
      endpoint = "articles";
      payload = {
        title: form.get("title"),
        excerpt: form.get("excerpt"),
        category: form.get("category"),
        format: form.get("format"),
        authorProfileId: form.get("authorProfileId") || undefined,
        content: toRichTextDocument(text),
        tags,
      };
    } else if (activeTab === "NEWS") {
      endpoint = "news";
      payload = {
        title: form.get("title"),
        excerpt: form.get("excerpt"),
        category: form.get("category"),
        authorProfileId: form.get("authorProfileId") || undefined,
        body: text,
        tags,
      };
    } else if (activeTab === "NEWSLETTER") {
      endpoint = "newsletters";
      payload = {
        title: form.get("title"),
        summary: form.get("summary"),
        category: form.get("category"),
        issueNumber: form.get("issueNumber") || null,
        issueDate: form.get("issueDate") || null,
        pdfUrl: form.get("pdfUrl") || null,
        content: toRichTextDocument(text),
      };
    } else {
      endpoint = "calls-for-papers";
      const deadline = String(form.get("submissionDeadline") || "");
      payload = {
        title: form.get("title"),
        summary: form.get("summary"),
        scope: form.get("scope"),
        submissionGuidelines: form.get("submissionGuidelines"),
        organizer: form.get("organizer"),
        category: form.get("category"),
        submissionDeadline: deadline ? new Date(deadline).toISOString() : undefined,
        submissionUrl: form.get("submissionUrl"),
        submissionEmail: form.get("submissionEmail"),
        tags,
      };
    }

    try {
      const created = await apiRequest(endpoint, { method: "POST", body: JSON.stringify(payload) });
      const attachment = form.get("attachment");
      if (activeTab === "ARTICLE" && attachment instanceof File && attachment.size > 0) {
        const upload = new FormData();
        upload.append("file", attachment);
        upload.append("type", String(form.get("assetType") || "SUPPORTING_DOCUMENT"));
        await apiRequest(`articles/${created.id}/assets`, { method: "POST", body: upload });
      }
      setMessage("Draft saved. You can review it below and submit it when ready.");
      formElement.reset();
      await loadWorkspace();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to save this draft.");
    } finally {
      setSaving(false);
    }
  }

  function openEdit(tab: PublicationTab, item: WorkspaceRecord) {
    setEditing({ tab, item });
    setError("");
    setMessage("");
  }

  async function handleUpdate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing || saving) return;
    const form = new FormData(event.currentTarget);
    const text = String(form.get("body") || "");
    const tags = String(form.get("tags") || "").split(",").map((tag) => tag.trim()).filter(Boolean);
    const title = String(form.get("title") || "");
    const category = String(form.get("category") || "");
    let endpoint = "";
    let payload: Record<string, unknown> = { title, category };

    if (editing.tab === "ARTICLE") {
      endpoint = `articles/${editing.item.id}`;
      payload = { ...payload, excerpt: form.get("excerpt"), format: form.get("format"), content: toRichTextDocument(text), tags };
    } else if (editing.tab === "NEWS") {
      endpoint = `news/${editing.item.id}`;
      payload = { ...payload, excerpt: form.get("excerpt"), body: text, tags };
    } else if (editing.tab === "NEWSLETTER") {
      endpoint = `newsletters/${editing.item.id}`;
      payload = { ...payload, summary: form.get("summary"), content: toRichTextDocument(text), issueNumber: form.get("issueNumber") || null, issueDate: form.get("issueDate") || null, pdfUrl: form.get("pdfUrl") || null };
    } else {
      endpoint = `calls-for-papers/${editing.item.id}`;
      const deadline = String(form.get("submissionDeadline") || "");
      payload = {
        ...payload,
        summary: form.get("summary"),
        scope: form.get("scope"),
        submissionGuidelines: form.get("submissionGuidelines"),
        organizer: form.get("organizer"),
        submissionDeadline: deadline ? new Date(deadline).toISOString() : undefined,
        submissionUrl: form.get("submissionUrl"),
        submissionEmail: form.get("submissionEmail"),
        tags,
      };
    }

    setSaving(true);
    setError("");
    setMessage("");
    try {
      await apiRequest(endpoint, { method: "PATCH", body: JSON.stringify(payload) });
      setEditing(null);
      setMessage("Draft changes saved.");
      await loadWorkspace();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to update this draft.");
    } finally {
      setSaving(false);
    }
  }

  async function submitForReview(tab: PublicationTab, id: string) {
    const paths: Record<PublicationTab, string> = {
      ARTICLE: `articles/${id}/submit`,
      NEWS: `news/${id}/submit`,
      NEWSLETTER: `newsletters/${id}/submit`,
      CALL_FOR_PAPERS: `calls-for-papers/${id}/submit`,
    };
    try {
      await apiRequest(paths[tab], { method: "POST", body: JSON.stringify({ message: "Submitted from the contributor workspace." }) });
      setMessage("Your work has been submitted to the editorial team.");
      await loadWorkspace();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to submit this item.");
    }
  }

  const currentItems =
    activeTab === "ARTICLE" ? workspace.articles :
    activeTab === "NEWS" ? workspace.news :
    activeTab === "NEWSLETTER" ? workspace.newsletters :
    workspace.callsForPapers;

  return (
    <main className="min-h-screen bg-[#f7f8fc] px-5 py-10 sm:px-8 sm:py-14">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.2em] text-indigo-700">Contributor workspace</p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">Your publications</h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600">Create drafts, manage your work and submit publications to the editorial team.</p>
          </div>
          <button type="button" onClick={() => void loadWorkspace()} className="inline-flex items-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:self-auto"><RefreshCw size={14} /> Refresh workspace</button>
        </div>

        {message && <p role="status" className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{message}</p>}
        {error && <p role="alert" className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

        <div className="mt-8 grid gap-7 lg:grid-cols-[minmax(0,1fr)_minmax(360px,.85fr)]">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
            <div className="flex items-center gap-2"><Plus size={18} className="text-indigo-800" /><h2 className="text-lg font-bold text-slate-950">Create a publication</h2></div>
            <div className="mt-5 flex flex-wrap gap-2">
              {tabs.map((tab) => <button key={tab.value} type="button" onClick={() => setActiveTab(tab.value)} className={`rounded-full px-3.5 py-2 text-xs font-semibold transition ${activeTab === tab.value ? "bg-indigo-900 text-white" : "border border-slate-200 text-slate-600 hover:border-indigo-200"}`}>{tab.label}</button>)}
            </div>

            <form className="mt-6 space-y-4" onSubmit={handleCreate}>
              <label className="block"><span className="mb-1.5 block text-xs font-semibold text-slate-700">Title</span><input name="title" required minLength={5} maxLength={180} className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100" placeholder="Publication title" /></label>

              {activeTab === "ARTICLE" || activeTab === "NEWS" ? (
                <label className="block"><span className="mb-1.5 block text-xs font-semibold text-slate-700">Excerpt</span><textarea name="excerpt" required minLength={20} maxLength={500} rows={3} className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100" placeholder="A concise summary for the publication cards" /></label>
              ) : (
                <label className="block"><span className="mb-1.5 block text-xs font-semibold text-slate-700">Summary</span><textarea name="summary" required minLength={20} maxLength={500} rows={3} className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100" placeholder="A concise summary" /></label>
              )}

              <label className="block"><span className="mb-1.5 block text-xs font-semibold text-slate-700">Category</span><input name="category" required maxLength={80} className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100" placeholder="e.g. Research, Campus, Industry" /></label>

              {activeTab === "ARTICLE" && (
                <label className="block"><span className="mb-1.5 block text-xs font-semibold text-slate-700">Publication format</span><select name="format" className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm"><option value="ARTICLE">Article</option><option value="CONTRIBUTOR_COLUMN">Contributor column</option></select></label>
              )}

              {(activeTab === "ARTICLE" || activeTab === "NEWS") && <label className="block"><span className="mb-1.5 block text-xs font-semibold text-slate-700">Author profile ID (editorial use only)</span><input name="authorProfileId" className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm" placeholder="Leave blank to use your own contributor profile" /></label>}

              {activeTab === "ARTICLE" && (
                <div className="grid gap-3 sm:grid-cols-[1fr_190px]">
                  <label className="block"><span className="mb-1.5 block text-xs font-semibold text-slate-700">Original PDF or DOCX (optional)</span><input name="attachment" type="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-xs file:mr-3 file:rounded-lg file:border-0 file:bg-indigo-50 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-indigo-800" /></label>
                  <label className="block"><span className="mb-1.5 block text-xs font-semibold text-slate-700">File purpose</span><select name="assetType" className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-xs"><option value="SUPPORTING_DOCUMENT">Supporting file</option><option value="MANUSCRIPT">Manuscript</option><option value="PDF_READING_COPY">PDF reading copy</option></select></label>
                </div>
              )}

              {activeTab === "NEWSLETTER" && <label className="block"><span className="mb-1.5 block text-xs font-semibold text-slate-700">Issue PDF URL (optional)</span><input name="pdfUrl" type="url" className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm" placeholder="https://" /></label>}

              {activeTab === "NEWSLETTER" && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block"><span className="mb-1.5 block text-xs font-semibold text-slate-700">Issue number</span><input name="issueNumber" type="number" min="1" className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm" /></label>
                  <label className="block"><span className="mb-1.5 block text-xs font-semibold text-slate-700">Issue date</span><input name="issueDate" type="date" className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm" /></label>
                </div>
              )}

              {activeTab === "CALL_FOR_PAPERS" && (
                <div className="space-y-4">
                  <label className="block"><span className="mb-1.5 block text-xs font-semibold text-slate-700">Organizer</span><input name="organizer" required className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm" /></label>
                  <label className="block"><span className="mb-1.5 block text-xs font-semibold text-slate-700">Research scope</span><textarea name="scope" required rows={3} className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm" /></label>
                  <label className="block"><span className="mb-1.5 block text-xs font-semibold text-slate-700">Submission guidelines</span><textarea name="submissionGuidelines" required rows={3} className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm" /></label>
                  <label className="block"><span className="mb-1.5 block text-xs font-semibold text-slate-700">Submission deadline</span><input name="submissionDeadline" type="datetime-local" required className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm" /></label>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block"><span className="mb-1.5 block text-xs font-semibold text-slate-700">Submission URL</span><input name="submissionUrl" type="url" className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm" placeholder="https://" /></label>
                    <label className="block"><span className="mb-1.5 block text-xs font-semibold text-slate-700">Submission email</span><input name="submissionEmail" type="email" className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm" placeholder="editor@example.org" /></label>
                  </div>
                </div>
              )}

              {(activeTab === "ARTICLE" || activeTab === "NEWS" || activeTab === "NEWSLETTER") && (
                <label className="block"><span className="mb-1.5 block text-xs font-semibold text-slate-700">{activeTab === "NEWS" ? "News body" : "Publication content"}</span><textarea name="body" required rows={9} className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm leading-6 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100" placeholder="Write your content. Separate paragraphs with a blank line." /></label>
              )}

              {(activeTab === "ARTICLE" || activeTab === "NEWS") && <label className="block"><span className="mb-1.5 block text-xs font-semibold text-slate-700">Tags (comma separated)</span><input name="tags" className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm" placeholder="engineering, research, energy" /></label>}

              <button type="submit" disabled={saving} className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-60">
                {saving ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />} Save draft
              </button>
            </form>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
            <div className="flex items-center justify-between gap-3"><div className="flex items-center gap-2"><Newspaper size={18} className="text-indigo-800" /><h2 className="text-lg font-bold text-slate-950">Your drafts and submissions</h2></div><span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">{currentItems.length}</span></div>
            <div className="mt-5 flex flex-wrap gap-2">
              {tabs.map((tab) => {
                const count = tab.value === "ARTICLE" ? workspace.articles.length : tab.value === "NEWS" ? workspace.news.length : tab.value === "NEWSLETTER" ? workspace.newsletters.length : workspace.callsForPapers.length;
                return <button key={tab.value} type="button" onClick={() => setActiveTab(tab.value)} className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold ${activeTab === tab.value ? "bg-indigo-50 text-indigo-800" : "text-slate-500 hover:bg-slate-50"}`}>{tab.label} ({count})</button>;
              })}
            </div>
            {editing && editing.tab === activeTab && (
              <form key={editing.item.id} onSubmit={handleUpdate} className="mt-5 space-y-3 rounded-xl border border-indigo-100 bg-indigo-50/50 p-4">
                <div className="flex items-center justify-between"><h3 className="text-sm font-bold text-slate-900">Edit draft</h3><button type="button" onClick={() => setEditing(null)} aria-label="Close editor" className="rounded-lg p-1.5 text-slate-500 hover:bg-white"><X size={15} /></button></div>
                <input name="title" required minLength={5} maxLength={180} defaultValue={editing.item.title} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm" aria-label="Title" />
                <input name="category" required defaultValue={editing.item.category || ""} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm" aria-label="Category" />
                {(editing.tab === "ARTICLE" || editing.tab === "NEWS") && <textarea name="excerpt" required minLength={20} maxLength={500} defaultValue={editing.item.excerpt || ""} rows={2} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm" aria-label="Excerpt" />}
                {(editing.tab === "NEWSLETTER" || editing.tab === "CALL_FOR_PAPERS") && <textarea name="summary" required minLength={20} maxLength={500} defaultValue={editing.item.summary || ""} rows={2} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm" aria-label="Summary" />}
                {editing.tab === "ARTICLE" && <select name="format" defaultValue={editing.item.format || "ARTICLE"} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm"><option value="ARTICLE">Article</option><option value="CONTRIBUTOR_COLUMN">Contributor column</option></select>}
                {(editing.tab === "ARTICLE" || editing.tab === "NEWS" || editing.tab === "NEWSLETTER") && <textarea name="body" required defaultValue={editing.tab === "NEWS" ? editing.item.body || "" : documentToText(editing.item.content)} rows={7} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm leading-6" aria-label="Publication body" />}
                {(editing.tab === "ARTICLE" || editing.tab === "NEWS") && <input name="tags" defaultValue={(editing.item.tags || []).join(", ")} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm" aria-label="Tags" />}
                {editing.tab === "NEWSLETTER" && <input name="pdfUrl" type="url" defaultValue={editing.item.pdfUrl || ""} placeholder="Issue PDF URL (optional)" className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm" aria-label="Issue PDF URL" />}
                {editing.tab === "NEWSLETTER" && <div className="grid gap-3 sm:grid-cols-2"><input name="issueNumber" type="number" min="1" defaultValue={editing.item.issueNumber || ""} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm" aria-label="Issue number" /><input name="issueDate" type="date" defaultValue={editing.item.issueDate?.slice(0, 10) || ""} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm" aria-label="Issue date" /></div>}
                {editing.tab === "CALL_FOR_PAPERS" && <div className="space-y-3"><input name="organizer" required defaultValue={editing.item.organizer || ""} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm" aria-label="Organizer" /><textarea name="scope" required defaultValue={editing.item.scope || ""} rows={2} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm" aria-label="Scope" /><textarea name="submissionGuidelines" required defaultValue={editing.item.submissionGuidelines || ""} rows={2} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm" aria-label="Submission guidelines" /><input name="submissionDeadline" type="datetime-local" required defaultValue={editing.item.submissionDeadline ? new Date(editing.item.submissionDeadline).toISOString().slice(0, 16) : ""} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm" aria-label="Submission deadline" /><div className="grid gap-3 sm:grid-cols-2"><input name="submissionUrl" type="url" defaultValue={editing.item.submissionUrl || ""} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm" aria-label="Submission URL" /><input name="submissionEmail" type="email" defaultValue={editing.item.submissionEmail || ""} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm" aria-label="Submission email" /></div><input name="tags" defaultValue={(editing.item.tags || []).join(", ")} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm" aria-label="Tags" /></div>}
                <div className="flex gap-2"><button type="submit" disabled={saving} className="rounded-lg bg-indigo-900 px-4 py-2.5 text-xs font-semibold text-white disabled:opacity-60">{saving ? "Saving…" : "Save changes"}</button><button type="button" onClick={() => setEditing(null)} className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-600">Cancel</button></div>
              </form>
            )}

            {loading ? (
              <div className="flex items-center gap-2 py-12 text-sm text-slate-500"><Loader2 size={16} className="animate-spin" /> Loading your workspace…</div>
            ) : currentItems.length ? (
              <div className="mt-5 space-y-3">
                {currentItems.map((item) => {
                  const status = statusOf(item);
                  const editable = ["DRAFT", "CHANGES_REQUESTED"].includes(status);
                  return (
                    <div key={item.id} className="rounded-xl border border-slate-200 p-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div><h3 className="font-semibold text-slate-900">{item.title}</h3><p className="mt-1 line-clamp-2 text-xs leading-5 text-slate-500">{item.excerpt || item.summary || item.slug}</p></div>
                        <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${status === "PUBLISHED" ? "bg-emerald-50 text-emerald-800" : status === "CHANGES_REQUESTED" ? "bg-amber-50 text-amber-800" : "bg-slate-100 text-slate-600"}`}>{status.replaceAll("_", " ")}</span>
                      </div>
                      {editable && <div className="mt-4 flex flex-wrap gap-2"><button type="button" onClick={() => openEdit(activeTab, item)} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"><Pencil size={13} /> Edit draft</button><button type="button" onClick={() => void submitForReview(activeTab, item.id)} className="inline-flex items-center gap-2 rounded-lg bg-indigo-900 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-800"><Send size={13} /> Submit for review</button></div>}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="mt-5 rounded-xl border border-dashed border-slate-300 px-5 py-10 text-center"><FileText className="mx-auto text-slate-300" size={25} /><p className="mt-3 text-sm font-semibold text-slate-700">No items in this collection</p><p className="mt-1 text-xs text-slate-500">Create your first draft using the form.</p></div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
