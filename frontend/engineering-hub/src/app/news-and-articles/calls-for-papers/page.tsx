import { Suspense } from "react";
import Link from "next/link";
import { ArrowRight, CalendarClock, FileText } from "lucide-react";
import { PublicHeader } from "@/components/layout/public-header";
import { PublicFooter } from "@/components/layout/public-footer";
import { getPublishedCallsForPapers } from "@/features/news/publication.data";

export const metadata = {
  title: "Calls for Papers | Engineering Hub",
  description: "Find research calls, conference opportunities and publication deadlines.",
};

async function CallsForPapersContent() {
  const calls = await getPublishedCallsForPapers();

  return (
    <>
      <PublicHeader />
      <main className="min-h-screen bg-[#f7f8fc]">
        <section className="bg-[#111936] px-5 py-16 text-white sm:px-8 sm:py-20">
          <div className="mx-auto max-w-7xl">
            <Link href="/news-and-articles" className="text-xs font-semibold text-indigo-200 hover:text-white">← News & Articles</Link>
            <div className="mt-8 flex items-center gap-3 text-indigo-200"><FileText size={20} /><span className="text-xs font-bold uppercase tracking-[.2em]">Research opportunities</span></div>
            <h1 className="mt-4 text-4xl font-bold tracking-tight sm:text-5xl">Calls for Papers</h1>
            <p className="mt-4 max-w-2xl text-base leading-7 text-slate-300">Discover conferences, journals and research opportunities, with clear scopes and submission deadlines.</p>
          </div>
        </section>
        <section className="mx-auto max-w-7xl px-5 py-12 sm:px-8">
          {calls.length ? (
            <div className="space-y-4">
              {calls.map((call) => {
                const deadline = new Date(call.submissionDeadline);
                const expired = !call.isOpen;
                return (
                  <Link key={call.id} href={`/news-and-articles/calls-for-papers/${call.slug}`} className="group grid gap-5 rounded-2xl border border-slate-200 bg-white p-6 transition hover:border-indigo-200 hover:shadow-lg md:grid-cols-[1fr_auto] md:items-center">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-[10px] font-bold uppercase tracking-[.16em] text-indigo-700"><span>{call.category}</span><span className="h-1 w-1 rounded-full bg-slate-300" /><span>{call.organizer}</span></div>
                      <h2 className="mt-2 text-xl font-bold text-slate-950 group-hover:text-indigo-800">{call.title}</h2>
                      <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">{call.summary}</p>
                    </div>
                    <div className="flex items-center justify-between gap-4 border-t border-slate-100 pt-4 md:block md:border-0 md:pt-0 md:text-right">
                      <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ${expired ? "bg-slate-100 text-slate-500" : "bg-emerald-50 text-emerald-800"}`}><CalendarClock size={14} />{expired ? "Deadline passed" : `Deadline ${new Intl.DateTimeFormat("en", { day: "numeric", month: "short", year: "numeric" }).format(deadline)}`}</span>
                      <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-indigo-800">View details <ArrowRight size={14} /></span>
                    </div>
                  </Link>
                );
              })}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
              <FileText className="mx-auto text-slate-300" size={30} />
              <h2 className="mt-4 text-lg font-bold text-slate-900">No calls are published yet</h2>
              <p className="mt-2 text-sm text-slate-500">New research opportunities will appear here.</p>
            </div>
          )}
        </section>
      </main>
      <PublicFooter />
    </>
  );
}

export default function CallsForPapersPage() {
  return (
    <Suspense fallback={<div className="flex min-h-[60vh] items-center justify-center bg-[#f7f8fc] text-sm text-slate-500">Loading publication archive…</div>}>
      <CallsForPapersContent />
    </Suspense>
  );
}
