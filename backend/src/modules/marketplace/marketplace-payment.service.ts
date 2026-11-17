

import {
  AdvertisementPaymentMethod,
  AdvertisementPaymentStatus,
  ProductStatus,
} from "../../generated/prisma/client";

import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/AppError";
import {
  normalizeKenyanPhoneNumber,
  queryStkPush,
  sendStkPush,
} from "../payments/daraja.gateway";
import { getNumericSetting } from "../settings/settings.service";
import type { StkPushInput } from "./marketplace-payment.validator";

// =====================================================
// INITIATE ADVERTISEMENT PAYMENT
// =====================================================

export async function initiateAdvertisementPayment(
  productId: string,
  sellerId: string,
  input: StkPushInput
) {
  const product = await prisma.product.findFirst({
    where: { id: productId, sellerId },
    include: {
      advertisementPayments: {
        orderBy: { createdAt: "desc" },
        take: 1,
      },
    },
  });

  if (!product) {
    throw new AppError("Product not found.", 404);
  }

  if (
    product.status === ProductStatus.PUBLISHED ||
    product.status === ProductStatus.PENDING_REVIEW ||
    product.status === ProductStatus.SOLD ||
    product.status === ProductStatus.ARCHIVED
  ) {
    throw new AppError(
      "This product is not awaiting its initial listing payment.",
      409
    );
  }

  const latestPayment = product.advertisementPayments[0];

  if (latestPayment?.status === AdvertisementPaymentStatus.CONFIRMED) {
    throw new AppError(
      "The listing payment is already confirmed.",
      409
    );
  }

  if (
    latestPayment?.status === AdvertisementPaymentStatus.PENDING &&
    latestPayment.checkoutRequestId
  ) {
    throw new AppError(
      "A payment request already exists. Check its status before retrying.",
      409
    );
  }

  const phoneNumber = normalizeKenyanPhoneNumber(input.phoneNumber);

  // Reuse a pending record only when Daraja has not yet assigned
  // a checkout ID. Failed attempts receive a new payment record.
  const payment =
    latestPayment?.status === AdvertisementPaymentStatus.PENDING
      ? latestPayment
      : await prisma.advertisementPayment.create({
          data: {
            productId,
            amount: (
              await getNumericSetting("marketplace.advertisement_fee")
            ).toFixed(2),
            currency: "KES",
            method: AdvertisementPaymentMethod.MPESA_STK,
            status: AdvertisementPaymentStatus.PENDING,
          },
        });

  // The amount is a snapshot stored on this payment attempt.
  // Retries of this attempt must use the same amount.
  const amount = Number(payment.amount);

  if (!Number.isSafeInteger(amount) || amount <= 0) {
    throw new AppError(
      "The recorded advertisement payment amount is invalid.",
      500
    );
  }
  console.log("[Marketplace Payment] Initiating STK Push", {
  productId,
  paymentId: payment.id,
  amount,
  phoneNumber,
});
  const stkResponse = await sendStkPush({
    phoneNumber,
    amount,
    accountReference: `EEE${product.id
      .replace(/[^a-zA-Z0-9]/g, "")
      .slice(-9)}`,
    transactionDescription: "Listing fee",
  });
  console.log("[Marketplace Payment] STK Push accepted", {
  paymentId: payment.id,
  checkoutRequestId: stkResponse.checkoutRequestId,
  merchantRequestId: stkResponse.merchantRequestId,
  message: stkResponse.message,
});

  // Persist the Daraja identifiers so the callback can locate
  // this exact payment attempt.
  await prisma.advertisementPayment.update({
    where: { id: payment.id },
    data: {
      method: AdvertisementPaymentMethod.MPESA_STK,
      phoneNumber,
      checkoutRequestId: stkResponse.checkoutRequestId,
      merchantRequestId: stkResponse.merchantRequestId,
    },
  });

  return {
    paymentId: payment.id,
    checkoutRequestId: stkResponse.checkoutRequestId,
    message: stkResponse.message,
    amount: payment.amount.toString(),
    currency: payment.currency,
    paymentStatus: AdvertisementPaymentStatus.PENDING,
  };
}

// =====================================================
// DARAJA CALLBACK TYPES AND HELPERS
// =====================================================

type DarajaCallback = {
  Body?: {
    stkCallback?: {
      CheckoutRequestID?: string;
      ResultCode?: number | string;
      ResultDesc?: string;
      CallbackMetadata?: {
        Item?: Array<{
          Name?: string;
          Value?: unknown;
        }>;
      };
    };
  };
};

function getCallbackValue(
  items: Array<{ Name?: string; Value?: unknown }> | undefined,
  name: string
): unknown {
  return items?.find((item) => item.Name === name)?.Value;
}

// =====================================================
// PROCESS DARAJA CALLBACK
// =====================================================

