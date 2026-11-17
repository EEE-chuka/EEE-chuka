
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
    // Retrieve the JWT from the HTTP-only session cookie.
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

    // Request the aggregated Super Admin dashboard overview.
    const response = await apiClient.get(
      "/super-admin/dashboard/overview",
      {
        headers: createAuthHeaders(token),
      }
    );

    return NextResponse.json(
      {
        success: true,
        message: response.data.message,
        data: response.data.data,
      },
      { status: response.status }
    );
  } catch (error) {
    const status = axios.isAxiosError(error)
      ? error.response?.status ?? 502
      : 500;

    return NextResponse.json(
      {
        success: false,
        message: getApiErrorMessage(
          error,
          "Unable to retrieve the Super Admin dashboard overview."
        ),
      },
      { status }
    );
  }
}
