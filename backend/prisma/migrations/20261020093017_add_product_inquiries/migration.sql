-- CreateEnum
CREATE TYPE "ProductInquiryStatus" AS ENUM ('OPEN', 'FULFILLED', 'CLOSED', 'REMOVED');

-- CreateEnum
CREATE TYPE "InquiryPaymentStatus" AS ENUM ('PENDING', 'CONFIRMED', 'FAILED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "InquiryPaymentMethod" AS ENUM ('MPESA_STK');

-- CreateTable
CREATE TABLE "ProductInquiry" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "category" "ProductCategory" NOT NULL DEFAULT 'OTHER',
    "contactName" TEXT NOT NULL,
    "contactPhone" TEXT NOT NULL,
    "whatsappNumber" TEXT,
    "status" "ProductInquiryStatus" NOT NULL DEFAULT 'OPEN',
    "buyerId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProductInquiry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InquiryPayment" (
    "id" TEXT NOT NULL,
    "inquiryId" TEXT NOT NULL,
    "sellerId" TEXT NOT NULL,
    "amount" DECIMAL(10,2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'KES',
    "method" "InquiryPaymentMethod" NOT NULL DEFAULT 'MPESA_STK',
    "status" "InquiryPaymentStatus" NOT NULL DEFAULT 'PENDING',
    "phoneNumber" TEXT,
    "checkoutRequestId" TEXT,
    "merchantRequestId" TEXT,
    "mpesaReceiptNumber" TEXT,
    "transactionCode" TEXT,
    "paidAt" TIMESTAMP(3),
    "verifiedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "InquiryPayment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InquiryUnlock" (
    "id" TEXT NOT NULL,
    "inquiryId" TEXT NOT NULL,
    "sellerId" TEXT NOT NULL,
    "paymentId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "InquiryUnlock_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ProductInquiry_status_createdAt_idx" ON "ProductInquiry"("status", "createdAt");

-- CreateIndex
CREATE INDEX "ProductInquiry_buyerId_status_idx" ON "ProductInquiry"("buyerId", "status");

-- CreateIndex
CREATE INDEX "ProductInquiry_category_status_idx" ON "ProductInquiry"("category", "status");

-- CreateIndex
CREATE UNIQUE INDEX "InquiryPayment_checkoutRequestId_key" ON "InquiryPayment"("checkoutRequestId");

-- CreateIndex
CREATE UNIQUE INDEX "InquiryPayment_mpesaReceiptNumber_key" ON "InquiryPayment"("mpesaReceiptNumber");

-- CreateIndex
CREATE UNIQUE INDEX "InquiryPayment_transactionCode_key" ON "InquiryPayment"("transactionCode");

-- CreateIndex
CREATE INDEX "InquiryPayment_inquiryId_sellerId_status_idx" ON "InquiryPayment"("inquiryId", "sellerId", "status");

-- CreateIndex
CREATE INDEX "InquiryPayment_sellerId_status_idx" ON "InquiryPayment"("sellerId", "status");

-- CreateIndex
CREATE INDEX "InquiryPayment_status_createdAt_idx" ON "InquiryPayment"("status", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "InquiryUnlock_paymentId_key" ON "InquiryUnlock"("paymentId");

-- CreateIndex
CREATE INDEX "InquiryUnlock_sellerId_createdAt_idx" ON "InquiryUnlock"("sellerId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "InquiryUnlock_inquiryId_sellerId_key" ON "InquiryUnlock"("inquiryId", "sellerId");

-- AddForeignKey
ALTER TABLE "ProductInquiry" ADD CONSTRAINT "ProductInquiry_buyerId_fkey" FOREIGN KEY ("buyerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InquiryPayment" ADD CONSTRAINT "InquiryPayment_inquiryId_fkey" FOREIGN KEY ("inquiryId") REFERENCES "ProductInquiry"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InquiryPayment" ADD CONSTRAINT "InquiryPayment_sellerId_fkey" FOREIGN KEY ("sellerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InquiryUnlock" ADD CONSTRAINT "InquiryUnlock_inquiryId_fkey" FOREIGN KEY ("inquiryId") REFERENCES "ProductInquiry"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InquiryUnlock" ADD CONSTRAINT "InquiryUnlock_sellerId_fkey" FOREIGN KEY ("sellerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InquiryUnlock" ADD CONSTRAINT "InquiryUnlock_paymentId_fkey" FOREIGN KEY ("paymentId") REFERENCES "InquiryPayment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
