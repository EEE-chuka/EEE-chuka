/*
  Warnings:

  - The values [DOWNLOADED,PRINTED,STAMPED,COLLECTED] on the enum `ExamCardStatus` will be removed. If these variants are still used in the database, this will fail.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "ExamCardStatus_new" AS ENUM ('SUBMITTED', 'PROCESSED');
ALTER TABLE "public"."ExamCard" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "ExamCard" ALTER COLUMN "status" TYPE "ExamCardStatus_new" USING ("status"::text::"ExamCardStatus_new");
ALTER TYPE "ExamCardStatus" RENAME TO "ExamCardStatus_old";
ALTER TYPE "ExamCardStatus_new" RENAME TO "ExamCardStatus";
DROP TYPE "public"."ExamCardStatus_old";
ALTER TABLE "ExamCard" ALTER COLUMN "status" SET DEFAULT 'SUBMITTED';
COMMIT;
