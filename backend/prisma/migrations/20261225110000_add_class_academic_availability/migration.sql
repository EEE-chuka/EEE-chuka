CREATE TABLE "ClassAcademicAvailability" (
  "id" TEXT NOT NULL,
  "classListId" TEXT NOT NULL,
  "classTimetableEnabled" BOOLEAN NOT NULL DEFAULT false,
  "catTimetableEnabled" BOOLEAN NOT NULL DEFAULT false,
  "examTimetableEnabled" BOOLEAN NOT NULL DEFAULT false,
  "examCardsEnabled" BOOLEAN NOT NULL DEFAULT false,
  "updatedById" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ClassAcademicAvailability_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ClassAcademicAvailability_classListId_key"
  ON "ClassAcademicAvailability"("classListId");
CREATE INDEX "ClassAcademicAvailability_updatedById_idx"
  ON "ClassAcademicAvailability"("updatedById");

ALTER TABLE "ClassAcademicAvailability"
  ADD CONSTRAINT "ClassAcademicAvailability_classListId_fkey"
  FOREIGN KEY ("classListId") REFERENCES "ClassList"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "ClassAcademicAvailability"
  ADD CONSTRAINT "ClassAcademicAvailability_updatedById_fkey"
  FOREIGN KEY ("updatedById") REFERENCES "User"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;
