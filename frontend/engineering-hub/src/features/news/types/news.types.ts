
export type NewsPublicationStatus =
  | "DRAFT"
  | "SCHEDULED"
  | "PUBLISHED"
  | "HIDDEN"
  | "ARCHIVED"
  | "WITHDRAWN";

export interface NewsArticle {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  body: string;
  category: string;
  tags: string[];
  coverImageUrl: string | null;
  coverImagePublicId: string | null;
  authorName: string | null;
  publicationStatus: NewsPublicationStatus;
  publishedAt: string | null;
  createdById: string;
  createdAt: string;
  updatedAt: string;
}

export type NewsArticleSummary = Omit<NewsArticle, "body">;

export interface NewsApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

export interface CreateNewsInput {
  title: string;
  excerpt: string;
  body: string;
  category: string;
  tags?: string[];
  coverImageUrl?: string;
  coverImagePublicId?: string;
  authorName?: string;
}

export type UpdateNewsInput = Partial<CreateNewsInput>;

export interface UpdateNewsStatusInput {
  status: "DRAFT" | "HIDDEN" | "ARCHIVED" | "WITHDRAWN";
}
