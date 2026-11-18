
import { NextRequest, NextResponse } from "next/server";
import axios from "axios";

import { apiClient } from "@/lib/api/client";
import {
  getSessionToken,
  createAuthHeaders,
} from "@/lib/api/server-auth";
import { getApiErrorMessage } from "@/lib/api/errors";

export async function GET(request: NextRequest) {
  try {
    const token = await getSessionToken();

    if (!token) {
      return NextResponse.json(
        {
          success: false,
          message: "Authentication required.",
        },
        { status: 401 }
      );
    }

    const params = request.nextUrl.searchParams;

    const response = await apiClient.get("/audit-logs", {
      params: {
        page: params.get("page") || "1",
        limit: params.get("limit") || "20",
        action: params.get("action") || undefined,
        entityType: params.get("entityType") || undefined,
      },
      headers: createAuthHeaders(token),
    });

    return NextResponse.json(response.data, {
      status: response.status,
    });
  } catch (error) {
    const status = axios.isAxiosError(error)
      ? error.response?.status ?? 502
      : 500;

    return NextResponse.json(
      {
        success: false,
        message: getApiErrorMessage(
          error,
          "Unable to retrieve platform audit logs."
        ),
      },
      { status }
    );
  }
}
