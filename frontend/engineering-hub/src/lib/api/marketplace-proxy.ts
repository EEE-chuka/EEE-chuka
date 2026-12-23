
import { NextRequest, NextResponse } from "next/server";
import axios, { type Method } from "axios";

import { apiClient } from "@/lib/api/client";
import {
  createAuthHeaders,
  getSessionToken,
} from "@/lib/api/server-auth";

type MarketplaceProxyOptions = {
  method: Method;
  backendPath: string;
  request?: NextRequest;
  authenticated?: boolean;
  optionalAuth?: boolean;
};

/**
 * Proxies marketplace requests from Next.js to the Express backend.
 *
 * Protected requests use the existing HTTP-only eh_session cookie.
 * The browser never needs direct access to the JWT.
 */
export async function proxyMarketplaceRequest({
  method,
  backendPath,
  request,
  authenticated = false,
  optionalAuth = false,
}: MarketplaceProxyOptions) {
  try {
    const token =
  authenticated || optionalAuth
    ? await getSessionToken()
    : null;

    // Reject protected requests without a valid session cookie.
    if (authenticated && !token) {
      return NextResponse.json(
        {
          success: false,
          message: "Authentication required.",
        },
        { status: 401 }
      );
    }

    const headers: Record<string, string> = token
      ? createAuthHeaders(token)
      : {};

    let data: unknown;

    if (request && method !== "GET" && method !== "HEAD") {
      const contentType = request.headers.get("content-type") ?? "";

      if (contentType.toLowerCase().includes("multipart/form-data")) {
        // Preserve the original multipart boundary for backend image uploads.
        const rawBody = Buffer.from(await request.arrayBuffer());

        data = rawBody;
        headers["Content-Type"] = contentType;
        headers["Content-Length"] = String(rawBody.byteLength);
      } else if (
        contentType.toLowerCase().includes("application/json")
      ) {
        data = await request.json();
        headers["Content-Type"] = "application/json";
      } else if (contentType) {
        return NextResponse.json(
          {
            success: false,
            message: "Unsupported request content type.",
          },
          { status: 415 }
        );
      }
    }

    const response = await apiClient.request({
      method,
      url: backendPath,
      data,
      headers,
      maxBodyLength: 20 * 1024 * 1024,
    });

    return NextResponse.json(response.data, {
      status: response.status,
    });
  } catch (error) {
    if (axios.isAxiosError(error)) {
      return NextResponse.json(
        error.response?.data ?? {
          success: false,
          message:
            "The marketplace service is temporarily unavailable.",
        },
        {
          status: error.response?.status ?? 502,
        }
      );
    }

    if (error instanceof SyntaxError) {
      return NextResponse.json(
        {
          success: false,
          message: "The request body must contain valid JSON.",
        },
        { status: 400 }
      );
    }

    console.error("Marketplace proxy error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "An unexpected marketplace error occurred.",
      },
      { status: 500 }
    );
  }
}
