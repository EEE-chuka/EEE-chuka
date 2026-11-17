
import { NextResponse } from "next/server";
import axios from "axios";

import { apiClient } from "@/lib/api/client";
import {
  getSessionToken,
  createAuthHeaders,
} from "@/lib/api/server-auth";
import { getApiErrorMessage } from "@/lib/api/errors";

export async function GET() {
  try {
    // 1. Retrieve the JWT from the HTTP-only cookie.
    const token = await getSessionToken();

    if (!token) {
      return NextResponse.json(
        {
          success: false,
          message: "You are not authenticated.",
        },
        { status: 401 }
      );
    }

    // 2. Request the authenticated user's information.
    const response = await apiClient.get("/auth/me", {
      headers: createAuthHeaders(token),
    });

    // 3. Return the user's information.
    return NextResponse.json({
      success: true,
      data: response.data.data,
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
          "Unable to retrieve your account."
        ),
      },
      { status }
    );
  }
}

