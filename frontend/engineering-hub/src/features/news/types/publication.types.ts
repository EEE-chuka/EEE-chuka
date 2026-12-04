import type { NewsArticle, NewsArticleSummary } from "./types/news.types";

export type PublicationArticleFormat = "ARTICLE" | "CONTRIBUTOR_COLUMN";

export interface PublicationContributorSummary {
  displayName: string;
  slug: string;
  avatarUrl?: string | null;
  bio?: string | null;
}

export interface PublicationArticleSummary {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  category: string;
  tags: string[];
  coverImageUrl: string | null;
  format: PublicationArticleFormat;
  publishedAt: string | null;
  authorProfile: PublicationContributorSummary | null;
  series?: { title: string; slug: string } | null;
}

export interface PublicationRichTextNode {
  type: string;
  text?: string;
  attrs?: Record<string, unknown>;
  marks?: Array<{ type: string; attrs?: Record<string, unknown> }>;
  content?: PublicationRichTextNode[];
}

export interface PublicationArticle extends PublicationArticleSummary {
  content: PublicationRichTextNode;
  plainText: string;
  assets: Array<{
    id: string;
    fileName: string;
    mimeType: string;
    fileSize: number;
    url: string;
  }>;
}

export interface NewsletterIssueSummary {
  id: string;
  title: string;
  slug: string;
  summary: string;
  category: string;
  issueNumber: number | null;
  issueDate: string | null;
  pdfUrl: string | null;
  publishedAt: string | null;
}

export interface NewsletterIssue extends NewsletterIssueSummary {
  content: PublicationRichTextNode;
  plainText: string;
  status: string;
}

export interface CallForPapers {
  id: string;
  title: string;
  slug: string;
  summary: string;
  scope: string;
  submissionGuidelines: string;
  organizer: string;
  category: string;
  submissionDeadline: string;
  submissionUrl: string | null;
  submissionEmail: string | null;
  tags: string[];
  publishedAt: string | null;
}

export type EditorialFeedItem = {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  category: string;
  tags: string[];
  coverImageUrl: string | null;
  authorName: string;
  publishedAt: string | null;
  sourceType: "NEWS" | "ARTICLE";
  format?: PublicationArticleFormat;
};

export type EditorialDetail =
  | ({ sourceType: "NEWS" } & NewsArticle)
  | ({ sourceType: "ARTICLE" } & PublicationArticle);

export type { NewsArticle, NewsArticleSummary };
