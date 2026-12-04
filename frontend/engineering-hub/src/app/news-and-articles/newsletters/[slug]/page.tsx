import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Download, CalendarDays } from "lucide-react";
import { PublicHeader } from "@/components/layout/public-header";
import { PublicFooter } from "@/components/layout/public-footer";
import { PublicationRichText } from "@/features/news/components/publication-rich-text";
import { getPublishedNewsletterIssue } from "@/features/news/publication.data";

type PageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const issue = await getPublishedNewsletterIssue(slug);
  return issue
    ? { title: `${issue.title} | Engineering Hub Newsletter`, description: issue.summary }
    : { title: "Newsletter issue not found | Engineering Hub" };
}

async function NewsletterIssueContent({ params }: PageProps) {
  const { slug } = await params;
  const issue = await getPublishedNewsletterIssue(slug);
  if (!issue) notFound();

  return (
    <>
      <PublicHeader />
      <main className="min-h-screen bg-[#f7f8fc] px-5 py-10 sm:px-8 sm:py-16">
        <article className="mx-auto max-w-4xl">
          <Link href="/news-and-articles/newsletters" className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-800 hover:text-indigo-950"><ArrowLeft size={16} /> Newsletter archive</Link>
          <header className="mt-9 border-b border-slate-200 pb-7">
            <p className="text-xs font-bold uppercase tracking-[.2em] text-indigo-700">{issue.category}{issue.issueNumber ? ` · Issue ${issue.issueNumber}` : ""}</p>
            <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-950 sm:text-5xl">{issue.title}</h1>
            <p className="mt-4 text-lg leading-8 text-slate-600">{issue.summary}</p>
            {issue.issueDate && <p className="mt-5 inline-flex items-center gap-2 text-xs text-slate-500"><CalendarDays size={14} />{new Intl.DateTimeFormat("en", { day: "numeric", month: "long", year: "numeric" }).format(new Date(issue.issueDate))}</p>}
          </header>
          {issue.pdfUrl && (
            <a href={issue.pdfUrl} target="_blank" rel="noopener noreferrer" className="mt-7 inline-flex items-center gap-2 rounded-xl bg-indigo-900 px-4 py-3 text-sm font-semibold text-white hover:bg-indigo-800"><Download size={16} /> Download issue PDF</a>
          )}
          <div className="mt-10 max-w-3xl">
            <PublicationRichText content={issue.content} />
          </div>
        </article>
      </main>
      <PublicFooter />
    </>
  );
}

export default function NewsletterIssuePage(props: PageProps) {
  return (
    <Suspense fallback={<div className="flex min-h-[60vh] items-center justify-center bg-[#f7f8fc] text-sm text-slate-500">Loading publication…</div>}>
      <NewsletterIssueContent {...props} />
    </Suspense>
  );
}
