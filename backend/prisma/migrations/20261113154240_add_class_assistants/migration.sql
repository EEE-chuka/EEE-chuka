-- CreateEnum
CREATE TYPE "ClassAssistantPermission" AS ENUM ('VIEW_CLASS', 'MANAGE_STUDENTS', 'MANAGE_UNITS', 'MANAGE_TIMETABLE', 'MANAGE_EXAMS', 'MANAGE_RESOURCES', 'VIEW_EXAM_CARDS', 'MANAGE_ASSISTANTS');

-- CreateTable
CREATE TABLE "ClassAssistant" (
    "id" TEXT NOT NULL,
    "classListId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "permissions" "ClassAssistantPermission"[] DEFAULT ARRAY[]::"ClassAssistantPermission"[],
    "appointedById" TEXT NOT NULL,
    "appointedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "revokedAt" TIMESTAMP(3),
    "isActive" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "ClassAssistant_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ClassAssistant_userId_key" ON "ClassAssistant"("userId");

-- CreateIndex
CREATE INDEX "ClassAssistant_classListId_isActive_idx" ON "ClassAssistant"("classListId", "isActive");

-- CreateIndex
CREATE INDEX "ClassAssistant_appointedById_idx" ON "ClassAssistant"("appointedById");

-- CreateIndex
CREATE INDEX "ClassAssistant_isActive_idx" ON "ClassAssistant"("isActive");

-- AddForeignKey
ALTER TABLE "ClassAssistant" ADD CONSTRAINT "ClassAssistant_classListId_fkey" FOREIGN KEY ("classListId") REFERENCES "ClassList"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClassAssistant" ADD CONSTRAINT "ClassAssistant_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClassAssistant" ADD CONSTRAINT "ClassAssistant_appointedById_fkey" FOREIGN KEY ("appointedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
