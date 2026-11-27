import type { Metadata } from "next";
import { PublicHeader } from "@/components/layout/public-header";
import { PublicFooter } from "@/components/layout/public-footer";
import { EventOperationsClient } from "@/features/events/components/event-operations-client";
type Props = { params: Promise<{ eventId: string }> };
export const metadata: Metadata = { title: "Event Operations | Engineering Hub" };
export default async function EventOperationsPage({ params }: Props) {
  const { eventId } = await params;
  return <><PublicHeader /><EventOperationsClient eventId={eventId} /><PublicFooter /></>;
}
