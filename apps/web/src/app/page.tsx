import { CommunitiesSection } from "@/features/homepage/communities-section";
import { ExploreSection } from "@/features/homepage/explore-section";
import { HeroCarousel } from "@/features/homepage/hero-carousel";
import { LatestNewsSection } from "@/features/homepage/latest-news-section";
import { MarketplaceSection } from "@/features/homepage/marketplace-section";
import { UpcomingEventsSection } from "@/features/homepage/upcoming-events-section";

export default function Home() {
  return (
    <main className="pb-24 md:pb-0">
      <HeroCarousel />
      <ExploreSection />
      <CommunitiesSection />
      <UpcomingEventsSection />
      <LatestNewsSection />
      <MarketplaceSection />
    </main>
  );
}
