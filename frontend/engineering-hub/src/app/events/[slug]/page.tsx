import { Suspense } from "react";
import type { Metadata } from "next";
import { PublicHeader } from "@/components/layout/public-header";
import { PublicFooter } from "@/components/layout/public-footer";
import { EventDetailClient } from "@/features/events/components/event-detail-client";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return {
    title: `${slug.replace(/-/g, " ")} | Events | Engineering Hub`,
    description: "Event details, registration and resources at Engineering Hub.",
  };
}

async function EventDetailContent({ params }: Props) {
  const { slug } = await params;
  return <EventDetailClient slug={slug} />;
}

function EventDetailFallback() {
  return (
    <main className="min-h-[60vh] bg-[#F0F4F8] px-5 py-20">
      <div className="mx-auto max-w-5xl animate-pulse rounded-3xl bg-white p-12">
        Loading event details…
      </div>
    </main>
  );
}

export default function EventDetailPage(props: Props) {
  return (
    <>
      <PublicHeader />
      <Suspense fallback={<EventDetailFallback />}>
        <EventDetailContent params={props.params} />
      </Suspense>
      <PublicFooter />
    </>
  );
}
