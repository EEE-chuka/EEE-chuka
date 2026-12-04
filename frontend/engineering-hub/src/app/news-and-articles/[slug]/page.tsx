import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, CalendarDays, Download, UserRound } from "lucide-react";
import { PublicHeader } from "@/components/layout/public-header";
import { PublicFooter } from "@/components/layout/public-footer";
import { getPublishedEditorialItem } from "@/features/news/publication.data";
import { PublicationRichText } from "@/features/news/components/publication-rich-text";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const item = await getPublishedEditorialItem(slug);
  if (!item) return { title: "Story not found | Engineering Hub" };
  return {
    title: `${item.title} | Engineering Hub`,
    description: item.excerpt,
  };
}

async function PublicationDetailContent({ params }: PageProps) {
  const { slug } = await params;
  const item = await getPublishedEditorialItem(slug);
  if (!item) notFound();

  const isNews = item.sourceType === "NEWS";
  const authorName = isNews ? item.authorName : item.authorProfile?.displayName || "Engineering Hub Editorial";
  const paragraphs = isNews
    ? item.body.split(/\r?\n/).map((paragraph) => paragraph.trim()).filter(Boolean)
    : [];

  return (
    <>
      <PublicHeader />
      <main className="min-h-screen bg-[#f7f8fc]">
        <article className="mx-auto max-w-4xl px-5 py-10 sm:px-8 sm:py-16">
          <Link href="/news-and-articles" className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-800 transition hover:text-indigo-950">
            <ArrowLeft size={16} /> Back to News & Articles
          </Link>
          <header className="mt-9">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex rounded-full bg-indigo-50 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[.18em] text-indigo-800">{item.category}</span>
              {!isNews && item.format === "CONTRIBUTOR_COLUMN" && (
                <span className="inline-flex rounded-full bg-amber-50 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[.18em] text-amber-800">Contributor column</span>
              )}
              {!isNews && item.series && (
                <Link href={`/news-and-articles/series/${item.series.slug}`} className="text-xs font-semibold text-indigo-800 hover:underline">{item.series.title}</Link>
              )}
            </div>
            <h1 className="mt-5 text-3xl font-bold leading-tight tracking-tight text-slate-950 sm:text-5xl">{item.title}</h1>
            <p className="mt-5 text-lg leading-8 text-slate-600">{item.excerpt}</p>
            <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3 border-y border-slate-200 py-4 text-xs text-slate-500">
              <span className="inline-flex items-center gap-2"><UserRound size={15} /> {!isNews && item.authorProfile ? <Link href={`/news-and-articles/contributors/${item.authorProfile.slug}`} className="font-semibold text-indigo-800 hover:underline">{authorName}</Link> : authorName}</span>
              <span className="inline-flex items-center gap-2"><CalendarDays size={15} /> {item.publishedAt ? new Intl.DateTimeFormat("en", { day: "numeric", month: "long", year: "numeric" }).format(new Date(item.publishedAt)) : "Recently published"}</span>
            </div>
          </header>
          {item.coverImageUrl && (
            <div className="mt-9 aspect-[16/9] overflow-hidden rounded-2xl bg-slate-200">
              <div role="img" aria-label={item.title} className="h-full w-full bg-cover bg-center" style={{ backgroundImage: `url("${item.coverImageUrl}")` }} />
            </div>
          )}
          <div className="mx-auto mt-10 max-w-3xl">
            {isNews ? (
              <div className="space-y-6 text-base leading-8 text-slate-700">
                {paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
              </div>
            ) : (
              <PublicationRichText content={item.content} />
            )}
            {!isNews && item.assets.length > 0 && (
              <section className="mt-12 rounded-2xl border border-slate-200 bg-white p-6">
                <h2 className="text-sm font-bold text-slate-950">Reading copies and documents</h2>
                <ul className="mt-4 space-y-3">
                  {item.assets.map((asset) => (
                    <li key={asset.id} className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-slate-800">{asset.fileName}</p>
                        <p className="text-xs text-slate-500">{(asset.fileSize / 1024 / 1024).toFixed(2)} MB · {asset.mimeType}</p>
                      </div>
                      <a href={asset.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-indigo-800 hover:bg-indigo-50">
                        <Download size={14} /> Open PDF <ArrowUpRight size={13} />
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {item.tags.length > 0 && (
              <div className="mt-12 flex flex-wrap gap-2 border-t border-slate-200 pt-6">
                {item.tags.map((tag) => <span key={tag} className="rounded-full bg-white px-3 py-1.5 text-xs font-medium text-slate-600 ring-1 ring-slate-200">{tag}</span>)}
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

export default function PublicationDetailRoute(props: PageProps) {
  return (
    <Suspense fallback={<div className="flex min-h-[60vh] items-center justify-center bg-[#f7f8fc] text-sm text-slate-500">Loading publication…</div>}>
      <PublicationDetailContent {...props} />
    </Suspense>
  );
}
