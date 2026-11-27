-- Events ecosystem: finance, attendance, certificates, reminders and media albums.

CREATE TYPE "EventFinancialMode" AS ENUM ('REGISTRATION_FEE', 'SAVINGS_GOAL');
CREATE TYPE "EventFinancialStatus" AS ENUM ('PENDING', 'PARTIALLY_PAID', 'PAID', 'OVERDUE', 'CANCELLED', 'REFUNDED');
CREATE TYPE "EventPaymentMethod" AS ENUM ('MPESA_STK', 'MPESA_MANUAL', 'BANK_TRANSFER', 'CASH', 'OTHER');
CREATE TYPE "EventPaymentStatus" AS ENUM ('PENDING', 'CONFIRMED', 'FAILED', 'CANCELLED', 'REFUNDED');
CREATE TYPE "EventPaymentRefundStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'PROCESSED');
CREATE TYPE "EventAttendanceMethod" AS ENUM ('QR_CODE', 'MANUAL', 'IMPORT');
CREATE TYPE "EventCertificateStatus" AS ENUM ('ISSUED', 'REVOKED');

ALTER TABLE "EventRegistration"
  ADD COLUMN "waitlistPosition" INTEGER,
  ADD COLUMN "waitlistedAt" TIMESTAMP(3),
  ADD COLUMN "cancelledAt" TIMESTAMP(3),
  ADD COLUMN "cancellationReason" TEXT;

ALTER TABLE "EventResource"
  ADD COLUMN "albumId" TEXT;

