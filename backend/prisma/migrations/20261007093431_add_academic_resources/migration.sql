-- CreateEnum
CREATE TYPE "ResourceType" AS ENUM ('NOTES', 'PAST_PAPER', 'CAT', 'ASSIGNMENT', 'OTHER');

-- CreateEnum
CREATE TYPE "ResourceSourceType" AS ENUM ('DIGITAL', 'IMAGE');

-- CreateTable
CREATE TABLE "AcademicResource" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "resourceType" "ResourceType" NOT NULL,
    "sourceType" "ResourceSourceType" NOT NULL,
    "unitId" TEXT NOT NULL,
    "academicYearId" TEXT NOT NULL,
    "semester" INTEGER NOT NULL,
    "originalFileName" TEXT,
    "originalPublicId" TEXT,
    "originalUrl" TEXT,
    "extractedText" TEXT,
    "published" BOOLEAN NOT NULL DEFAULT false,
    "uploadedById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AcademicResource_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AcademicResource_unitId_idx" ON "AcademicResource"("unitId");

-- CreateIndex
CREATE INDEX "AcademicResource_academicYearId_idx" ON "AcademicResource"("academicYearId");

-- CreateIndex
CREATE INDEX "AcademicResource_resourceType_idx" ON "AcademicResource"("resourceType");

-- AddForeignKey
ALTER TABLE "AcademicResource" ADD CONSTRAINT "AcademicResource_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "Unit"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AcademicResource" ADD CONSTRAINT "AcademicResource_academicYearId_fkey" FOREIGN KEY ("academicYearId") REFERENCES "AcademicYear"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AcademicResource" ADD CONSTRAINT "AcademicResource_uploadedById_fkey" FOREIGN KEY ("uploadedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
