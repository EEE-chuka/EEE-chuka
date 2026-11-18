
import {
  InquiryPaymentMethod,
  InquiryPaymentStatus,
  ProductInquiryStatus,
} from "../../generated/prisma/client";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/AppError";
import { getNumericSetting } from "../settings/settings.service";
import {
  normalizeKenyanPhoneNumber,
  sendStkPush,
  queryStkPush,
} from "../payments/daraja.gateway";
import { createAuditLog } from "../audit-logs/audit-logs.writer";



interface InitiateInquiryPaymentInput {
  inquiryId: string;
  sellerId: string;
  phoneNumber: string;
}

export async function initiateInquiryPayment(
  input: InitiateInquiryPaymentInput,
) {
  const inquiry = await prisma.productInquiry.findUnique({
    where: { id: input.inquiryId },
    select: {
      id: true,
      title: true,
      buyerId: true,
      status: true,
    },
  });

  if (!inquiry) {
    throw new AppError("Inquiry not found.", 404, "INQUIRY_NOT_FOUND");
  }

  if (inquiry.buyerId === input.sellerId) {
    throw new AppError(
      "You cannot unlock your own inquiry.",
      403,
      "OWN_INQUIRY",
    );
  }

  if (inquiry.status !== ProductInquiryStatus.OPEN) {
    throw new AppError(
      "This inquiry is no longer open.",
      409,
      "INQUIRY_NOT_OPEN",
    );
  }

  const existingUnlock = await prisma.inquiryUnlock.findUnique({
    where: {
      inquiryId_sellerId: {
        inquiryId: input.inquiryId,
        sellerId: input.sellerId,
      },
    },
    select: { id: true },
  });

  if (existingUnlock) {
    return {
      alreadyUnlocked: true,
      inquiryId: input.inquiryId,
      message: "You have already unlocked this inquiry.",
    };
  }

  const latestPayment = await prisma.inquiryPayment.findFirst({
    where: {
      inquiryId: input.inquiryId,
      sellerId: input.sellerId,
    },
    orderBy: { createdAt: "desc" },
  });

  if (latestPayment?.status === InquiryPaymentStatus.CONFIRMED) {
    throw new AppError(
      "Payment is confirmed, but the unlock record is missing. Contact support.",
      409,
      "UNLOCK_REQUIRES_REVIEW",
    );
  }

  if (
    latestPayment?.status === InquiryPaymentStatus.PENDING &&
    latestPayment.checkoutRequestId
  ) {
    return {
      alreadyUnlocked: false,
      paymentId: latestPayment.id,
      status: latestPayment.status,
      checkoutRequestId: latestPayment.checkoutRequestId,
      amount: latestPayment.amount.toFixed(2),
      currency: latestPayment.currency,
      message: "A payment is already being processed. Check its status.",
    };
  }

  const phoneNumber = normalizeKenyanPhoneNumber(input.phoneNumber);
  const fee = await getNumericSetting("marketplace.inquiry_unlock_fee");

  if (!Number.isFinite(fee) || fee <= 0) {
    throw new AppError(
      "The inquiry unlock fee is not configured correctly.",
      500,
      "INVALID_INQUIRY_UNLOCK_FEE",
    );
  }

  // Save the fee snapshot before initiating STK Push.
  const payment = await prisma.inquiryPayment.create({
    data: {
      inquiryId: inquiry.id,
      sellerId: input.sellerId,
      amount: fee.toFixed(2),
      currency: "KES",
      method: InquiryPaymentMethod.MPESA_STK,
      status: InquiryPaymentStatus.PENDING,
      phoneNumber,
    },
  });

  try {
    const stk = await sendStkPush({
      phoneNumber,
      amount: Number(payment.amount),
      accountReference: `INQ-${payment.id}`.slice(0, 12),
      transactionDescription: "Inquiry contact unlock",
    });

    const updatedPayment = await prisma.inquiryPayment.update({
      where: { id: payment.id },
      data: {
        checkoutRequestId: stk.checkoutRequestId,
        merchantRequestId: stk.merchantRequestId,
      },
    });

    try {
  await prisma.$transaction(async (tx) => {
    await createAuditLog(tx, {
      action: "INQUIRY_PAYMENT_INITIATED",
      entityType: "INQUIRY_PAYMENT",
      entityId: updatedPayment.id,
      description: "Seller initiated an M-Pesa inquiry contact unlock payment.",
      actorId: input.sellerId,
      metadata: {
        inquiryId: inquiry.id,
        inquiryTitle: inquiry.title,
        sellerId: input.sellerId,
        amount: updatedPayment.amount.toString(),
        currency: updatedPayment.currency,
        checkoutRequestId: stk.checkoutRequestId,
        method: InquiryPaymentMethod.MPESA_STK,
      },
    });
  });
} catch (error) {
  console.error(
    "[Inquiry Payment] Failed to record audit log:",
    error
  );
}

    return {
      alreadyUnlocked: false,
      paymentId: updatedPayment.id,
      status: updatedPayment.status,
      checkoutRequestId: updatedPayment.checkoutRequestId,
      amount: updatedPayment.amount.toFixed(2),
      currency: updatedPayment.currency,
      message: stk.message,
    };
  } catch (error) {
    // Keep the pending record for reconciliation if Daraja accepted
    // the request but the application failed to save its response.
    throw error;
  }
}

