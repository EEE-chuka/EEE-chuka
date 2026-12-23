/*
  Warnings:

  - You are about to drop the column `departmentId` on the `Programme` table. All the data in the column will be lost.
  - You are about to drop the `Department` table. If the table is not empty, all the data it contains will be lost.
  - A unique constraint covering the columns `[representativeId]` on the table `ClassList` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `facultyId` to the `Programme` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "EligibleStudent" DROP CONSTRAINT "EligibleStudent_classListId_fkey";

-- DropForeignKey
ALTER TABLE "ExamCard" DROP CONSTRAINT "ExamCard_classListId_fkey";

-- DropForeignKey
ALTER TABLE "ExamCard" DROP CONSTRAINT "ExamCard_studentId_fkey";

-- DropForeignKey
ALTER TABLE "Programme" DROP CONSTRAINT "Programme_departmentId_fkey";

-- DropForeignKey
ALTER TABLE "StudentProfile" DROP CONSTRAINT "StudentProfile_userId_fkey";

-- DropForeignKey
ALTER TABLE "UnitEnrollment" DROP CONSTRAINT "UnitEnrollment_studentId_fkey";

-- DropForeignKey
ALTER TABLE "UnitEnrollment" DROP CONSTRAINT "UnitEnrollment_unitId_fkey";

-- AlterTable
ALTER TABLE "ClassList" ALTER COLUMN "status" SET DEFAULT 'APPROVED';

-- AlterTable
ALTER TABLE "Programme" DROP COLUMN "departmentId",
ADD COLUMN     "facultyId" TEXT NOT NULL;

-- DropTable
DROP TABLE "Department";

-- CreateTable
CREATE TABLE "Faculty" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Faculty_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Faculty_code_key" ON "Faculty"("code");

-- CreateIndex
CREATE UNIQUE INDEX "ClassList_representativeId_key" ON "ClassList"("representativeId");

-- CreateIndex
CREATE INDEX "ClassList_programmeId_idx" ON "ClassList"("programmeId");

-- CreateIndex
CREATE INDEX "ClassList_academicYearId_idx" ON "ClassList"("academicYearId");

-- CreateIndex
CREATE INDEX "ClassList_status_idx" ON "ClassList"("status");

-- CreateIndex
CREATE INDEX "Programme_facultyId_idx" ON "Programme"("facultyId");

-- CreateIndex
CREATE INDEX "StudentProfile_programmeId_idx" ON "StudentProfile"("programmeId");

-- CreateIndex
CREATE INDEX "Unit_programmeId_idx" ON "Unit"("programmeId");

-- CreateIndex
CREATE INDEX "UnitEnrollment_unitId_idx" ON "UnitEnrollment"("unitId");

-- AddForeignKey
ALTER TABLE "Programme" ADD CONSTRAINT "Programme_facultyId_fkey" FOREIGN KEY ("facultyId") REFERENCES "Faculty"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EligibleStudent" ADD CONSTRAINT "EligibleStudent_classListId_fkey" FOREIGN KEY ("classListId") REFERENCES "ClassList"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudentProfile" ADD CONSTRAINT "StudentProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UnitEnrollment" ADD CONSTRAINT "UnitEnrollment_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "StudentProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UnitEnrollment" ADD CONSTRAINT "UnitEnrollment_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "Unit"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExamCard" ADD CONSTRAINT "ExamCard_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "StudentProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExamCard" ADD CONSTRAINT "ExamCard_classListId_fkey" FOREIGN KEY ("classListId") REFERENCES "ClassList"("id") ON DELETE CASCADE ON UPDATE CASCADE;
