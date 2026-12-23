/*
  Warnings:

  - You are about to drop the column `filePath` on the `ExamCard` table. All the data in the column will be lost.
  - Added the required column `cloudinaryPublicId` to the `ExamCard` table without a default value. This is not possible if the table is not empty.
  - Added the required column `cloudinaryUrl` to the `ExamCard` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "ExamCard" DROP COLUMN "filePath",
ADD COLUMN     "cloudinaryPublicId" TEXT NOT NULL,
ADD COLUMN     "cloudinaryUrl" TEXT NOT NULL;