export async function getInquiryPaymentStatus(
  inquiryId: string,
  sellerId: string,
) {
  const inquiry = await prisma.productInquiry.findUnique({
    where: { id: inquiryId },
    select: {
      id: true,
      buyerId: true,
      status: true,
    },
  });

  if (!inquiry) {
    throw new AppError("Inquiry not found.", 404, "INQUIRY_NOT_FOUND");
  }

  if (inquiry.buyerId === sellerId) {
    throw new AppError(
      "Use the inquiry details endpoint to view your own inquiry.",
      403,
      "OWN_INQUIRY",
    );
  }

  const unlock = await prisma.inquiryUnlock.findUnique({
    where: {
      inquiryId_sellerId: { inquiryId, sellerId },
    },
    select: { id: true, createdAt: true },
  });

  const payment = await prisma.inquiryPayment.findFirst({
    where: { inquiryId, sellerId },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      amount: true,
      currency: true,
      status: true,
      checkoutRequestId: true,
      mpesaReceiptNumber: true,
      paidAt: true,
      verifiedAt: true,
      createdAt: true,
    },
  });

  return {
    inquiryId,
    unlocked: Boolean(unlock),
    unlock,
    payment: payment
      ? {
          ...payment,
          amount: payment.amount.toFixed(2),
        }
      : null,
  };
}


type InquiryDarajaCallback = {
  Body?: {
    stkCallback?: {
      CheckoutRequestID?: string;
      ResultCode?: number | string;
      ResultDesc?: string;
      CallbackMetadata?: {
        Item?: Array<{ Name?: string; Value?: unknown }>;
      };
    };
  };
};

function getInquiryCallbackValue(
  items: Array<{ Name?: string; Value?: unknown }> | undefined,
  name: string,
): unknown {
  return items?.find((item) => item.Name === name)?.Value;
}

