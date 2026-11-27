import type { Metadata } from "next";
import { PublicHeader } from "@/components/layout/public-header";
import { PublicFooter } from "@/components/layout/public-footer";
import { EventDetailClient } from "@/features/events/components/event-detail-client";

type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return { title: `${slug.replace(/-/g, " ")} | Events | Engineering Hub`, description: "Event details, registration and resources at Engineering Hub." };
}
export default async function EventDetailPage({ params }: Props) {
  const { slug } = await params;
  return <><PublicHeader /><EventDetailClient slug={slug} /><PublicFooter /></>;
}