CREATE TABLE "EventFinancialConfig" (
  "id" TEXT NOT NULL,
  "eventId" TEXT NOT NULL,
  "mode" "EventFinancialMode" NOT NULL,
  "targetAmount" DECIMAL(10,2) NOT NULL,
  "currency" TEXT NOT NULL DEFAULT 'KES',
  "minimumDeposit" DECIMAL(10,2),
  "allowInstallments" BOOLEAN NOT NULL DEFAULT true,
  "dueAt" TIMESTAMP(3),
  "refundPolicy" TEXT,
  "allowSavings" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "EventFinancialConfig_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "EventFinancialAccount" (
  "id" TEXT NOT NULL,
  "eventId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "registrationId" TEXT,
  "mode" "EventFinancialMode" NOT NULL,
  "targetAmount" DECIMAL(10,2) NOT NULL,
  "minimumDeposit" DECIMAL(10,2),
  "currency" TEXT NOT NULL DEFAULT 'KES',
  "allowInstallments" BOOLEAN NOT NULL DEFAULT true,
  "dueAt" TIMESTAMP(3),
  "status" "EventFinancialStatus" NOT NULL DEFAULT 'PENDING',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "EventFinancialAccount_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "EventPayment" (
  "id" TEXT NOT NULL,
  "accountId" TEXT NOT NULL,
  "amount" DECIMAL(10,2) NOT NULL,
  "currency" TEXT NOT NULL DEFAULT 'KES',
  "method" "EventPaymentMethod" NOT NULL,
  "status" "EventPaymentStatus" NOT NULL DEFAULT 'PENDING',
  "phoneNumber" TEXT,
  "checkoutRequestId" TEXT,
  "merchantRequestId" TEXT,
  "mpesaReceiptNumber" TEXT,
  "transactionCode" TEXT,
  "paidAt" TIMESTAMP(3),
  "verifiedAt" TIMESTAMP(3),
  "verifiedById" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "EventPayment_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "EventPaymentRefund" (
  "id" TEXT NOT NULL,
  "paymentId" TEXT NOT NULL,
  "amount" DECIMAL(10,2) NOT NULL,
  "reason" TEXT NOT NULL,
  "status" "EventPaymentRefundStatus" NOT NULL DEFAULT 'PENDING',
  "reference" TEXT,
  "requestedById" TEXT NOT NULL,
  "reviewedById" TEXT,
  "reviewedAt" TIMESTAMP(3),
  "processedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "EventPaymentRefund_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "EventAttendance" (
  "id" TEXT NOT NULL,
  "eventId" TEXT NOT NULL,
  "registrationId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "method" "EventAttendanceMethod" NOT NULL,
  "checkedInAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "checkedInById" TEXT,
  "notes" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "EventAttendance_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "EventCertificateConfig" (
  "id" TEXT NOT NULL,
  "eventId" TEXT NOT NULL,
  "enabled" BOOLEAN NOT NULL DEFAULT false,
  "requireAttendance" BOOLEAN NOT NULL DEFAULT true,
  "minimumAttendancePercent" INTEGER NOT NULL DEFAULT 100,
  "certificateTitle" TEXT NOT NULL DEFAULT 'Certificate of Participation',
  "issuerName" TEXT,
  "signerName" TEXT,
  "signatureUrl" TEXT,
  "backgroundUrl" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "EventCertificateConfig_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "EventCertificate" (
  "id" TEXT NOT NULL,
  "eventId" TEXT NOT NULL,
  "registrationId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "certificateNumber" TEXT NOT NULL,
  "verificationCode" TEXT NOT NULL,
  "status" "EventCertificateStatus" NOT NULL DEFAULT 'ISSUED',
  "fileUrl" TEXT,
  "publicId" TEXT,
  "issuedById" TEXT,
  "issuedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "revokedAt" TIMESTAMP(3),
  "revocationReason" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "EventCertificate_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "EventReminder" (
  "id" TEXT NOT NULL,
  "eventId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "remindAt" TIMESTAMP(3) NOT NULL,
  "sentAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "EventReminder_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "EventAlbum" (
  "id" TEXT NOT NULL,
  "eventId" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "description" TEXT,
  "coverImageUrl" TEXT,
  "isPublished" BOOLEAN NOT NULL DEFAULT false,
  "createdById" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "EventAlbum_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "EventFinancialConfig_eventId_key" ON "EventFinancialConfig"("eventId");
CREATE UNIQUE INDEX "EventFinancialAccount_registrationId_key" ON "EventFinancialAccount"("registrationId");
CREATE UNIQUE INDEX "EventFinancialAccount_eventId_userId_mode_key" ON "EventFinancialAccount"("eventId", "userId", "mode");
CREATE INDEX "EventFinancialAccount_eventId_status_idx" ON "EventFinancialAccount"("eventId", "status");
CREATE INDEX "EventFinancialAccount_userId_status_idx" ON "EventFinancialAccount"("userId", "status");
CREATE INDEX "EventFinancialAccount_dueAt_status_idx" ON "EventFinancialAccount"("dueAt", "status");
CREATE UNIQUE INDEX "EventPayment_checkoutRequestId_key" ON "EventPayment"("checkoutRequestId");
CREATE UNIQUE INDEX "EventPayment_mpesaReceiptNumber_key" ON "EventPayment"("mpesaReceiptNumber");
CREATE UNIQUE INDEX "EventPayment_transactionCode_key" ON "EventPayment"("transactionCode");
CREATE INDEX "EventPayment_accountId_status_idx" ON "EventPayment"("accountId", "status");
CREATE INDEX "EventPayment_status_createdAt_idx" ON "EventPayment"("status", "createdAt");
CREATE INDEX "EventPaymentRefund_paymentId_status_idx" ON "EventPaymentRefund"("paymentId", "status");
CREATE INDEX "EventPaymentRefund_status_createdAt_idx" ON "EventPaymentRefund"("status", "createdAt");
CREATE UNIQUE INDEX "EventAttendance_registrationId_key" ON "EventAttendance"("registrationId");
CREATE UNIQUE INDEX "EventAttendance_eventId_userId_key" ON "EventAttendance"("eventId", "userId");
CREATE INDEX "EventAttendance_eventId_checkedInAt_idx" ON "EventAttendance"("eventId", "checkedInAt");
CREATE UNIQUE INDEX "EventCertificateConfig_eventId_key" ON "EventCertificateConfig"("eventId");
CREATE UNIQUE INDEX "EventCertificate_registrationId_key" ON "EventCertificate"("registrationId");
CREATE UNIQUE INDEX "EventCertificate_certificateNumber_key" ON "EventCertificate"("certificateNumber");
CREATE UNIQUE INDEX "EventCertificate_verificationCode_key" ON "EventCertificate"("verificationCode");
CREATE INDEX "EventCertificate_eventId_status_idx" ON "EventCertificate"("eventId", "status");
CREATE INDEX "EventCertificate_userId_issuedAt_idx" ON "EventCertificate"("userId", "issuedAt");
CREATE UNIQUE INDEX "EventReminder_eventId_userId_remindAt_key" ON "EventReminder"("eventId", "userId", "remindAt");
CREATE INDEX "EventReminder_remindAt_sentAt_idx" ON "EventReminder"("remindAt", "sentAt");
CREATE INDEX "EventAlbum_eventId_isPublished_createdAt_idx" ON "EventAlbum"("eventId", "isPublished", "createdAt");

ALTER TABLE "EventFinancialConfig" ADD CONSTRAINT "EventFinancialConfig_eventId_fkey"
  FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "EventFinancialAccount" ADD CONSTRAINT "EventFinancialAccount_eventId_fkey"
  FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "EventFinancialAccount" ADD CONSTRAINT "EventFinancialAccount_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "EventFinancialAccount" ADD CONSTRAINT "EventFinancialAccount_registrationId_fkey"
  FOREIGN KEY ("registrationId") REFERENCES "EventRegistration"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "EventPayment" ADD CONSTRAINT "EventPayment_accountId_fkey"
  FOREIGN KEY ("accountId") REFERENCES "EventFinancialAccount"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "EventPayment" ADD CONSTRAINT "EventPayment_verifiedById_fkey"
  FOREIGN KEY ("verifiedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "EventPaymentRefund" ADD CONSTRAINT "EventPaymentRefund_paymentId_fkey"
  FOREIGN KEY ("paymentId") REFERENCES "EventPayment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "EventPaymentRefund" ADD CONSTRAINT "EventPaymentRefund_requestedById_fkey"
  FOREIGN KEY ("requestedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "EventPaymentRefund" ADD CONSTRAINT "EventPaymentRefund_reviewedById_fkey"
  FOREIGN KEY ("reviewedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "EventAttendance" ADD CONSTRAINT "EventAttendance_eventId_fkey"
  FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "EventAttendance" ADD CONSTRAINT "EventAttendance_registrationId_fkey"
  FOREIGN KEY ("registrationId") REFERENCES "EventRegistration"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "EventAttendance" ADD CONSTRAINT "EventAttendance_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "EventAttendance" ADD CONSTRAINT "EventAttendance_checkedInById_fkey"
  FOREIGN KEY ("checkedInById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "EventCertificateConfig" ADD CONSTRAINT "EventCertificateConfig_eventId_fkey"
  FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "EventCertificate" ADD CONSTRAINT "EventCertificate_eventId_fkey"
  FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "EventCertificate" ADD CONSTRAINT "EventCertificate_registrationId_fkey"
  FOREIGN KEY ("registrationId") REFERENCES "EventRegistration"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "EventCertificate" ADD CONSTRAINT "EventCertificate_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "EventCertificate" ADD CONSTRAINT "EventCertificate_issuedById_fkey"
  FOREIGN KEY ("issuedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "EventReminder" ADD CONSTRAINT "EventReminder_eventId_fkey"
  FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "EventReminder" ADD CONSTRAINT "EventReminder_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "EventAlbum" ADD CONSTRAINT "EventAlbum_eventId_fkey"
  FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "EventAlbum" ADD CONSTRAINT "EventAlbum_createdById_fkey"
  FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "EventResource" ADD CONSTRAINT "EventResource_albumId_fkey"
  FOREIGN KEY ("albumId") REFERENCES "EventAlbum"("id") ON DELETE SET NULL ON UPDATE CASCADE;
