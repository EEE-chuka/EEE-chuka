import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/AppError";
import {
  processDarajaCallback as processMarketplaceDarajaCallback,
} from "../marketplace/marketplace-payment.service";
import { processInquiryDarajaCallback } from "../inquiries/inquiry-payment.service";
import { processEventDarajaCallback } from "../content/event-ecosystem.service";

export async function processDarajaCallbackByCheckout(payload: unknown) {
  const body = payload as {
    Body?: { stkCallback?: { CheckoutRequestID?: string } };
  };
  const checkoutRequestId = body?.Body?.stkCallback?.CheckoutRequestID;
  if (typeof checkoutRequestId !== "string" || !checkoutRequestId.trim()) {
    throw new AppError("Invalid Daraja callback payload.", 400, "INVALID_DARAJA_CALLBACK");
  }

  const [marketplacePayment, inquiryPayment, eventPayment] = await Promise.all([
    prisma.advertisementPayment.findUnique({ where: { checkoutRequestId }, select: { id: true } }),
    prisma.inquiryPayment.findUnique({ where: { checkoutRequestId }, select: { id: true } }),
    prisma.eventPayment.findUnique({ where: { checkoutRequestId }, select: { id: true } }),
  ]);

  const matchedCount = [marketplacePayment, inquiryPayment, eventPayment].filter(Boolean).length;
  if (matchedCount > 1) {
    throw new AppError("The checkout request matches multiple payment records.", 409, "AMBIGUOUS_CHECKOUT_REQUEST");
  }
  if (marketplacePayment) {
    return processMarketplaceDarajaCallback(payload as Parameters<typeof processMarketplaceDarajaCallback>[0]);
  }
  if (inquiryPayment) {
    return processInquiryDarajaCallback(payload as Parameters<typeof processInquiryDarajaCallback>[0]);
  }
  if (eventPayment) {
    return processEventDarajaCallback(payload);
  }
  return { accepted: false, message: "Unknown checkout request." };
}
