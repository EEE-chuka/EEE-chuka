"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  FileText,
  Mail,
  Newspaper,
  Search,
  Sparkles,
  UserRound,
} from "lucide-react";
import type { EditorialFeedItem } from "./types/publication.types";

const sections = [
  { label: "All updates", value: "all" },
  { label: "Campus", value: "Campus" },
  { label: "Industry", value: "Industry" },
  { label: "Research", value: "Research" },
  { label: "Opportunities", value: "Opportunities" },
];

function formatDate(value: string | null) {
  if (!value) return "Recently published";
  return new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}

function EditorialCard({ article }: { article: EditorialFeedItem }) {
  return (
    <Link
      href={`/news-and-articles/${article.slug}`}
      className="group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition duration-300 hover:-translate-y-1 hover:border-indigo-200 hover:shadow-xl hover:shadow-slate-200/60"
    >
      <div
        className="relative aspect-[16/9] overflow-hidden bg-gradient-to-br from-slate-800 via-indigo-950 to-slate-900"
        style={article.coverImageUrl ? { backgroundImage: `linear-gradient(180deg, transparent 45%, rgba(15,23,42,.35)), url("${article.coverImageUrl}")`, backgroundSize: "cover", backgroundPosition: "center" } : undefined}
      >
        {!article.coverImageUrl && (
          <div className="absolute inset-0 flex items-center justify-center text-white/20">
            <Newspaper size={54} strokeWidth={1} />
          </div>
        )}
        <span className="absolute left-4 top-4 rounded-full border border-white/20 bg-slate-950/45 px-3 py-1 text-[11px] font-semibold uppercase tracking-[.14em] text-white backdrop-blur">
          {article.format === "CONTRIBUTOR_COLUMN" ? "Contributor column" : article.sourceType === "NEWS" ? "News" : article.category}
        </span>
        <span className="absolute bottom-4 right-4 rounded-full bg-white/95 px-3 py-1.5 text-xs font-semibold text-slate-700">
          Read story <ArrowUpRight className="ml-1 inline" size={13} />
        </span>
      </div>
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <CalendarDays size={14} />
          {formatDate(article.publishedAt)}
        </div>
        <h3 className="mt-3 text-xl font-bold leading-snug tracking-tight text-slate-900 transition-colors group-hover:text-indigo-800">
          {article.title}
        </h3>
        <p className="mt-3 line-clamp-3 flex-1 text-sm leading-6 text-slate-600">
          {article.excerpt}
        </p>
        <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
          <span className="text-xs font-medium text-slate-500">
            {article.authorName || "Engineering Hub Editorial"}
          </span>
          <span className="inline-flex items-center gap-1 text-sm font-semibold text-indigo-800">
            Read <ArrowRight size={15} />
          </span>
        </div>
      </div>
    </Link>
  );
}

function CollectionCard({
  icon: Icon,
  href,
  eyebrow,
  title,
  description,
}: {
  icon: typeof BookOpen;
  href: string;
  eyebrow: string;
  title: string;
  description: string;
}) {
  return (
    <Link href={href} className="group block rounded-2xl border border-slate-200 bg-white p-6 transition hover:-translate-y-1 hover:border-indigo-200 hover:shadow-lg">
      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-800">
        <Icon size={21} />
      </div>
      <p className="mt-5 text-[10px] font-bold uppercase tracking-[.2em] text-indigo-700">{eyebrow}</p>
      <h3 className="mt-2 text-lg font-bold text-slate-900">{title}</h3>
      <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p>
      <span className="mt-5 inline-flex items-center gap-2 text-xs font-semibold text-indigo-800">
        Explore collection <ArrowUpRight size={14} className="transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
      </span>
    </Link>
  );
}

