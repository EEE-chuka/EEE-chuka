import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PublicHeader } from "@/components/layout/public-header";
import { PublicFooter } from "@/components/layout/public-footer";
import { PublicationWorkspace } from "@/features/news/publication-workspace";

export const metadata = {
  title: "Contributor Workspace | Engineering Hub",
  description: "Create, manage and submit Engineering Hub publications.",
};

export default function ContributorPublicationsPage() {
  return (
    <>
      <PublicHeader />
      <div className="bg-[#f7f8fc] px-5 pt-6 sm:px-8">
        <div className="mx-auto max-w-7xl">
          <Link href="/news-and-articles" className="inline-flex items-center gap-2 text-xs font-semibold text-indigo-800 hover:text-indigo-950"><ArrowLeft size={14} /> Public publication hub</Link>
        </div>
      </div>
      <PublicationWorkspace />
      <PublicFooter />
    </>
  );
}