export async function processInquiryDarajaCallback(
  payload: InquiryDarajaCallback,
) {
  const callback = payload?.Body?.stkCallback;
  const checkoutRequestId = callback?.CheckoutRequestID;

  if (!callback || !checkoutRequestId) {
    throw new AppError("Invalid Daraja callback payload.", 400);
  }

  const payment = await prisma.inquiryPayment.findUnique({
    where: { checkoutRequestId },
  });

  if (!payment) {
    return {
      accepted: false,
      message: "Unknown inquiry payment checkout request.",
    };
  }

  if (payment.status === InquiryPaymentStatus.CONFIRMED) {
    return {
      accepted: true,
      message: "Inquiry payment already processed.",
    };
  }

  if (payment.status !== InquiryPaymentStatus.PENDING) {
    return {
      accepted: true,
      message: "Inquiry payment is no longer pending.",
    };
  }

  if (Number(callback.ResultCode) !== 0) {
  await prisma.$transaction(async (tx) => {
    const result = await tx.inquiryPayment.updateMany({
      where: {
        id: payment.id,
        status: InquiryPaymentStatus.PENDING,
      },
      data: {
        status: InquiryPaymentStatus.FAILED,
      },
    });

    if (result.count > 0) {
      await createAuditLog(tx, {
        action: "INQUIRY_PAYMENT_FAILED",
        entityType: "INQUIRY_PAYMENT",
        entityId: payment.id,
        description: "Inquiry contact unlock payment failed or was cancelled.",
        actorId: null,
        metadata: {
          inquiryId: payment.inquiryId,
          sellerId: payment.sellerId,
          checkoutRequestId,
          resultCode: callback.ResultCode,
          resultDescription: callback.ResultDesc ?? null,
        },
      });
    }
  });

  return {
    accepted: true,
    message: "Inquiry payment was not completed.",
  };
}

  const items = callback.CallbackMetadata?.Item;
  const amount = Number(getInquiryCallbackValue(items, "Amount"));
  const receipt = getInquiryCallbackValue(items, "MpesaReceiptNumber");
  const phone = getInquiryCallbackValue(items, "PhoneNumber");

  if (
    !Number.isFinite(amount) ||
    amount !== Number(payment.amount) ||
    typeof receipt !== "string" ||
    !receipt.trim() ||
    !payment.phoneNumber ||
    Number(phone) !== Number(payment.phoneNumber)
  ) {
    throw new AppError(
      "Callback details do not match the pending inquiry payment.",
      400,
      "INQUIRY_PAYMENT_MISMATCH",
    );
  }

  let queryResult: Awaited<ReturnType<typeof queryStkPush>>;

  try {
    queryResult = await queryStkPush(checkoutRequestId);
  } catch {
    throw new AppError(
      "Unable to verify the inquiry payment with Daraja. It remains pending.",
      502,
      "DARАJA_VERIFICATION_FAILED",
    );
  }

  if (
    queryResult.ResponseCode !== "0" ||
    Number(queryResult.ResultCode) !== 0
  ) {
    throw new AppError(
      "Daraja has not confirmed successful inquiry payment.",
      409,
      "INQUIRY_PAYMENT_NOT_VERIFIED",
    );
  }

  const paidAt = new Date();

  await prisma.$transaction(async (tx) => {
  const result = await tx.inquiryPayment.updateMany({
    where: {
      id: payment.id,
      status: InquiryPaymentStatus.PENDING,
    },
    data: {
      status: InquiryPaymentStatus.CONFIRMED,
      mpesaReceiptNumber: receipt,
      transactionCode: receipt,
      paidAt,
      verifiedAt: paidAt,
    },
  });

  // Another callback may have processed this payment concurrently.
  if (result.count === 0) {
    return;
  }

  // The composite unique constraint prevents duplicate unlocks.
  const unlock = await tx.inquiryUnlock.upsert({
    where: {
      inquiryId_sellerId: {
        inquiryId: payment.inquiryId,
        sellerId: payment.sellerId,
      },
    },
    create: {
      inquiryId: payment.inquiryId,
      sellerId: payment.sellerId,
      paymentId: payment.id,
    },
    update: {},
  });

  await createAuditLog(tx, {
    action: "INQUIRY_PAYMENT_CONFIRMED",
    entityType: "INQUIRY_PAYMENT",
    entityId: payment.id,
    description: "Inquiry contact unlock payment successfully confirmed.",
    actorId: null,
    metadata: {
      inquiryId: payment.inquiryId,
      sellerId: payment.sellerId,
      amount: payment.amount.toString(),
      currency: payment.currency,
      mpesaReceiptNumber: receipt,
      checkoutRequestId,
    },
  });

  await createAuditLog(tx, {
    action: "INQUIRY_CONTACT_UNLOCKED",
    entityType: "INQUIRY_UNLOCK",
    entityId: unlock.id,
    description: "Seller unlocked buyer contact details after successful payment.",
    actorId: null,
    metadata: {
      inquiryId: payment.inquiryId,
      sellerId: payment.sellerId,
      paymentId: payment.id,
    },
  });
});

  return {
    accepted: true,
    message: "Inquiry payment verified and contact access unlocked.",
  };
}

