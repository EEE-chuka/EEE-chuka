
import type { ReactNode } from "react";
import { Suspense } from "react";

import MarketplaceNavigation from "@/features/marketplace/marketplace-navigation";

export default function MarketplaceLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[#FFFCF4]">
      <Suspense
        fallback={
          <div className="h-16 border-b border-[#E9DED0] bg-white" />
        }
      >
        <MarketplaceNavigation />
      </Suspense>

      <div className="pb-24 md:pb-8">{children}</div>
    </div>
  );
}