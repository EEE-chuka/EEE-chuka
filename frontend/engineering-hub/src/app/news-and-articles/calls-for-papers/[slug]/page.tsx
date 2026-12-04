import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarClock, ExternalLink, Mail } from "lucide-react";
import { PublicHeader } from "@/components/layout/public-header";
import { PublicFooter } from "@/components/layout/public-footer";
import { getPublishedCallForPapers } from "@/features/news/publication.data";

type PageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const call = await getPublishedCallForPapers(slug);
  return call
    ? { title: `${call.title} | Calls for Papers`, description: call.summary }
    : { title: "Call for Papers not found | Engineering Hub" };
}

async function CallForPapersDetailContent({ params }: PageProps) {
  const { slug } = await params;
  const call = await getPublishedCallForPapers(slug);
  if (!call) notFound();
  const deadline = new Date(call.submissionDeadline);
  const expired = !call.isOpen;

  return (
    <>
      <PublicHeader />
      <main className="min-h-screen bg-[#f7f8fc] px-5 py-10 sm:px-8 sm:py-16">
        <article className="mx-auto max-w-4xl">
          <Link href="/news-and-articles/calls-for-papers" className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-800 hover:text-indigo-950"><ArrowLeft size={16} /> All Calls for Papers</Link>
          <header className="mt-9 border-b border-slate-200 pb-7">
            <p className="text-xs font-bold uppercase tracking-[.2em] text-indigo-700">{call.category} · {call.organizer}</p>
            <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-950 sm:text-5xl">{call.title}</h1>
            <p className="mt-4 text-lg leading-8 text-slate-600">{call.summary}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <span className={`inline-flex items-center gap-2 rounded-full px-3 py-2 text-xs font-semibold ${expired ? "bg-slate-100 text-slate-600" : "bg-emerald-50 text-emerald-800"}`}><CalendarClock size={14} />Deadline: {new Intl.DateTimeFormat("en", { day: "numeric", month: "long", year: "numeric" }).format(deadline)}</span>
              <span className="inline-flex items-center rounded-full bg-white px-3 py-2 text-xs font-semibold text-slate-600 ring-1 ring-slate-200">Organized by {call.organizer}</span>
            </div>
          </header>
          <section className="mt-9 grid gap-7 md:grid-cols-[1fr_280px]">
            <div className="space-y-8">
              <div><h2 className="text-xl font-bold text-slate-950">Scope</h2><p className="mt-3 whitespace-pre-line text-sm leading-7 text-slate-700">{call.scope}</p></div>
              <div><h2 className="text-xl font-bold text-slate-950">Submission guidelines</h2><p className="mt-3 whitespace-pre-line text-sm leading-7 text-slate-700">{call.submissionGuidelines}</p></div>
              {call.tags.length > 0 && <div className="flex flex-wrap gap-2">{call.tags.map((tag) => <span key={tag} className="rounded-full bg-white px-3 py-1.5 text-xs text-slate-600 ring-1 ring-slate-200">{tag}</span>)}</div>}
            </div>
            <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-5">
              <h2 className="text-sm font-bold text-slate-950">Submit your work</h2>
              {expired ? (
                <p className="mt-3 text-sm leading-6 text-slate-500">The submission deadline has passed. Contact the organizer for any updates.</p>
              ) : (
                <>
                  {call.submissionUrl && <a href={call.submissionUrl} target="_blank" rel="noopener noreferrer" className="mt-4 flex items-center justify-center gap-2 rounded-xl bg-indigo-900 px-4 py-3 text-sm font-semibold text-white hover:bg-indigo-800"><ExternalLink size={15} /> Submission portal</a>}
                  {call.submissionEmail && <a href={`mailto:${call.submissionEmail}`} className="mt-3 flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-indigo-800 hover:bg-indigo-50"><Mail size={15} /> Email organizer</a>}
                </>
              )}
            </aside>
          </section>
        </article>
      </main>
      <PublicFooter />
    </>
  );
}

export default function CallForPapersDetailPage(props: PageProps) {
  return (
    <Suspense fallback={<div className="flex min-h-[60vh] items-center justify-center bg-[#f7f8fc] text-sm text-slate-500">Loading publication…</div>}>
      <CallForPapersDetailContent {...props} />
    </Suspense>
  );
}
