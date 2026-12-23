
import { NextRequest, NextResponse } from "next/server";
import axios from "axios";

import { apiClient } from "@/lib/api/client";
import {
  getSessionToken,
  createAuthHeaders,
} from "@/lib/api/server-auth";

export async function GET() {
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

    const response = await apiClient.get("/settings", {
      headers: createAuthHeaders(token),
    });

    return NextResponse.json(response.data, {
      status: response.status,
    });
  } catch (error) {
    if (axios.isAxiosError(error)) {
      return NextResponse.json(
        error.response?.data ?? {
          success: false,
          message: "Unable to retrieve system settings.",
        },
        { status: error.response?.status ?? 502 }
      );
    }

    return NextResponse.json(
      {
        success: false,
        message: "An unexpected error occurred.",
      },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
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

    const body = await request.json();

    const response = await apiClient.patch(
      "/settings",
      {
        key: body.key,
        value: body.value,
        reason: body.reason,
      },
      {
        headers: createAuthHeaders(token),
      }
    );

    return NextResponse.json(response.data, {
      status: response.status,
    });
  } catch (error) {
    if (axios.isAxiosError(error)) {
      return NextResponse.json(
        error.response?.data ?? {
          success: false,
          message: "Unable to update system setting.",
        },
        { status: error.response?.status ?? 502 }
      );
    }

    return NextResponse.json(
      {
        success: false,
        message: "An unexpected error occurred.",
      },
      { status: 500 }
    );
  }
}
