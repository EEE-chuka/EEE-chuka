import { Suspense } from "react";
import Link from "next/link";
import { ArrowRight, CalendarDays, Mail, Newspaper } from "lucide-react";
import { PublicHeader } from "@/components/layout/public-header";
import { PublicFooter } from "@/components/layout/public-footer";
import { getPublishedNewsletterIssues } from "@/features/news/publication.data";

export const metadata = {
  title: "Engineering Newsletters | Engineering Hub",
  description: "Browse published Engineering Hub newsletter issues.",
};

async function NewsletterArchiveContent() {
  const issues = await getPublishedNewsletterIssues();

  return (
    <>
      <PublicHeader />
      <main className="min-h-screen bg-[#f7f8fc]">
        <section className="bg-[#111936] px-5 py-16 text-white sm:px-8 sm:py-20">
          <div className="mx-auto max-w-7xl">
            <Link href="/news-and-articles" className="text-xs font-semibold text-indigo-200 hover:text-white">← News & Articles</Link>
            <div className="mt-8 flex items-center gap-3 text-indigo-200"><Mail size={20} /><span className="text-xs font-bold uppercase tracking-[.2em]">Recurring editions</span></div>
            <h1 className="mt-4 text-4xl font-bold tracking-tight sm:text-5xl">Engineering newsletters</h1>
            <p className="mt-4 max-w-2xl text-base leading-7 text-slate-300">A permanent archive of curated updates, engineering perspectives and community developments.</p>
          </div>
        </section>
        <section className="mx-auto max-w-7xl px-5 py-12 sm:px-8">
          {issues.length ? (
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {issues.map((issue) => (
                <Link key={issue.id} href={`/news-and-articles/newsletters/${issue.slug}`} className="group rounded-2xl border border-slate-200 bg-white p-6 transition hover:-translate-y-1 hover:border-indigo-200 hover:shadow-lg">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-800"><Newspaper size={22} /></div>
                  <p className="mt-5 text-[10px] font-bold uppercase tracking-[.18em] text-indigo-700">{issue.category}{issue.issueNumber ? ` · Issue ${issue.issueNumber}` : ""}</p>
                  <h2 className="mt-2 text-xl font-bold text-slate-950 group-hover:text-indigo-800">{issue.title}</h2>
                  <p className="mt-3 line-clamp-3 text-sm leading-6 text-slate-600">{issue.summary}</p>
                  <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-2"><CalendarDays size={14} />{issue.issueDate ? new Intl.DateTimeFormat("en", { month: "short", year: "numeric" }).format(new Date(issue.issueDate)) : "Published edition"}</span>
                    <span className="inline-flex items-center gap-1 font-semibold text-indigo-800">Read issue <ArrowRight size={14} /></span>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
              <Mail className="mx-auto text-slate-300" size={30} />
              <h2 className="mt-4 text-lg font-bold text-slate-900">No newsletter issues published yet</h2>
              <p className="mt-2 text-sm text-slate-500">Published editions will be archived here.</p>
            </div>
          )}
        </section>
      </main>
      <PublicFooter />
    </>
  );
}

export default function NewsletterArchivePage() {
  return (
    <Suspense fallback={<div className="flex min-h-[60vh] items-center justify-center bg-[#f7f8fc] text-sm text-slate-500">Loading publication archive…</div>}>
      <NewsletterArchiveContent />
    </Suspense>
  );
}
