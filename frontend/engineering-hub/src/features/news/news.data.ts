import type { NewsArticleSummary, NewsArticle } from "./types/news.types";

interface NewsApiResponse<T> {
  success: boolean;
  data: T;
}

function apiUrl(path: string) {
  const base = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api").replace(/\/$/, "");
  return `${base}${path}`;
}

export async function getPublishedNews(): Promise<NewsArticleSummary[]> {
  try {
    const response = await fetch(apiUrl("/content/news"), { cache: "no-store" });
    if (!response.ok) return [];
    const payload = (await response.json()) as NewsApiResponse<NewsArticleSummary[]>;
    return payload.success && Array.isArray(payload.data) ? payload.data : [];
  } catch {
    return [];
  }
}

export async function getPublishedNewsArticle(slug: string): Promise<NewsArticle | null> {
  try {
    const response = await fetch(apiUrl(`/content/news/${encodeURIComponent(slug)}`), { cache: "no-store" });
    if (!response.ok) return null;
    const payload = (await response.json()) as NewsApiResponse<NewsArticle>;
    return payload.success ? payload.data : null;
  } catch {
    return null;
  }
}