export function NewsAndArticlesPage({ articles, initialFormat = "all" }: { articles: EditorialFeedItem[]; initialFormat?: string }) {
  const [activeCategory, setActiveCategory] = useState("all");
  const [query, setQuery] = useState("");
  const [activeFormat, setActiveFormat] = useState(initialFormat);

  const categories = useMemo(() => {
    const available = new Set(articles.map((article) => article.category).filter(Boolean));
    return [
      ...sections.slice(0, 1),
      ...sections.slice(1).filter((section) => available.has(section.value)),
      ...[...available].filter((category) => !sections.some((section) => section.value === category)).map((category) => ({ label: category, value: category })),
    ];
  }, [articles]);

  const filteredArticles = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return articles.filter((article) => {
      const matchesCategory = activeCategory === "all" || article.category === activeCategory;
      const matchesFormat = activeFormat === "all" || (activeFormat === "NEWS" && article.sourceType === "NEWS") || (activeFormat === "ARTICLE" && article.sourceType === "ARTICLE" && article.format !== "CONTRIBUTOR_COLUMN") || (activeFormat === "CONTRIBUTOR_COLUMN" && article.format === "CONTRIBUTOR_COLUMN");
      const matchesQuery = !normalizedQuery || [article.title, article.excerpt, article.category, article.authorName, ...article.tags].some((value) => value?.toLowerCase().includes(normalizedQuery));
      return matchesCategory && matchesFormat && matchesQuery;
    });
  }, [activeCategory, activeFormat, articles, query]);

  const featured = articles[0];
  // Keep the hero story out of the grid only in the unfiltered default view.
  // When a reader searches or selects a category, every matching story must remain visible.
  const isDefaultView = activeCategory === "all" && activeFormat === "all" && query.trim() === "";
  const remaining = isDefaultView
    ? filteredArticles.filter((article) => article.id !== featured?.id)
    : filteredArticles;

  return (
    <main className="min-h-screen bg-[#f7f8fc] text-slate-900">
      <section className="relative isolate overflow-hidden bg-[#111936] text-white">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_80%_15%,rgba(104,118,238,.34),transparent_34%),radial-gradient(circle_at_5%_90%,rgba(29,78,216,.22),transparent_32%)]" />
        <div className="mx-auto max-w-7xl px-5 pb-16 pt-14 sm:px-8 sm:pb-20 sm:pt-20 lg:px-10">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[.2em] text-indigo-200">
              <Sparkles size={13} /> Engineering Hub · Knowledge
            </div>
            <h1 className="mt-7 text-4xl font-bold leading-[1.08] tracking-tight sm:text-6xl">
              Ideas, insight &<br />
              <span className="text-indigo-300">engineering progress.</span>
            </h1>
            <p className="mt-6 max-w-2xl text-base leading-7 text-slate-300 sm:text-lg sm:leading-8">
              Discover the latest from our engineering community, explore thoughtful perspectives and stay connected to the research shaping our world.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="#latest" className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-[#172044] transition hover:bg-indigo-100">
                Explore latest stories <ArrowRight size={16} />
              </a>
              <a href="#collections" className="inline-flex items-center gap-2 rounded-xl border border-white/20 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10">
                Explore publications
              </a>
            </div>
          </div>
          <div className="mt-12 grid grid-cols-2 gap-3 border-t border-white/10 pt-6 sm:grid-cols-4">
            {[
              { value: "NEWS", label: "Campus & industry" },
              { value: "IDEAS", label: "Articles & perspectives" },
              { value: "RESEARCH", label: "Calls & discoveries" },
              { value: "EDITION", label: "Weekly publications" },
            ].map((item) => (
              <div key={item.value}>
                <p className="text-xs font-bold tracking-[.16em] text-indigo-200">{item.value}</p>
                <p className="mt-1 text-xs text-slate-400">{item.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-12 sm:px-8 lg:px-10">
        {featured ? (
          <div className="grid overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-slate-200 lg:grid-cols-[1.1fr_.9fr]">
            <div
              className="relative min-h-[260px] bg-gradient-to-br from-indigo-950 via-slate-800 to-slate-900 bg-cover bg-center lg:min-h-[390px]"
              style={featured.coverImageUrl ? { backgroundImage: `linear-gradient(0deg,rgba(15,23,42,.1),rgba(15,23,42,.1)),url("${featured.coverImageUrl}")` } : undefined}
            >
              {!featured.coverImageUrl && <div className="absolute inset-0 flex items-center justify-center text-white/20"><BookOpen size={84} strokeWidth={1} /></div>}
              <span className="absolute left-6 top-6 rounded-full bg-white/95 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[.18em] text-indigo-900">Latest story</span>
            </div>
            <div className="flex flex-col justify-center p-7 sm:p-10 lg:p-12">
              <p className="text-xs font-bold uppercase tracking-[.2em] text-indigo-700">{featured.category} · Latest story</p>
              <h2 className="mt-4 text-3xl font-bold leading-tight tracking-tight text-slate-950 sm:text-4xl">{featured.title}</h2>
              <p className="mt-5 text-base leading-7 text-slate-600">{featured.excerpt}</p>
              <div className="mt-6 flex items-center gap-3 text-xs text-slate-500">
                <UserRound size={15} /> {featured.authorName || "Engineering Hub Editorial"}
                <span className="h-1 w-1 rounded-full bg-slate-300" />
                {formatDate(featured.publishedAt)}
              </div>
              <Link href={`/news-and-articles/${featured.slug}`} className="mt-8 inline-flex w-fit items-center gap-2 rounded-xl bg-[#252568] px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-900">
                Read featured story <ArrowUpRight size={16} />
              </Link>
            </div>
          </div>
        ) : (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-800"><Newspaper size={25} /></div>
            <h2 className="mt-5 text-xl font-bold text-slate-900">The newsroom is getting ready</h2>
            <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-slate-500">Published updates and engineering stories will appear here as soon as they are available.</p>
          </div>
        )}
      </section>

      <section id="latest" className="mx-auto max-w-7xl scroll-mt-24 px-5 pb-16 sm:px-8 lg:px-10">
        <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.2em] text-indigo-700">The newsroom</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">Latest stories</h2>
            <p className="mt-3 max-w-xl text-sm leading-6 text-slate-600">News, announcements and developments from across the engineering community.</p>
          </div>
          <label className="flex h-12 w-full items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 md:max-w-sm">
            <Search size={18} className="shrink-0 text-slate-400" />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search stories, topics or authors" className="w-full bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400" />
          </label>
        </div>
        <div className="mt-7 flex flex-wrap gap-2" aria-label="Publication type">
          {[
            { label: "Everything", value: "all" },
            { label: "News", value: "NEWS" },
            { label: "Articles", value: "ARTICLE" },
            { label: "Contributor columns", value: "CONTRIBUTOR_COLUMN" },
          ].map((format) => (
            <button key={format.value} onClick={() => setActiveFormat(format.value)} className={`rounded-full px-4 py-2 text-xs font-semibold transition ${activeFormat === format.value ? "bg-indigo-700 text-white" : "border border-slate-200 bg-white text-slate-600 hover:border-indigo-200 hover:text-indigo-800"}`}>
              {format.label}
            </button>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {categories.map((category) => (
            <button key={category.value} onClick={() => setActiveCategory(category.value)} className={`rounded-full px-4 py-2 text-xs font-semibold transition ${activeCategory === category.value ? "bg-[#252568] text-white" : "border border-slate-200 bg-white text-slate-600 hover:border-indigo-200 hover:text-indigo-800"}`}>
              {category.label}
            </button>
          ))}
        </div>
        {remaining.length > 0 ? (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {remaining.map((article) => <EditorialCard key={article.id} article={article} />)}
          </div>
        ) : (
          <div className="mt-8 rounded-2xl border border-slate-200 bg-white px-6 py-10 text-center">
            <Search className="mx-auto text-slate-300" size={25} />
            <p className="mt-3 text-sm font-semibold text-slate-700">{articles.length ? "No stories match these filters" : "More stories are on the way"}</p>
            <p className="mt-1 text-xs text-slate-500">{articles.length ? "Try another topic or search term." : "Check back for the latest engineering updates."}</p>
          </div>
        )}
      </section>

      <section id="collections" className="border-y border-slate-200 bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[.2em] text-indigo-700">Beyond the headlines</p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">A home for engineering knowledge.</h2>
            <p className="mt-4 text-sm leading-7 text-slate-600">We are shaping a publication space for deeper technical writing, recurring voices and research opportunities—not just announcements.</p>
          </div>
          <div className="mt-9 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <CollectionCard icon={BookOpen} href="/news-and-articles?format=ARTICLE" eyebrow="Long-form" title="Articles & insights" description="Technical explainers, research stories, professional perspectives and student contributions." />
            <CollectionCard icon={Mail} href="/news-and-articles/newsletters" eyebrow="Recurring editions" title="Engineering newsletters" description="Weekly digests and curated editions, with a permanent archive of every issue." />
            <CollectionCard icon={FileText} href="/news-and-articles/calls-for-papers" eyebrow="Research calls" title="Calls for papers" description="Conferences, journals and research opportunities with clear themes and deadlines." />
            <CollectionCard icon={UserRound} href="/news-and-articles?format=CONTRIBUTOR_COLUMN" eyebrow="People & ideas" title="Contributor columns" description="Personal series and recurring columns from engineers, lecturers, students and invited voices." />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-14 sm:px-8 lg:px-10">
        <div className="flex flex-col justify-between gap-5 rounded-3xl bg-[#eef0ff] p-7 sm:flex-row sm:items-center sm:p-10">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[.2em] text-indigo-800">Have something worth sharing?</p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-950">Engineering knowledge grows when it is shared.</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">We welcome thoughtful contributions from the engineering community. Submit articles, contributor columns, newsletter issues and research calls for editorial review.</p>
          </div>
          <Link href="/contributor/publications" className="inline-flex shrink-0 items-center gap-2 self-start rounded-xl border border-indigo-200 bg-white px-4 py-3 text-xs font-semibold text-indigo-900 transition hover:bg-indigo-50 sm:self-center">
            Open contributor workspace <Sparkles size={14} />
          </Link>
          <Link href="/editorial/publications" className="inline-flex shrink-0 items-center gap-2 self-start text-xs font-semibold text-indigo-900 underline underline-offset-4 hover:text-indigo-700 sm:self-center">Editorial team workspace</Link>
        </div>
      </section>
    </main>
  );
}
