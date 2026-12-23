
import axios from "axios";
import { AppError } from "../../utils/AppError";

const SANDBOX_URL = "https://sandbox.safaricom.co.ke";
const PRODUCTION_URL = "https://api.safaricom.co.ke";

interface DarajaConfig {
  environment: "sandbox" | "production";
  baseUrl: string;
  consumerKey: string;
  consumerSecret: string;
  shortcode: string;
  passkey: string;
  callbackUrl: string;
  transactionType: string;
}

export interface StkPushRequest {
  phoneNumber: string;
  amount: number;
  accountReference: string;
  transactionDescription: string;
}

export interface StkPushResponse {
  checkoutRequestId: string;
  merchantRequestId: string;
  message: string;
}

export interface StkQueryResponse {
  ResponseCode?: string;
  ResultCode?: number | string;
  ResultDesc?: string;
  [key: string]: unknown;
}

let cachedAccessToken: string | undefined;
let tokenExpiresAt = 0;
let tokenRequestInFlight: Promise<string> | undefined;

function getDarajaConfig(): DarajaConfig {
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
    throw new AppError(
      "Daraja environment variables are incomplete.",
      500
    );
  }

  let parsedCallbackUrl: URL;

  try {
    parsedCallbackUrl = new URL(callbackUrl);
  } catch {
    throw new AppError("DARAJA_CALLBACK_URL is invalid.", 500);
  }

  if (parsedCallbackUrl.protocol !== "https:") {
    throw new AppError(
      "The Daraja callback URL must use HTTPS.",
      500
    );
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

async function requestAccessToken(): Promise<string> {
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
      throw new Error("Daraja returned no access token.");
    }

    const expiresIn = Number(response.data.expires_in) || 3600;

    cachedAccessToken = response.data.access_token;
    tokenExpiresAt =
      Date.now() + Math.max(expiresIn - 60, 60) * 1000;

    return cachedAccessToken;
  } catch {
    throw new AppError(
      "Unable to authenticate with Daraja. Check the server configuration and API credentials.",
      502
    );
  }
}

async function getAccessToken(): Promise<string> {
  if (cachedAccessToken && Date.now() < tokenExpiresAt) {
    return cachedAccessToken;
  }

  // Reuse an in-progress authentication request instead of requesting
  // multiple access tokens when several payments start simultaneously.
  if (!tokenRequestInFlight) {
    tokenRequestInFlight = requestAccessToken().finally(() => {
      tokenRequestInFlight = undefined;
    });
  }

  return tokenRequestInFlight;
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

export function normalizeKenyanPhoneNumber(phone: string): string {
  const digits = phone.replace(/\D/g, "");

  let normalized: string;

  if (digits.startsWith("254")) {
    normalized = digits;
  } else if (digits.startsWith("0")) {
    normalized = `254${digits.slice(1)}`;
  } else {
    throw new AppError("Invalid Kenyan phone number.", 400);
  }

  // Kenyan mobile numbers in international format have 12 digits.
  if (!/^254[17]\d{8}$/.test(normalized)) {
    throw new AppError("Invalid Kenyan mobile phone number.", 400);
  }

  return normalized;
}

function createStkPassword(
  shortcode: string,
  passkey: string,
  timestamp: string
): string {
  return Buffer.from(
    `${shortcode}${passkey}${timestamp}`
  ).toString("base64");
}

export async function sendStkPush(
  input: StkPushRequest
): Promise<StkPushResponse> {
  if (
    !Number.isSafeInteger(input.amount) ||
    input.amount <= 0
  ) {
    throw new AppError(
      "The STK Push amount must be a positive whole number.",
      400
    );
  }

  const phoneNumber = normalizeKenyanPhoneNumber(
    input.phoneNumber
  );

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
        Amount: input.amount,
        PartyA: phoneNumber,
        PartyB: config.shortcode,
        PhoneNumber: phoneNumber,
        CallBackURL: config.callbackUrl,
        AccountReference: input.accountReference
          .replace(/[^a-zA-Z0-9]/g, "")
          .slice(0, 12),
        TransactionDesc: input.transactionDescription
          .replace(/[^a-zA-Z0-9 ._-]/g, "")
          .slice(0, 20),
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

    console.log("[Daraja] STK Push API response", {
  responseCode: data.ResponseCode,
  responseDescription: data.ResponseDescription,
  customerMessage: data.CustomerMessage,
  checkoutRequestId: data.CheckoutRequestID,
  merchantRequestId: data.MerchantRequestID,
});

    if (
      data.ResponseCode !== "0" ||
      !data.CheckoutRequestID ||
      !data.MerchantRequestID
    ) {
      throw new AppError(
        data.ResponseDescription ??
          "Daraja did not accept the STK Push request.",
        502
      );
    }

    return {
      checkoutRequestId: data.CheckoutRequestID,
      merchantRequestId: data.MerchantRequestID,
      message:
        data.CustomerMessage ?? "STK Push request accepted.",
    };
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }

    if (axios.isAxiosError(error)) {
      throw new AppError(
        "Daraja could not process the STK Push request. Please try again.",
        502
      );
    }

    throw error;
  }
}

export async function queryStkPush(
  checkoutRequestId: string
): Promise<StkQueryResponse> {
  if (!checkoutRequestId.trim()) {
    throw new AppError("Checkout request ID is required.", 400);
  }

  const config = getDarajaConfig();
  const accessToken = await getAccessToken();
  const timestamp = getNairobiTimestamp();

  const password = createStkPassword(
    config.shortcode,
    config.passkey,
    timestamp
  );

  try {
    const response = await axios.post<StkQueryResponse>(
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
  } catch {
    throw new AppError(
      "Unable to query the payment with Daraja.",
      502
    );
  }
}
