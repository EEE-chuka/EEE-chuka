ALTER TABLE "Event"
  ADD COLUMN "archiveSummary" TEXT,
  ADD COLUMN "outcomes" TEXT,
  ADD COLUMN "reportSummary" TEXT,
  ADD COLUMN "archiveContributors" JSONB,
  ADD COLUMN "archivePublished" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "archivePublishedAt" TIMESTAMP(3);
