import type { NewsArticle, NewsArticleSummary } from "./types/news.types";
import type {
  CallForPapers,
  EditorialDetail,
  EditorialFeedItem,
  NewsletterIssue,
  NewsletterIssueSummary,
  PublicationArticle,
  PublicationArticleSummary,
  PublicContributorProfile,
  PublicationSeries,
} from "./types/publication.types";

interface ApiResponse<T> {
  success: boolean;
  data: T;
}

function apiUrl(path: string) {
  const base = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api").replace(/\/$/, "");
  return `${base}${path}`;
}

async function getJson<T>(path: string): Promise<T | null> {
  try {
    const response = await fetch(apiUrl(path), { cache: "no-store" });
    if (!response.ok) return null;
    const payload = (await response.json()) as ApiResponse<T>;
    return payload.success ? payload.data : null;
  } catch {
    return null;
  }
}

export async function getPublishedNews(): Promise<NewsArticleSummary[]> {
  return (await getJson<NewsArticleSummary[]>("/content/news")) ?? [];
}

export async function getPublishedNewsArticle(slug: string): Promise<NewsArticle | null> {
  return getJson<NewsArticle>(`/content/news/${encodeURIComponent(slug)}`);
}

export async function getPublishedArticles(): Promise<PublicationArticleSummary[]> {
  const result = await getJson<{ items: PublicationArticleSummary[] }>("/publication/articles?limit=30");
  return result?.items ?? [];
}

export async function getPublicationFeed(): Promise<EditorialFeedItem[]> {
  const [news, articles] = await Promise.all([
    getPublishedNews(),
    getPublishedArticles(),
  ]);

  const newsItems: EditorialFeedItem[] = news.map((article) => ({
    id: article.id,
    title: article.title,
    slug: article.slug,
    excerpt: article.excerpt,
    category: article.category,
    tags: article.tags ?? [],
    coverImageUrl: article.coverImageUrl,
    authorName: article.authorName || "Engineering Hub Editorial",
    publishedAt: article.publishedAt,
    sourceType: "NEWS",
  }));

  const articleItems: EditorialFeedItem[] = articles.map((article) => ({
    id: article.id,
    title: article.title,
    slug: article.slug,
    excerpt: article.excerpt,
    category: article.category,
    tags: article.tags ?? [],
    coverImageUrl: article.coverImageUrl,
    authorName: article.authorProfile?.displayName || "Engineering Hub Editorial",
    publishedAt: article.publishedAt,
    sourceType: "ARTICLE",
    format: article.format,
  }));

  return [...newsItems, ...articleItems].sort((a, b) => {
    const aDate = a.publishedAt ? new Date(a.publishedAt).getTime() : 0;
    const bDate = b.publishedAt ? new Date(b.publishedAt).getTime() : 0;
    return bDate - aDate;
  });
}

export async function getPublishedEditorialItem(slug: string): Promise<EditorialDetail | null> {
  const [news, article] = await Promise.all([
    getPublishedNewsArticle(slug),
    getJson<PublicationArticle>(`/publication/articles/${encodeURIComponent(slug)}`),
  ]);

  if (article) return { ...article, sourceType: "ARTICLE" };
  if (news) return { ...news, sourceType: "NEWS" };
  return null;
}

export async function getPublishedNewsletterIssues(): Promise<NewsletterIssueSummary[]> {
  return (await getJson<NewsletterIssueSummary[]>("/publication/newsletters")) ?? [];
}

export async function getPublishedNewsletterIssue(slug: string): Promise<NewsletterIssue | null> {
  return getJson<NewsletterIssue>(`/publication/newsletters/${encodeURIComponent(slug)}`);
}

export async function getPublishedCallsForPapers(): Promise<CallForPapers[]> {
  return (await getJson<CallForPapers[]>("/publication/calls-for-papers")) ?? [];
}

export async function getPublishedCallForPapers(slug: string): Promise<CallForPapers | null> {
  return getJson<CallForPapers>(`/publication/calls-for-papers/${encodeURIComponent(slug)}`);
}

export async function getPublicContributor(slug: string): Promise<PublicContributorProfile | null> {
  return getJson<PublicContributorProfile>(`/publication/contributors/${encodeURIComponent(slug)}`);
}

export async function getPublicSeries(slug: string): Promise<PublicationSeries | null> {
  return getJson<PublicationSeries>(`/publication/series/${encodeURIComponent(slug)}`);
}
