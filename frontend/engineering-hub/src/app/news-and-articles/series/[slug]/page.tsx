import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, BookOpen } from "lucide-react";
import { PublicHeader } from "@/components/layout/public-header";
import { PublicFooter } from "@/components/layout/public-footer";
import { getPublicSeries } from "@/features/news/publication.data";

type PageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const series = await getPublicSeries(slug);
  return series
    ? { title: `${series.title} | Engineering Hub`, description: series.description || "A publication series from Engineering Hub." }
    : { title: "Series not found | Engineering Hub" };
}

async function PublicationSeriesContent({ params }: PageProps) {
  const { slug } = await params;
  const series = await getPublicSeries(slug);
  if (!series) notFound();

  return (
    <>
      <PublicHeader />
      <main className="min-h-screen bg-[#f7f8fc]">
        <section className="bg-[#111936] px-5 py-16 text-white sm:px-8">
          <div className="mx-auto max-w-7xl">
            <Link href="/news-and-articles" className="inline-flex items-center gap-2 text-xs font-semibold text-indigo-200 hover:text-white"><ArrowLeft size={14} /> News & Articles</Link>
            <div className="mt-8 flex h-12 w-12 items-center justify-center rounded-xl bg-white/10 text-indigo-200"><BookOpen size={23} /></div>
            <p className="mt-6 text-xs font-bold uppercase tracking-[.2em] text-indigo-200">Publication series</p>
            <h1 className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl">{series.title}</h1>
            {series.description && <p className="mt-4 max-w-2xl text-base leading-7 text-slate-300">{series.description}</p>}
          </div>
        </section>
        <section className="mx-auto max-w-7xl px-5 py-12 sm:px-8">
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {series.articles.map((article) => (
              <Link key={article.id} href={`/news-and-articles/${article.slug}`} className="rounded-2xl border border-slate-200 bg-white p-6 transition hover:-translate-y-1 hover:border-indigo-200 hover:shadow-lg">
                <p className="text-[10px] font-bold uppercase tracking-[.18em] text-indigo-700">{article.category}</p>
                <h2 className="mt-3 text-xl font-bold text-slate-950">{article.title}</h2>
                <p className="mt-3 line-clamp-3 text-sm leading-6 text-slate-600">{article.excerpt}</p>
                <span className="mt-6 inline-flex items-center gap-2 text-xs font-semibold text-indigo-800">Read story <ArrowRight size={14} /></span>
              </Link>
            ))}
          </div>
        </section>
      </main>
      <PublicFooter />
    </>
  );
}

export default function PublicationSeriesPage(props: PageProps) {
  return (
    <Suspense fallback={<div className="flex min-h-[60vh] items-center justify-center bg-[#f7f8fc] text-sm text-slate-500">Loading publication…</div>}>
      <PublicationSeriesContent {...props} />
    </Suspense>
  );
}
