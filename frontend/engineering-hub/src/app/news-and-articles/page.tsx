import { PublicHeader } from "@/components/layout/public-header";
import { PublicFooter } from "@/components/layout/public-footer";
import { NewsAndArticlesPage } from "@/features/news/news-and-articles-page";
import { getPublicationFeed } from "@/features/news/publication.data";

export const metadata = {
  title: "News & Articles | Engineering Hub",
  description: "Engineering news, articles, research opportunities and perspectives from the Engineering Hub community.",
};

type PageProps = { searchParams: Promise<{ format?: string }> };

export default async function NewsAndArticlesRoute({ searchParams }: PageProps) {
  const [articles, params] = await Promise.all([getPublicationFeed(), searchParams]);
  const allowedFormats = ["NEWS", "ARTICLE", "CONTRIBUTOR_COLUMN"];
  const initialFormat = params.format && allowedFormats.includes(params.format) ? params.format : "all";

  return (
    <>
      <PublicHeader />
      <NewsAndArticlesPage articles={articles} initialFormat={initialFormat} />
      <PublicFooter />
    </>
  );
}
