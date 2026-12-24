import { Suspense } from "react";
import { PublicHeader } from "@/components/layout/public-header";
import { PublicFooter } from "@/components/layout/public-footer";

import { HeroCarousel } from "@/features/homepage/hero-carousel";
import { ExploreSection } from "@/features/homepage/explore-section";
import { CommunitiesSection } from "@/features/homepage/communities-section";
import { UpcomingEventsSection } from "@/features/homepage/upcomming-events-section";
import { LatestNewsSection } from "@/features/homepage/latest-news-section";
import { MarketplaceSection } from "@/features/homepage/marketplace-section";

export default function HomePage() {
  return (
    <main className="min-h-screen bg-white">
      <PublicHeader />
      <HeroCarousel />
      <ExploreSection />
      <CommunitiesSection />
      <UpcomingEventsSection />
      <Suspense fallback={<section id="latest-news" className="bg-white py-20 md:py-28"><div className="mx-auto max-w-7xl px-6"><div className="h-8 w-48 animate-pulse rounded bg-slate-100" /><div className="mt-8 grid gap-5 md:grid-cols-3">{[1, 2, 3].map((item) => <div key={item} className="h-64 animate-pulse rounded-2xl bg-slate-100" />)}</div></div></section>}>
        <LatestNewsSection />
      </Suspense>
      <MarketplaceSection />
      <PublicFooter />
    </main>
  );
}
