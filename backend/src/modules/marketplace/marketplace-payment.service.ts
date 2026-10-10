
import axios from "axios";

import {
  AdvertisementPaymentMethod,
  AdvertisementPaymentStatus,
  ProductStatus,
} from "../../generated/prisma/client";

import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/AppError";
import type { StkPushInput } from "./marketplace-payment.validator";

const ADVERTISEMENT_FEE = 50;
const LISTING_DURATION_DAYS = 7;

const SANDBOX_URL = "https://sandbox.safaricom.co.ke";
const PRODUCTION_URL = "https://api.safaricom.co.ke";

let cachedAccessToken: string | undefined;
let tokenExpiresAt = 0;

function getDarajaConfig() {
  const environment = process.env.DARAJA_ENV ?? "sandbox";

  if (environment !== "sandbox" && environment !== "production") {
    throw new AppError("Invalid DARAJA_ENV configuration.", 500);
  }

  const consumerKey = process.env.DARAJA_CONSUMER_KEY;
  const consumerSecret = process.env.DARAJA_CONSUMER_SECRET;
  const shortcode = process.env.DARAJA_SHORTCODE;
  const passkey = process.env.DARAJA_PASSKEY;
  const callbackUrl = process.env.DARAJA_CALLBACK_URL;

  if (
    !consumerKey ||
    !consumerSecret ||
    !shortcode ||
    !passkey ||
    !callbackUrl
  ) {
    throw new AppError("Daraja environment variables are incomplete.", 500);
  }

  let parsedCallbackUrl: URL;

  try {
    parsedCallbackUrl = new URL(callbackUrl);
  } catch {
    throw new AppError("DARAJA_CALLBACK_URL is invalid.", 500);
  }

  if (parsedCallbackUrl.protocol !== "https:") {
    throw new AppError("The Daraja callback URL must use HTTPS.", 500);
  }

  return {
    environment,
    baseUrl:
      environment === "sandbox" ? SANDBOX_URL : PRODUCTION_URL,
    consumerKey,
    consumerSecret,
    shortcode,
    passkey,
    callbackUrl,
    transactionType:
      process.env.DARAJA_TRANSACTION_TYPE ??
      (environment === "sandbox"
        ? "CustomerPayBillOnline"
        : "CustomerBuyGoodsOnline"),
  };
}

async function getAccessToken(): Promise<string> {
  if (cachedAccessToken && Date.now() < tokenExpiresAt) {
    return cachedAccessToken;
  }

  const config = getDarajaConfig();
  const credentials = Buffer.from(
    `${config.consumerKey}:${config.consumerSecret}`
  ).toString("base64");

  try {
    const response = await axios.get<{
      access_token?: string;
      expires_in?: string | number;
    }>(
      `${config.baseUrl}/oauth/v1/generate?grant_type=client_credentials`,
      {
        headers: {
          Authorization: `Basic ${credentials}`,
          Accept: "application/json",
        },
        timeout: 15000,
      }
    );

    if (!response.data.access_token) {
      throw new Error("Daraja did not return an access token.");
    }

    cachedAccessToken = response.data.access_token;

    const expiresIn = Number(response.data.expires_in) || 3600;
    tokenExpiresAt = Date.now() + Math.max(expiresIn - 60, 60) * 1000;

    return cachedAccessToken;
  } catch {
    throw new AppError(
      "Unable to authenticate with Daraja. Check your sandbox credentials and API access.",
      502
    );
  }
}

function getNairobiTimestamp(): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Nairobi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());

  const values = Object.fromEntries(
    parts.map((part) => [part.type, part.value])
  );

  return (
    values.year +
    values.month +
    values.day +
    values.hour +
    values.minute +
    values.second
  );
}

function normalizePhoneNumber(phone: string): string {
  const digits = phone.replace(/\D/g, "");

  if (digits.startsWith("254")) {
    return digits;
  }

  if (digits.startsWith("0")) {
    return `254${digits.slice(1)}`;
  }

  throw new AppError("Invalid Kenyan phone number.", 400);
}

function createStkPassword(shortcode: string, passkey: string, timestamp: string) {
  return Buffer.from(`${shortcode}${passkey}${timestamp}`).toString("base64");
}

