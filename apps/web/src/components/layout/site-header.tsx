"use client";

import { usePathname } from "next/navigation";
import { TopBar } from "@/components/layout/top-bar";
import { Header } from "@/components/layout/header";
import AcademicNavigation from "@/features/academics/academic-navigation";
import MarketplaceNavigation from "@/features/marketplace/marketplace-navigation";

export function SiteHeader() {
  const pathname = usePathname();
  const isAcademicsRoute =
    pathname === "/academics" ||
    pathname.startsWith("/academics/") ||
    pathname === "/class-rep" ||
    pathname.startsWith("/class-rep/");
  const isMarketplaceRoute =
    pathname === "/marketplace" || pathname.startsWith("/marketplace/");

  return (
    <>
      {isAcademicsRoute ? (
        <>
          <TopBar />
          <AcademicNavigation />
        </>
      ) : isMarketplaceRoute ? (
        <MarketplaceNavigation />
      ) : (
        <>
          <TopBar />
          <Header />
        </>
      )}
    </>
  );
}
