-- CreateEnum
CREATE TYPE "TimetableEntryStatus" AS ENUM ('SCHEDULED', 'CANCELLED', 'BOUNCED', 'RESCHEDULED');

-- CreateEnum
CREATE TYPE "DayOfWeek" AS ENUM ('MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY');

-- CreateTable
CREATE TABLE "TimetableEntry" (
    "id" TEXT NOT NULL,
    "classListId" TEXT NOT NULL,
    "unitId" TEXT NOT NULL,
    "dayOfWeek" "DayOfWeek" NOT NULL,
    "startTime" TEXT NOT NULL,
    "endTime" TEXT NOT NULL,
    "venue" TEXT,
    "lecturer" TEXT,
    "status" "TimetableEntryStatus" NOT NULL DEFAULT 'SCHEDULED',
    "statusNote" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TimetableEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ExamEntry" (
    "id" TEXT NOT NULL,
    "classListId" TEXT NOT NULL,
    "unitId" TEXT NOT NULL,
    "examDate" TIMESTAMP(3) NOT NULL,
    "startTime" TEXT NOT NULL,
    "endTime" TEXT NOT NULL,
    "venue" TEXT NOT NULL,
    "status" "TimetableEntryStatus" NOT NULL DEFAULT 'SCHEDULED',
    "statusNote" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ExamEntry_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "TimetableEntry_classListId_idx" ON "TimetableEntry"("classListId");

-- CreateIndex
CREATE INDEX "TimetableEntry_unitId_idx" ON "TimetableEntry"("unitId");

-- CreateIndex
CREATE INDEX "TimetableEntry_dayOfWeek_idx" ON "TimetableEntry"("dayOfWeek");

-- CreateIndex
CREATE INDEX "ExamEntry_classListId_idx" ON "ExamEntry"("classListId");

-- CreateIndex
CREATE INDEX "ExamEntry_unitId_idx" ON "ExamEntry"("unitId");

-- CreateIndex
CREATE INDEX "ExamEntry_examDate_idx" ON "ExamEntry"("examDate");

-- AddForeignKey
ALTER TABLE "TimetableEntry" ADD CONSTRAINT "TimetableEntry_classListId_fkey" FOREIGN KEY ("classListId") REFERENCES "ClassList"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TimetableEntry" ADD CONSTRAINT "TimetableEntry_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "Unit"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExamEntry" ADD CONSTRAINT "ExamEntry_classListId_fkey" FOREIGN KEY ("classListId") REFERENCES "ClassList"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExamEntry" ADD CONSTRAINT "ExamEntry_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "Unit"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
