import type { Metadata } from "next";
import { PublicHeader } from "@/components/layout/public-header";
import { PublicFooter } from "@/components/layout/public-footer";
import { EventsPageClient } from "@/features/events/components/events-page-client";

export const metadata: Metadata = {
  title: "Events | Engineering Hub",
  description: "Discover engineering events, workshops, seminars, competitions and opportunities at Chuka University.",
};

export default function EventsPage() {
  return <><PublicHeader /><EventsPageClient /><PublicFooter /></>;
}
