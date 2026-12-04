-- Publication and editorial workflow. Existing NewsArticle rows and public routes are preserved.
CREATE TYPE "PublicationRole" AS ENUM ('CONTRIBUTOR', 'EDITOR', 'SECTION_EDITOR');
CREATE TYPE "ArticleStatus" AS ENUM ('DRAFT', 'SUBMITTED', 'IN_REVIEW', 'CHANGES_REQUESTED', 'APPROVED', 'PUBLISHED', 'REJECTED', 'ARCHIVED');
CREATE TYPE "SubmissionEntityType" AS ENUM ('NEWS', 'ARTICLE', 'NEWSLETTER', 'CALL_FOR_PAPERS');
CREATE TYPE "ArticleFormat" AS ENUM ('ARTICLE', 'CONTRIBUTOR_COLUMN');
CREATE TYPE "SubmissionStatus" AS ENUM ('PENDING', 'IN_REVIEW', 'CHANGES_REQUESTED', 'APPROVED', 'REJECTED', 'WITHDRAWN');
CREATE TYPE "EditorialDecision" AS ENUM ('COMMENT', 'REQUEST_CHANGES', 'APPROVE', 'REJECT');
CREATE TYPE "PublicationAssetType" AS ENUM ('MANUSCRIPT', 'SUPPORTING_DOCUMENT', 'PDF_READING_COPY');

ALTER TABLE "NewsArticle" ADD COLUMN "contributorProfileId" TEXT;
ALTER TABLE "Article" ADD COLUMN "format" "ArticleFormat" NOT NULL DEFAULT 'ARTICLE';

