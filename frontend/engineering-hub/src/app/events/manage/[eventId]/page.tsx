import { Suspense } from "react";
import type { Metadata } from "next";
import { PublicHeader } from "@/components/layout/public-header";
import { PublicFooter } from "@/components/layout/public-footer";
import { EventOperationsClient } from "@/features/events/components/event-operations-client";

type Props = { params: Promise<{ eventId: string }> };

export const metadata: Metadata = {
  title: "Event Operations | Engineering Hub",
};

async function EventOperationsContent({ params }: Props) {
  const { eventId } = await params;
  return <EventOperationsClient eventId={eventId} />;
}

function EventOperationsFallback() {
  return (
    <main className="min-h-[60vh] bg-[#F0F4F8] px-5 py-20">
      <div className="mx-auto max-w-5xl animate-pulse rounded-3xl bg-white p-12">
        Loading event operations…
      </div>
    </main>
  );
}

export default function EventOperationsPage(props: Props) {
  return (
    <>
      <PublicHeader />
      <Suspense fallback={<EventOperationsFallback />}>
        <EventOperationsContent params={props.params} />
      </Suspense>
      <PublicFooter />
    </>
  );
}
