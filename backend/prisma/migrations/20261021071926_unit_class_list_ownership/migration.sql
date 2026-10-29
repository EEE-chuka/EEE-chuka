
-- Remove test records that depend on Unit.
DELETE FROM "AcademicResource";
DELETE FROM "UnitEnrollment";
DELETE FROM "TimetableEntry";
DELETE FROM "ExamEntry";

-- Remove existing test units.
DELETE FROM "Unit";

-- Remove the old Unit constraints and indexes.
ALTER TABLE "Unit"
DROP CONSTRAINT IF EXISTS "Unit_programmeId_fkey";

DROP INDEX IF EXISTS "Unit_code_programmeId_key";
DROP INDEX IF EXISTS "Unit_programmeId_idx";

-- Change Unit ownership to ClassList.
ALTER TABLE "Unit"
DROP COLUMN "programmeId",
DROP COLUMN "semester",
DROP COLUMN "yearOfStudy",
ADD COLUMN "classListId" TEXT NOT NULL;

-- Create the new indexes.
CREATE INDEX "Unit_classListId_idx"
ON "Unit"("classListId");

CREATE UNIQUE INDEX "Unit_code_classListId_key"
ON "Unit"("code", "classListId");

-- Add the new foreign key.
ALTER TABLE "Unit"
ADD CONSTRAINT "Unit_classListId_fkey"
FOREIGN KEY ("classListId")
REFERENCES "ClassList"("id")
ON DELETE RESTRICT
ON UPDATE CASCADE;