CREATE TABLE "ContributorProfile" (
  "id" TEXT NOT NULL,
  "userId" TEXT,
  "displayName" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "email" TEXT,
  "bio" TEXT,
  "avatarUrl" TEXT,
  "websiteUrl" TEXT,
  "expertise" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "isPublic" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ContributorProfile_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "PublicationRoleAssignment" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "role" "PublicationRole" NOT NULL,
  "scopeCategory" TEXT,
  "grantedById" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "PublicationRoleAssignment_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "PublicationTopic" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "description" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "PublicationTopic_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "PublicationSeries" (
  "id" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "description" TEXT,
  "coverImageUrl" TEXT,
  "createdById" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "PublicationSeries_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Article" (
  "id" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "excerpt" TEXT NOT NULL,
  "content" JSONB NOT NULL,
  "plainText" TEXT NOT NULL,
  "category" TEXT NOT NULL,
  "tags" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "coverImageUrl" TEXT,
  "coverImagePublicId" TEXT,
  "status" "ArticleStatus" NOT NULL DEFAULT 'DRAFT',
  "publishedAt" TIMESTAMP(3),
  "authorProfileId" TEXT,
  "createdById" TEXT NOT NULL,
  "seriesId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Article_pkey" PRIMARY KEY ("id")
);


CREATE TABLE "NewsletterIssue" (
  "id" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "summary" TEXT NOT NULL,
  "content" JSONB NOT NULL,
  "plainText" TEXT NOT NULL,
  "category" TEXT NOT NULL,
  "issueNumber" INTEGER,
  "issueDate" TIMESTAMP(3),
  "pdfUrl" TEXT,
  "status" "ArticleStatus" NOT NULL DEFAULT 'DRAFT',
  "publishedAt" TIMESTAMP(3),
  "createdById" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "NewsletterIssue_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "CallForPapers" (
  "id" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "summary" TEXT NOT NULL,
  "scope" TEXT NOT NULL,
  "submissionGuidelines" TEXT NOT NULL,
  "organizer" TEXT NOT NULL,
  "category" TEXT NOT NULL,
  "submissionDeadline" TIMESTAMP(3) NOT NULL,
  "submissionUrl" TEXT,
  "submissionEmail" TEXT,
  "tags" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "status" "ArticleStatus" NOT NULL DEFAULT 'DRAFT',
  "publishedAt" TIMESTAMP(3),
  "createdById" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "CallForPapers_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "NewsletterIssue_slug_key" ON "NewsletterIssue"("slug");
CREATE INDEX "NewsletterIssue_status_publishedAt_idx" ON "NewsletterIssue"("status", "publishedAt");
CREATE INDEX "NewsletterIssue_category_status_idx" ON "NewsletterIssue"("category", "status");
CREATE INDEX "NewsletterIssue_issueDate_idx" ON "NewsletterIssue"("issueDate");
CREATE UNIQUE INDEX "CallForPapers_slug_key" ON "CallForPapers"("slug");
CREATE INDEX "CallForPapers_status_submissionDeadline_idx" ON "CallForPapers"("status", "submissionDeadline");
CREATE INDEX "CallForPapers_category_status_idx" ON "CallForPapers"("category", "status");

ALTER TABLE "NewsletterIssue" ADD CONSTRAINT "NewsletterIssue_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "CallForPapers" ADD CONSTRAINT "CallForPapers_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
CREATE TABLE "ArticleTopic" (
  "articleId" TEXT NOT NULL,
  "topicId" TEXT NOT NULL,
  CONSTRAINT "ArticleTopic_pkey" PRIMARY KEY ("articleId", "topicId")
);

CREATE TABLE "ArticleRevision" (
  "id" TEXT NOT NULL,
  "articleId" TEXT NOT NULL,
  "version" INTEGER NOT NULL,
  "title" TEXT NOT NULL,
  "excerpt" TEXT NOT NULL,
  "content" JSONB NOT NULL,
  "plainText" TEXT NOT NULL,
  "changeNote" TEXT,
  "createdById" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ArticleRevision_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "EditorialSubmission" (
  "id" TEXT NOT NULL,
  "entityType" "SubmissionEntityType" NOT NULL,
  "entityId" TEXT NOT NULL,
  "category" TEXT,
  "status" "SubmissionStatus" NOT NULL DEFAULT 'PENDING',
  "message" TEXT,
  "submittedById" TEXT NOT NULL,
  "assignedEditorId" TEXT,
  "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "resolvedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "EditorialSubmission_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "EditorialReview" (
  "id" TEXT NOT NULL,
  "submissionId" TEXT NOT NULL,
  "reviewerId" TEXT NOT NULL,
  "decision" "EditorialDecision" NOT NULL,
  "comment" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "EditorialReview_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "PublicationAsset" (
  "id" TEXT NOT NULL,
  "articleId" TEXT NOT NULL,
  "type" "PublicationAssetType" NOT NULL,
  "fileName" TEXT NOT NULL,
  "mimeType" TEXT NOT NULL,
  "fileSize" INTEGER NOT NULL,
  "url" TEXT NOT NULL,
  "publicId" TEXT NOT NULL,
  "uploadedById" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "PublicationAsset_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ContributorProfile_userId_key" ON "ContributorProfile"("userId");
CREATE UNIQUE INDEX "ContributorProfile_slug_key" ON "ContributorProfile"("slug");
CREATE INDEX "ContributorProfile_isPublic_displayName_idx" ON "ContributorProfile"("isPublic", "displayName");
CREATE INDEX "PublicationRoleAssignment_userId_role_idx" ON "PublicationRoleAssignment"("userId", "role");
CREATE INDEX "PublicationRoleAssignment_role_scopeCategory_idx" ON "PublicationRoleAssignment"("role", "scopeCategory");
CREATE UNIQUE INDEX "PublicationTopic_name_key" ON "PublicationTopic"("name");
CREATE UNIQUE INDEX "PublicationTopic_slug_key" ON "PublicationTopic"("slug");
CREATE UNIQUE INDEX "PublicationSeries_slug_key" ON "PublicationSeries"("slug");
CREATE INDEX "PublicationSeries_createdById_idx" ON "PublicationSeries"("createdById");
CREATE UNIQUE INDEX "Article_slug_key" ON "Article"("slug");
CREATE INDEX "Article_status_publishedAt_idx" ON "Article"("status", "publishedAt");
CREATE INDEX "Article_category_status_publishedAt_idx" ON "Article"("category", "status", "publishedAt");
CREATE INDEX "Article_createdById_updatedAt_idx" ON "Article"("createdById", "updatedAt");
CREATE INDEX "Article_authorProfileId_idx" ON "Article"("authorProfileId");
CREATE INDEX "Article_seriesId_idx" ON "Article"("seriesId");
CREATE INDEX "ArticleTopic_topicId_idx" ON "ArticleTopic"("topicId");
CREATE UNIQUE INDEX "ArticleRevision_articleId_version_key" ON "ArticleRevision"("articleId", "version");
CREATE INDEX "ArticleRevision_articleId_createdAt_idx" ON "ArticleRevision"("articleId", "createdAt");
CREATE INDEX "EditorialSubmission_entityType_entityId_createdAt_idx" ON "EditorialSubmission"("entityType", "entityId", "createdAt");
CREATE INDEX "EditorialSubmission_status_submittedAt_idx" ON "EditorialSubmission"("status", "submittedAt");
CREATE INDEX "EditorialSubmission_assignedEditorId_status_idx" ON "EditorialSubmission"("assignedEditorId", "status");
CREATE INDEX "EditorialSubmission_category_status_idx" ON "EditorialSubmission"("category", "status");
CREATE INDEX "EditorialReview_submissionId_createdAt_idx" ON "EditorialReview"("submissionId", "createdAt");
CREATE INDEX "EditorialReview_reviewerId_createdAt_idx" ON "EditorialReview"("reviewerId", "createdAt");
CREATE INDEX "PublicationAsset_articleId_createdAt_idx" ON "PublicationAsset"("articleId", "createdAt");

ALTER TABLE "ContributorProfile" ADD CONSTRAINT "ContributorProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "PublicationRoleAssignment" ADD CONSTRAINT "PublicationRoleAssignment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PublicationRoleAssignment" ADD CONSTRAINT "PublicationRoleAssignment_grantedById_fkey" FOREIGN KEY ("grantedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "PublicationSeries" ADD CONSTRAINT "PublicationSeries_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Article" ADD CONSTRAINT "Article_authorProfileId_fkey" FOREIGN KEY ("authorProfileId") REFERENCES "ContributorProfile"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Article" ADD CONSTRAINT "Article_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Article" ADD CONSTRAINT "Article_seriesId_fkey" FOREIGN KEY ("seriesId") REFERENCES "PublicationSeries"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "ArticleTopic" ADD CONSTRAINT "ArticleTopic_articleId_fkey" FOREIGN KEY ("articleId") REFERENCES "Article"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ArticleTopic" ADD CONSTRAINT "ArticleTopic_topicId_fkey" FOREIGN KEY ("topicId") REFERENCES "PublicationTopic"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ArticleRevision" ADD CONSTRAINT "ArticleRevision_articleId_fkey" FOREIGN KEY ("articleId") REFERENCES "Article"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ArticleRevision" ADD CONSTRAINT "ArticleRevision_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "EditorialSubmission" ADD CONSTRAINT "EditorialSubmission_submittedById_fkey" FOREIGN KEY ("submittedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "EditorialSubmission" ADD CONSTRAINT "EditorialSubmission_assignedEditorId_fkey" FOREIGN KEY ("assignedEditorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "EditorialReview" ADD CONSTRAINT "EditorialReview_submissionId_fkey" FOREIGN KEY ("submissionId") REFERENCES "EditorialSubmission"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "EditorialReview" ADD CONSTRAINT "EditorialReview_reviewerId_fkey" FOREIGN KEY ("reviewerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PublicationAsset" ADD CONSTRAINT "PublicationAsset_articleId_fkey" FOREIGN KEY ("articleId") REFERENCES "Article"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PublicationAsset" ADD CONSTRAINT "PublicationAsset_uploadedById_fkey" FOREIGN KEY ("uploadedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "NewsArticle" ADD CONSTRAINT "NewsArticle_contributorProfileId_fkey" FOREIGN KEY ("contributorProfileId") REFERENCES "ContributorProfile"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "NewsArticleRevision" (
  "id" TEXT NOT NULL,
  "newsArticleId" TEXT NOT NULL,
  "version" INTEGER NOT NULL,
  "title" TEXT NOT NULL,
  "excerpt" TEXT NOT NULL,
  "body" TEXT NOT NULL,
  "category" TEXT NOT NULL,
  "tags" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "changeNote" TEXT,
  "createdById" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "NewsArticleRevision_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "NewsArticleRevision_newsArticleId_version_key" ON "NewsArticleRevision"("newsArticleId", "version");
CREATE INDEX "NewsArticleRevision_newsArticleId_createdAt_idx" ON "NewsArticleRevision"("newsArticleId", "createdAt");
ALTER TABLE "NewsArticleRevision" ADD CONSTRAINT "NewsArticleRevision_newsArticleId_fkey" FOREIGN KEY ("newsArticleId") REFERENCES "NewsArticle"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "NewsArticleRevision" ADD CONSTRAINT "NewsArticleRevision_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
