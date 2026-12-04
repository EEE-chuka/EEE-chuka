import { PublicHeader } from "@/components/layout/public-header";
import { PublicFooter } from "@/components/layout/public-footer";
import { NewsAndArticlesPage } from "@/features/news/news-and-articles-page";
import { getPublishedNews } from "@/features/news/news.data";

export const metadata = {
  title: "News & Articles | Engineering Hub",
  description: "Engineering news, articles, research opportunities and perspectives from the Engineering Hub community.",
};

export default async function NewsAndArticlesRoute() {
  const articles = await getPublishedNews();

  return (
    <>
      <PublicHeader />
      <NewsAndArticlesPage articles={articles} />
      <PublicFooter />
    </>
  );
}
