-- CreateEnum
CREATE TYPE "ExamCardStatus" AS ENUM ('SUBMITTED', 'DOWNLOADED', 'PRINTED', 'STAMPED', 'COLLECTED');

-- CreateTable
CREATE TABLE "ExamCard" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "classListId" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "filePath" TEXT NOT NULL,
    "status" "ExamCardStatus" NOT NULL DEFAULT 'SUBMITTED',
    "uploadedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ExamCard_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ExamCard_classListId_idx" ON "ExamCard"("classListId");

-- CreateIndex
CREATE UNIQUE INDEX "ExamCard_studentId_classListId_key" ON "ExamCard"("studentId", "classListId");

-- AddForeignKey
ALTER TABLE "ExamCard" ADD CONSTRAINT "ExamCard_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "StudentProfile"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExamCard" ADD CONSTRAINT "ExamCard_classListId_fkey" FOREIGN KEY ("classListId") REFERENCES "ClassList"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
