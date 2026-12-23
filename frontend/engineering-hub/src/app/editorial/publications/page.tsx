import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PublicHeader } from "@/components/layout/public-header";
import { PublicFooter } from "@/components/layout/public-footer";
import { EditorialPublicationWorkspace } from "@/features/news/editorial-publication-workspace";

export const metadata = {
  title: "Editorial Workspace | Engineering Hub",
  description: "Review, approve and publish Engineering Hub submissions.",
};

export default function EditorialPublicationsPage() {
  return (
    <>
      <PublicHeader />
      <div className="bg-[#f7f8fc] px-5 pt-6 sm:px-8">
        <div className="mx-auto max-w-6xl">
          <Link href="/news-and-articles" className="inline-flex items-center gap-2 text-xs font-semibold text-indigo-800 hover:text-indigo-950"><ArrowLeft size={14} /> Public publication hub</Link>
        </div>
      </div>
      <EditorialPublicationWorkspace />
      <PublicFooter />
    </>
  );
}