export async function processDarajaCallback(
  payload: DarajaCallback
) {
  const callback = payload?.Body?.stkCallback;
  const checkoutRequestId = callback?.CheckoutRequestID;
  console.log("[Marketplace Payment] Daraja callback received", {
  checkoutRequestId,
  resultCode: callback?.ResultCode,
  resultDescription: callback?.ResultDesc,
});
  if (!callback || !checkoutRequestId) {
    throw new AppError(
      "Invalid Daraja callback payload.",
      400
    );
  }

  const payment = await prisma.advertisementPayment.findUnique({
    where: { checkoutRequestId },
  });

  if (!payment) {
    return {
      accepted: false,
      message: "Unknown checkout request.",
    };
  }

  // Duplicate successful callbacks must not apply payment twice.
  if (payment.status === AdvertisementPaymentStatus.CONFIRMED) {
    return {
      accepted: true,
      message: "Payment already processed.",
    };
  }

  if (payment.status !== AdvertisementPaymentStatus.PENDING) {
    return {
      accepted: true,
      message: "Payment is no longer pending.",
    };
  }

  // Record unsuccessful attempts without publishing the product.
  if (Number(callback.ResultCode) !== 0) {
    await prisma.advertisementPayment.updateMany({
      where: {
        id: payment.id,
        status: AdvertisementPaymentStatus.PENDING,
      },
      data: {
        status: AdvertisementPaymentStatus.FAILED,
      },
    });

    return {
      accepted: true,
      message: "Payment was not completed.",
    };
  }

  const items = callback.CallbackMetadata?.Item;
  const amount = Number(getCallbackValue(items, "Amount"));
  const receipt = getCallbackValue(items, "MpesaReceiptNumber");
  const phone = getCallbackValue(items, "PhoneNumber");

  if (
    amount !== Number(payment.amount) ||
    typeof receipt !== "string" ||
    !receipt.trim() ||
    Number(phone) !== Number(payment.phoneNumber)
  ) {
    throw new AppError(
      "Callback details do not match the pending payment.",
      400
    );
  }

  // Independently verify the transaction with Daraja.
  // If Daraja is unavailable, the payment remains pending.
  const queryResult = await queryStkPush(checkoutRequestId);
  console.log("[Marketplace Payment] STK query result", {
  checkoutRequestId,
  responseCode: queryResult.ResponseCode,
  resultCode: queryResult.ResultCode,
});
  if (
    queryResult.ResponseCode !== "0" ||
    Number(queryResult.ResultCode) !== 0
  ) {
    throw new AppError(
      "Daraja has not confirmed successful payment.",
      409
    );
  }

  // Read the duration when publication is about to occur.
  const listingDurationDays = await getNumericSetting(
    "marketplace.listing_duration_days"
  );

  if (
    !Number.isSafeInteger(listingDurationDays) ||
    listingDurationDays <= 0
  ) {
    throw new AppError(
      "The configured listing duration is invalid.",
      500
    );
  }

  const publishedAt = new Date();
  const expiresAt = new Date(
    publishedAt.getTime() +
      listingDurationDays * 24 * 60 * 60 * 1000
  );

  // Confirm the payment and publish the product atomically.
  await prisma.$transaction(async (tx) => {
    const result = await tx.advertisementPayment.updateMany({
      where: {
        id: payment.id,
        status: AdvertisementPaymentStatus.PENDING,
      },
      data: {
        status: AdvertisementPaymentStatus.CONFIRMED,
        mpesaReceiptNumber: receipt,
        transactionCode: receipt,
        paidAt: publishedAt,
        verifiedAt: publishedAt,
      },
    });

    // Another callback may have processed the payment first.
    if (result.count === 0) {
      return;
    }

    await tx.product.update({
      where: { id: payment.productId },
      data: {
        status: ProductStatus.PUBLISHED,
        publishedAt,
        expiresAt,
      },
    });
  });

  return {
    accepted: true,
    message: "Payment confirmed and product published.",
  };
}

// =====================================================
// GET ADVERTISEMENT PAYMENT STATUS
// =====================================================


export async function getAdvertisementPaymentStatus(
  productId: string,
  sellerId: string
) {
  const product = await prisma.product.findFirst({
    where: { id: productId, sellerId },
    select: {
      id: true,
      status: true,
      publishedAt: true,
      expiresAt: true,
      advertisementPayments: {
        orderBy: { createdAt: "desc" },
        take: 1,
        select: {
          id: true,
          amount: true,
          currency: true,
          status: true,
          method: true,
          phoneNumber: true,
          checkoutRequestId: true,
          paidAt: true,
          createdAt: true,
        },
      },
    },
  });

  if (!product) {
    throw new AppError("Product not found.", 404);
  }

  let payment = product.advertisementPayments[0] ?? null;

  // Only query Daraja when a pending request has had time to complete.
  const canQueryDaraja =
    payment?.status === AdvertisementPaymentStatus.PENDING &&
    Boolean(payment.checkoutRequestId) &&
    Date.now() - payment.createdAt.getTime() >= 90_000;

  if (canQueryDaraja && payment?.checkoutRequestId) {
    try {
      const queryResult = await queryStkPush(payment.checkoutRequestId);

      const resultCode = Number(queryResult.ResultCode);

      // A non-zero result means the transaction was not completed.
      // Do not change the database for an inconclusive query response.
      if (
        queryResult.ResponseCode === "0" &&
        queryResult.ResultCode !== undefined &&
        Number.isFinite(resultCode) &&
        resultCode !== 0
      ) {
        await prisma.advertisementPayment.updateMany({
          where: {
            id: payment.id,
            status: AdvertisementPaymentStatus.PENDING,
          },
          data: {
            status: AdvertisementPaymentStatus.FAILED,
          },
        });

        payment = {
          ...payment,
          status: AdvertisementPaymentStatus.FAILED,
        };
      }
    } catch (error) {
      // A failed Daraja query must not incorrectly change payment status.
      console.error(
        "[Marketplace Payment] Daraja status query failed:",
        error
      );
    }
  }

  return {
    productId: product.id,
    productStatus: product.status,
    publishedAt: product.publishedAt,
    expiresAt: product.expiresAt,
    payment: payment
      ? {
          id: payment.id,
          amount: payment.amount,
          currency: payment.currency,
          status: payment.status,
          method: payment.method,
          phoneNumber: payment.phoneNumber,
          paidAt: payment.paidAt,
          createdAt: payment.createdAt,
        }
      : null,
  };
}
