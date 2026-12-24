import Link from "next/link";
import { ArrowRight, ArrowUpRight, BookOpen, CalendarDays, Newspaper } from "lucide-react";
import type { EditorialFeedItem } from "@/features/news/types/publication.types";

function formatDate(value: string | null) {
  if (!value) return "Recently published";

  return new Intl.DateTimeFormat("en-KE", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Africa/Nairobi",
  }).format(new Date(value));
}

export function LatestNewsSection({
  articles,
}: {
  articles: EditorialFeedItem[];
}) {
  return (
    <section id="latest-news" className="relative overflow-hidden bg-white py-20 md:py-28">
      <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-[#6C7EEA]/10 blur-3xl" />
      <div className="relative mx-auto max-w-7xl px-6">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <p className="text-sm font-bold uppercase tracking-[0.22em] text-[#6C7EEA]">News & Articles</p>
            <h2 className="mt-4 text-4xl font-bold tracking-tight text-[#172033] md:text-5xl">
              Engineering updates
              <br />
              <span className="text-[#6C7EEA]">and ideas worth sharing.</span>
            </h2>
            <p className="mt-5 text-base leading-7 text-slate-600 md:text-lg md:leading-8">
              Follow developments across our community, explore engineering perspectives and discover research opportunities.
            </p>
          </div>
          <Link href="/news-and-articles" className="inline-flex w-fit items-center gap-2 rounded-xl bg-[#292469] px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#201d55]">
            Visit publication hub <ArrowUpRight size={16} />
          </Link>
        </div>

        {articles.length > 0 ? (
          <div className="mt-14 grid gap-5 md:grid-cols-3">
            {articles.map((article) => (
              <Link
                key={article.id}
                href={`/news-and-articles/${article.slug}`}
                className="group overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:-translate-y-1 hover:border-indigo-200 hover:shadow-lg motion-reduce:transform-none motion-reduce:transition-none"
              >
                <div
                  className="relative flex aspect-[16/9] items-end bg-gradient-to-br from-[#172033] to-[#292469] bg-cover bg-center p-5"
                  style={
                    article.coverImageUrl
                      ? {
                          backgroundImage: `linear-gradient(0deg,rgba(7,16,31,.6),rgba(7,16,31,.05)),url("${article.coverImageUrl}")`,
                        }
                      : undefined
                  }
                >
                  <span className="rounded-full bg-white/90 px-3 py-1.5 text-xs font-semibold text-[#292469]">
                    {article.sourceType === "NEWS" ? "News" : article.format === "CONTRIBUTOR_COLUMN" ? "Contributor column" : "Article"}
                  </span>
                </div>
                <div className="p-6">
                  <p className="flex items-center gap-2 text-xs text-slate-500">
                    <CalendarDays size={14} aria-hidden="true" />
                    {formatDate(article.publishedAt)}
                  </p>
                  <h3 className="mt-3 text-lg font-bold leading-snug text-[#172033] transition-colors group-hover:text-[#292469]">
                    {article.title}
                  </h3>
                  <p className="mt-2 line-clamp-3 text-sm leading-6 text-slate-600">
                    {article.excerpt}
                  </p>
                  <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#292469]">
                    Read story <ArrowRight size={15} />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="mt-14 rounded-2xl border border-slate-200 bg-[#F8FAFD] px-6 py-12 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#EEF0FF] text-[#29258F]">
              <Newspaper size={23} aria-hidden="true" />
            </div>
            <h3 className="mt-5 text-lg font-bold text-[#172033]">More stories are on the way</h3>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-600">
              Published news and engineering articles will appear here as they become available.
            </p>
          </div>
        )}

        <div className="mt-8 flex justify-center">
          <Link href="/news-and-articles" className="inline-flex items-center gap-2 text-sm font-semibold text-[#292469] hover:text-[#6C7EEA]">
            Explore all news and articles <ArrowUpRight size={16} />
          </Link>
        </div>
      </div>
    </section>
  );
}
