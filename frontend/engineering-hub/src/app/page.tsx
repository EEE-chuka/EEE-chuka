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

      <LatestNewsSection />

      <MarketplaceSection />

      <PublicFooter />
    </main>
  );
}
