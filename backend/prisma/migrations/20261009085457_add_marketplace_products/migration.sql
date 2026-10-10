-- CreateEnum
CREATE TYPE "ProductCategory" AS ENUM ('MERCHANDISE', 'ELECTRONICS', 'ACCESSORIES', 'BOOKS', 'SERVICES', 'OTHER');

-- CreateEnum
CREATE TYPE "ProductStatus" AS ENUM ('DRAFT', 'PENDING_PAYMENT', 'PENDING_REVIEW', 'PUBLISHED', 'SOLD', 'EXPIRED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "AdvertisementPaymentStatus" AS ENUM ('PENDING', 'CONFIRMED', 'FAILED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "AdvertisementPaymentMethod" AS ENUM ('MPESA_STK', 'MPESA_MANUAL');

-- CreateTable
CREATE TABLE "Product" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "price" DECIMAL(10,2) NOT NULL,
    "category" "ProductCategory" NOT NULL DEFAULT 'OTHER',
    "imageUrls" TEXT[],
    "whatsappNumber" TEXT NOT NULL,
    "status" "ProductStatus" NOT NULL DEFAULT 'DRAFT',
    "publishedAt" TIMESTAMP(3),
    "expiresAt" TIMESTAMP(3),
    "sellerId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Product_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AdvertisementPayment" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "amount" DECIMAL(10,2) NOT NULL DEFAULT 50.00,
    "currency" TEXT NOT NULL DEFAULT 'KES',
    "method" "AdvertisementPaymentMethod" NOT NULL,
    "status" "AdvertisementPaymentStatus" NOT NULL DEFAULT 'PENDING',
    "phoneNumber" TEXT,
    "checkoutRequestId" TEXT,
    "merchantRequestId" TEXT,
    "mpesaReceiptNumber" TEXT,
    "transactionCode" TEXT,
    "verifiedAt" TIMESTAMP(3),
    "verifiedById" TEXT,
    "paidAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AdvertisementPayment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Product_sellerId_idx" ON "Product"("sellerId");

-- CreateIndex
CREATE INDEX "Product_status_expiresAt_idx" ON "Product"("status", "expiresAt");

-- CreateIndex
CREATE INDEX "Product_category_status_idx" ON "Product"("category", "status");

-- CreateIndex
CREATE INDEX "Product_createdAt_idx" ON "Product"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "AdvertisementPayment_checkoutRequestId_key" ON "AdvertisementPayment"("checkoutRequestId");

-- CreateIndex
CREATE UNIQUE INDEX "AdvertisementPayment_mpesaReceiptNumber_key" ON "AdvertisementPayment"("mpesaReceiptNumber");

-- CreateIndex
CREATE UNIQUE INDEX "AdvertisementPayment_transactionCode_key" ON "AdvertisementPayment"("transactionCode");

-- CreateIndex
CREATE INDEX "AdvertisementPayment_productId_status_idx" ON "AdvertisementPayment"("productId", "status");

-- CreateIndex
CREATE INDEX "AdvertisementPayment_status_createdAt_idx" ON "AdvertisementPayment"("status", "createdAt");

-- AddForeignKey
ALTER TABLE "Product" ADD CONSTRAINT "Product_sellerId_fkey" FOREIGN KEY ("sellerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AdvertisementPayment" ADD CONSTRAINT "AdvertisementPayment_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;