async function sendStkPush(phoneNumber: string, productId: string) {
  const config = getDarajaConfig();
  const accessToken = await getAccessToken();
  const timestamp = getNairobiTimestamp();

  const password = createStkPassword(
    config.shortcode,
    config.passkey,
    timestamp
  );

  try {
    const response = await axios.post<{
      ResponseCode?: string;
      ResponseDescription?: string;
      CustomerMessage?: string;
      CheckoutRequestID?: string;
      MerchantRequestID?: string;
    }>(
      `${config.baseUrl}/mpesa/stkpush/v1/processrequest`,
      {
        BusinessShortCode: config.shortcode,
        Password: password,
        Timestamp: timestamp,
        TransactionType: config.transactionType,
        Amount: ADVERTISEMENT_FEE,
        PartyA: phoneNumber,
        PartyB: config.shortcode,
        PhoneNumber: phoneNumber,
        CallBackURL: config.callbackUrl,
        AccountReference: `EEE${productId.replace(/[^a-zA-Z0-9]/g, "").slice(-9)}`,
        TransactionDesc: "Listing fee",
      },
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        timeout: 30000,
      }
    );

    const data = response.data;

    if (
      data.ResponseCode !== "0" ||
      !data.CheckoutRequestID ||
      !data.MerchantRequestID
    ) {
      throw new AppError(
        data.ResponseDescription ?? "Daraja did not accept the STK Push request.",
        502
      );
    }

    return {
      checkoutRequestId: data.CheckoutRequestID,
      merchantRequestId: data.MerchantRequestID,
      message: data.CustomerMessage ?? "STK Push request accepted.",
    };
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }

    if (axios.isAxiosError(error)) {
      const message =
        typeof error.response?.data?.errorMessage === "string"
          ? error.response.data.errorMessage
          : "Daraja could not process the STK Push request.";

      throw new AppError(message, 502);
    }

    throw error;
  }
}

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

  if (
    latestPayment?.status === AdvertisementPaymentStatus.CONFIRMED
  ) {
    throw new AppError("The listing payment is already confirmed.", 409);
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

  const phoneNumber = normalizePhoneNumber(input.phoneNumber);

  // Reuse the original pending record. Create a new attempt after a failed one.
  const payment =
    latestPayment?.status === AdvertisementPaymentStatus.PENDING
      ? latestPayment
      : await prisma.advertisementPayment.create({
          data: {
            productId,
            amount: "50.00",
            currency: "KES",
            method: AdvertisementPaymentMethod.MPESA_STK,
            status: AdvertisementPaymentStatus.PENDING,
          },
        });

  const stkResponse = await sendStkPush(phoneNumber, product.id);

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
    amount: "50.00",
    currency: "KES",
    paymentStatus: "PENDING",
  };
}

type DarajaCallback = {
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

async function queryStkPush(checkoutRequestId: string) {
  const config = getDarajaConfig();
  const accessToken = await getAccessToken();
  const timestamp = getNairobiTimestamp();

  const password = createStkPassword(
    config.shortcode,
    config.passkey,
    timestamp
  );

  const response = await axios.post<{
    ResponseCode?: string;
    ResultCode?: number | string;
    ResultDesc?: string;
  }>(
    `${config.baseUrl}/mpesa/stkpushquery/v1/query`,
    {
      BusinessShortCode: config.shortcode,
      Password: password,
      Timestamp: timestamp,
      CheckoutRequestID: checkoutRequestId,
    },
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      timeout: 20000,
    }
  );

  return response.data;
}

function getCallbackValue(
  items: Array<{ Name?: string; Value?: unknown }> | undefined,
  name: string
): unknown {
  return items?.find((item) => item.Name === name)?.Value;
}

export async function processDarajaCallback(payload: DarajaCallback) {
  const callback = payload?.Body?.stkCallback;
  const checkoutRequestId = callback?.CheckoutRequestID;

  if (!callback || !checkoutRequestId) {
    throw new AppError("Invalid Daraja callback payload.", 400);
  }

  const payment = await prisma.advertisementPayment.findUnique({
    where: { checkoutRequestId },
    include: { product: true },
  });

  if (!payment) {
    // No matching payment: never publish a product based on an unknown callback.
    return { accepted: false, message: "Unknown checkout request." };
  }

  // Duplicate callbacks must not apply the same payment twice.
  if (payment.status === AdvertisementPaymentStatus.CONFIRMED) {
    return { accepted: true, message: "Payment already processed." };
  }

  if (payment.status !== AdvertisementPaymentStatus.PENDING) {
    return { accepted: true, message: "Payment is no longer pending." };
  }

  if (Number(callback.ResultCode) !== 0) {
    await prisma.advertisementPayment.updateMany({
      where: {
        id: payment.id,
        status: AdvertisementPaymentStatus.PENDING,
      },
      data: { status: AdvertisementPaymentStatus.FAILED },
    });

    return { accepted: true, message: "Payment was not completed." };
  }

  const items = callback.CallbackMetadata?.Item;
  const amount = Number(getCallbackValue(items, "Amount"));
  const receipt = getCallbackValue(items, "MpesaReceiptNumber");
  const phone = getCallbackValue(items, "PhoneNumber");

  if (
    amount !== ADVERTISEMENT_FEE ||
    typeof receipt !== "string" ||
    !receipt ||
    Number(phone) !== Number(payment.phoneNumber)
  ) {
    throw new AppError(
      "Callback details do not match the pending payment.",
      400
    );
  }

  // Confirm with Daraja's status-query endpoint before changing payment state.
  let queryResult: Awaited<ReturnType<typeof queryStkPush>>;

  try {
    queryResult = await queryStkPush(checkoutRequestId);
  } catch {
    throw new AppError(
      "Unable to verify the transaction with Daraja. The payment remains pending.",
      502
    );
  }

  if (
    queryResult.ResponseCode !== "0" ||
    Number(queryResult.ResultCode) !== 0
  ) {
    throw new AppError(
      "Daraja has not confirmed successful payment.",
      409
    );
  }

  const paidAt = new Date();

  // Payment is confirmed, but publication awaits review.
  // The seven-day listing period starts when the product is approved/published.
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
        paidAt,
        verifiedAt: paidAt,
      },
    });

    if (result.count === 0) {
      return;
    }

    await tx.product.update({
      where: { id: payment.productId },
      data: { status: ProductStatus.PENDING_REVIEW },
    });
  });

  return { accepted: true, message: "Payment confirmed." };
}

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
          paidAt: true,
          createdAt: true,
        },
      },
    },
  });

  if (!product) {
    throw new AppError("Product not found.", 404);
  }

  return {
    productId: product.id,
    productStatus: product.status,
    publishedAt: product.publishedAt,
    expiresAt: product.expiresAt,
    payment: product.advertisementPayments[0] ?? null,
  };
}
