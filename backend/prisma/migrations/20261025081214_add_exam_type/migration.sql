-- CreateEnum
CREATE TYPE "ExamType" AS ENUM ('CAT', 'END_SEMESTER', 'SUPPLEMENTARY');

-- AlterTable
ALTER TABLE "ExamEntry" ADD COLUMN     "examType" "ExamType" NOT NULL DEFAULT 'END_SEMESTER';

-- CreateIndex
CREATE INDEX "ExamEntry_examType_idx" ON "ExamEntry"("examType");
