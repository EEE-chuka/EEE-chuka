/*
  Warnings:

  - You are about to drop the column `optimizedFileSize` on the `AcademicResource` table. All the data in the column will be lost.
  - You are about to drop the column `optimizedPublicId` on the `AcademicResource` table. All the data in the column will be lost.
  - You are about to drop the column `optimizedUrl` on the `AcademicResource` table. All the data in the column will be lost.
  - You are about to drop the column `pageCount` on the `AcademicResource` table. All the data in the column will be lost.
  - You are about to drop the column `processingAttempts` on the `AcademicResource` table. All the data in the column will be lost.
  - You are about to drop the column `processingCompletedAt` on the `AcademicResource` table. All the data in the column will be lost.
  - You are about to drop the column `processingError` on the `AcademicResource` table. All the data in the column will be lost.
  - You are about to drop the column `processingStartedAt` on the `AcademicResource` table. All the data in the column will be lost.
  - You are about to drop the column `processingStatus` on the `AcademicResource` table. All the data in the column will be lost.
  - You are about to drop the column `thumbnailUrl` on the `AcademicResource` table. All the data in the column will be lost.

*/
-- DropIndex
DROP INDEX "AcademicResource_processingStatus_idx";

-- DropIndex
DROP INDEX "AcademicResource_published_processingStatus_idx";

-- AlterTable
ALTER TABLE "AcademicResource" DROP COLUMN "optimizedFileSize",
DROP COLUMN "optimizedPublicId",
DROP COLUMN "optimizedUrl",
DROP COLUMN "pageCount",
DROP COLUMN "processingAttempts",
DROP COLUMN "processingCompletedAt",
DROP COLUMN "processingError",
DROP COLUMN "processingStartedAt",
DROP COLUMN "processingStatus",
DROP COLUMN "thumbnailUrl";

-- DropEnum
DROP TYPE "ResourceProcessingStatus";

-- CreateIndex
CREATE INDEX "AcademicResource_published_idx" ON "AcademicResource"("published");
