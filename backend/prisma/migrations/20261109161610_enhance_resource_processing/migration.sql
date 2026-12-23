-- CreateEnum
CREATE TYPE "ResourceProcessingStatus" AS ENUM ('PENDING', 'PROCESSING', 'READY', 'FAILED');

-- AlterTable
ALTER TABLE "AcademicResource" ADD COLUMN     "mimeType" TEXT,
ADD COLUMN     "optimizedFileSize" INTEGER,
ADD COLUMN     "optimizedPublicId" TEXT,
ADD COLUMN     "optimizedUrl" TEXT,
ADD COLUMN     "originalFileSize" INTEGER,
ADD COLUMN     "pageCount" INTEGER,
ADD COLUMN     "processingAttempts" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "processingCompletedAt" TIMESTAMP(3),
ADD COLUMN     "processingError" TEXT,
ADD COLUMN     "processingStartedAt" TIMESTAMP(3),
ADD COLUMN     "processingStatus" "ResourceProcessingStatus" NOT NULL DEFAULT 'READY',
ADD COLUMN     "thumbnailUrl" TEXT;

-- CreateIndex
CREATE INDEX "AcademicResource_processingStatus_idx" ON "AcademicResource"("processingStatus");

-- CreateIndex
CREATE INDEX "AcademicResource_published_processingStatus_idx" ON "AcademicResource"("published", "processingStatus");
