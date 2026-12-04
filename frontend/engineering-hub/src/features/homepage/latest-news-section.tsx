import Link from "next/link";
import { ArrowUpRight, BookOpen, Newspaper } from "lucide-react";

export function LatestNewsSection() {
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

        <div className="mt-14 grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-[#F8FAFD] p-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#EEF0FF] text-[#29258F]"><Newspaper size={23} /></div>
            <h3 className="mt-5 text-lg font-bold text-[#172033]">News & announcements</h3>
            <p className="mt-2 text-sm leading-6 text-slate-600">Stay informed about what is happening across the engineering community.</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-[#F8FAFD] p-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#EEF0FF] text-[#29258F]"><BookOpen size={23} /></div>
            <h3 className="mt-5 text-lg font-bold text-[#172033]">Articles & perspectives</h3>
            <p className="mt-2 text-sm leading-6 text-slate-600">Explore technical writing, research stories and ideas from contributors.</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-[#F8FAFD] p-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#EEF0FF] text-[#29258F]"><ArrowUpRight size={23} /></div>
            <h3 className="mt-5 text-lg font-bold text-[#172033]">Research & opportunities</h3>
            <p className="mt-2 text-sm leading-6 text-slate-600">Find publication opportunities, calls for papers and curated editions.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
