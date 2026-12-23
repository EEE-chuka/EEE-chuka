import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, UserRound } from "lucide-react";
import { PublicHeader } from "@/components/layout/public-header";
import { PublicFooter } from "@/components/layout/public-footer";
import { getPublicContributor } from "@/features/news/publication.data";

type PageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const contributor = await getPublicContributor(slug);
  return contributor
    ? { title: `${contributor.displayName} | Engineering Hub Contributors`, description: contributor.bio || "Contributor profile from Engineering Hub." }
    : { title: "Contributor not found | Engineering Hub" };
}

async function ContributorProfileContent({ params }: PageProps) {
  const { slug } = await params;
  const contributor = await getPublicContributor(slug);
  if (!contributor) notFound();

  const works = [
    ...contributor.articles.map((item) => ({ ...item, type: item.format === "CONTRIBUTOR_COLUMN" ? "Contributor column" : "Article" })),
    ...contributor.news.map((item) => ({ ...item, type: "News" })),
  ].sort((a, b) => new Date(b.publishedAt || 0).getTime() - new Date(a.publishedAt || 0).getTime());

  return (
    <>
      <PublicHeader />
      <main className="min-h-screen bg-[#f7f8fc]">
        <section className="bg-[#111936] px-5 py-16 text-white sm:px-8">
          <div className="mx-auto max-w-5xl">
            <Link href="/news-and-articles" className="inline-flex items-center gap-2 text-xs font-semibold text-indigo-200 hover:text-white"><ArrowLeft size={14} /> News & Articles</Link>
            <div className="mt-8 flex flex-col gap-5 sm:flex-row sm:items-center">
              {contributor.avatarUrl ? (
                <div role="img" aria-label={contributor.displayName} className="h-20 w-20 rounded-2xl bg-cover bg-center" style={{ backgroundImage: `url("${contributor.avatarUrl}")` }} />
              ) : (
                <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-white/10 text-indigo-200"><UserRound size={34} /></div>
              )}
              <div>
                <p className="text-xs font-bold uppercase tracking-[.2em] text-indigo-200">Engineering Hub contributor</p>
                <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">{contributor.displayName}</h1>
              </div>
            </div>
            {contributor.bio && <p className="mt-6 max-w-3xl text-base leading-7 text-slate-300">{contributor.bio}</p>}
            {contributor.expertise.length > 0 && <div className="mt-5 flex flex-wrap gap-2">{contributor.expertise.map((item) => <span key={item} className="rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs text-indigo-100">{item}</span>)}</div>}
          </div>
        </section>
        <section className="mx-auto max-w-5xl px-5 py-12 sm:px-8">
          <h2 className="text-2xl font-bold text-slate-950">Published work</h2>
          {works.length ? (
            <div className="mt-6 space-y-3">
              {works.map((item) => (
                <Link key={item.id} href={`/news-and-articles/${item.slug}`} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-indigo-200 hover:shadow-md">
                  <div><p className="text-[10px] font-bold uppercase tracking-[.16em] text-indigo-700">{item.type} · {item.category}</p><h3 className="mt-2 text-lg font-bold text-slate-950">{item.title}</h3><p className="mt-1 text-sm text-slate-600">{item.excerpt}</p></div>
                  <ArrowRight size={18} className="text-indigo-800" />
                </Link>
              ))}
            </div>
          ) : <p className="mt-5 rounded-xl border border-dashed border-slate-300 bg-white p-8 text-sm text-slate-500">No published work yet.</p>}
        </section>
      </main>
      <PublicFooter />
    </>
  );
}

export default function ContributorProfilePage(props: PageProps) {
  return (
    <Suspense fallback={<div className="flex min-h-[60vh] items-center justify-center bg-[#f7f8fc] text-sm text-slate-500">Loading publication…</div>}>
      <ContributorProfileContent {...props} />
    </Suspense>
  );
}
