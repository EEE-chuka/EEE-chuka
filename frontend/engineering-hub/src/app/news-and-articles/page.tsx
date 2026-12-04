import { PublicHeader } from "@/components/layout/public-header";
import { PublicFooter } from "@/components/layout/public-footer";
import { NewsAndArticlesPage } from "@/features/news/news-and-articles-page";
import { getPublicationFeed } from "@/features/news/publication.data";

export const metadata = {
  title: "News & Articles | Engineering Hub",
  description: "Engineering news, articles, research opportunities and perspectives from the Engineering Hub community.",
};

export default async function NewsAndArticlesRoute() {
  const articles = await getPublicationFeed();

  return (
    <>
      <PublicHeader />
      <NewsAndArticlesPage articles={articles} />
      <PublicFooter />
    </>
  );
}
