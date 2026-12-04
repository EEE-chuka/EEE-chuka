import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarDays, Clock3, UserRound } from "lucide-react";
import { PublicHeader } from "@/components/layout/public-header";
import { PublicFooter } from "@/components/layout/public-footer";
import { getPublishedNewsArticle } from "@/features/news/news.data";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const article = await getPublishedNewsArticle(slug);
  if (!article) return { title: "Story not found | Engineering Hub" };
  return {
    title: `${article.title} | Engineering Hub`,
    description: article.excerpt,
  };
}

export default async function NewsArticleRoute({ params }: PageProps) {
  const { slug } = await params;
  const article = await getPublishedNewsArticle(slug);
  if (!article) notFound();

  const paragraphs = article.body.split(/\r?\n/).map((paragraph) => paragraph.trim()).filter(Boolean);

  return (
    <>
      <PublicHeader />
      <main className="min-h-screen bg-[#f7f8fc]">
        <article className="mx-auto max-w-4xl px-5 py-10 sm:px-8 sm:py-16">
          <Link href="/news-and-articles" className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-800 transition hover:text-indigo-950">
            <ArrowLeft size={16} /> Back to News & Articles
          </Link>
          <header className="mt-9">
            <span className="inline-flex rounded-full bg-indigo-50 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[.18em] text-indigo-800">{article.category}</span>
            <h1 className="mt-5 text-3xl font-bold leading-tight tracking-tight text-slate-950 sm:text-5xl">{article.title}</h1>
            <p className="mt-5 text-lg leading-8 text-slate-600">{article.excerpt}</p>
            <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3 border-y border-slate-200 py-4 text-xs text-slate-500">
              <span className="inline-flex items-center gap-2"><UserRound size={15} /> {article.authorName || "Engineering Hub Editorial"}</span>
              <span className="inline-flex items-center gap-2"><CalendarDays size={15} /> {article.publishedAt ? new Intl.DateTimeFormat("en", { day: "numeric", month: "long", year: "numeric" }).format(new Date(article.publishedAt)) : "Recently published"}</span>
              <span className="inline-flex items-center gap-2"><Clock3 size={15} /> Engineering Hub</span>
            </div>
          </header>
          {article.coverImageUrl && (
            <div className="mt-9 aspect-[16/9] overflow-hidden rounded-2xl bg-slate-200">
              {/* The URL is supplied by the existing News publication record. */}
              <div role="img" aria-label={article.title} className="h-full w-full bg-cover bg-center" style={{ backgroundImage: `url("${article.coverImageUrl}")` }} />
            </div>
          )}
          <div className="mx-auto mt-10 max-w-3xl">
            <div className="space-y-6 text-base leading-8 text-slate-700">
              {paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
            </div>
            {article.tags.length > 0 && (
              <div className="mt-12 flex flex-wrap gap-2 border-t border-slate-200 pt-6">
                {article.tags.map((tag) => <span key={tag} className="rounded-full bg-white px-3 py-1.5 text-xs font-medium text-slate-600 ring-1 ring-slate-200">{tag}</span>)}
              </div>
            )}
            <div className="mt-12 rounded-2xl bg-white p-6 ring-1 ring-slate-200">
              <p className="text-sm font-semibold text-slate-900">Continue exploring</p>
              <p className="mt-1 text-sm text-slate-600">Discover more updates and perspectives from the Engineering Hub community.</p>
              <Link href="/news-and-articles" className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-indigo-800 hover:text-indigo-950">Explore more stories <ArrowLeft className="rotate-180" size={15} /></Link>
            </div>
          </div>
        </article>
      </main>
      <PublicFooter />
    </>
  );
}
