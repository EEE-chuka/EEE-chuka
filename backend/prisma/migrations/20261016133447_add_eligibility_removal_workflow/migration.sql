-- CreateEnum
CREATE TYPE "EligibilityStatus" AS ENUM ('ELIGIBLE', 'REVOCATION_PENDING', 'REVOKED');

-- CreateEnum
CREATE TYPE "EligibilityRemovalRequestStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- AlterTable
ALTER TABLE "EligibleStudent" ADD COLUMN     "eligibilityStatus" "EligibilityStatus" NOT NULL DEFAULT 'ELIGIBLE',
ADD COLUMN     "revokedAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "EligibilityRemovalRequest" (
    "id" TEXT NOT NULL,
    "eligibleStudentId" TEXT NOT NULL,
    "requestedById" TEXT NOT NULL,
    "reviewedById" TEXT,
    "reason" TEXT,
    "reviewNote" TEXT,
    "status" "EligibilityRemovalRequestStatus" NOT NULL DEFAULT 'PENDING',
    "reviewedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EligibilityRemovalRequest_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "EligibilityRemovalRequest_eligibleStudentId_status_idx" ON "EligibilityRemovalRequest"("eligibleStudentId", "status");

-- CreateIndex
CREATE INDEX "EligibilityRemovalRequest_status_createdAt_idx" ON "EligibilityRemovalRequest"("status", "createdAt");

-- CreateIndex
CREATE INDEX "EligibilityRemovalRequest_requestedById_idx" ON "EligibilityRemovalRequest"("requestedById");

-- CreateIndex
CREATE INDEX "EligibilityRemovalRequest_reviewedById_idx" ON "EligibilityRemovalRequest"("reviewedById");

-- CreateIndex
CREATE INDEX "EligibleStudent_eligibilityStatus_idx" ON "EligibleStudent"("eligibilityStatus");

-- AddForeignKey
ALTER TABLE "EligibilityRemovalRequest" ADD CONSTRAINT "EligibilityRemovalRequest_eligibleStudentId_fkey" FOREIGN KEY ("eligibleStudentId") REFERENCES "EligibleStudent"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EligibilityRemovalRequest" ADD CONSTRAINT "EligibilityRemovalRequest_requestedById_fkey" FOREIGN KEY ("requestedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EligibilityRemovalRequest" ADD CONSTRAINT "EligibilityRemovalRequest_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
