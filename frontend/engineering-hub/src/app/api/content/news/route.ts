
import { NextRequest, NextResponse } from "next/server";
import axios from "axios";

import { apiClient } from "@/lib/api/client";
import {
  getSessionToken,
  createAuthHeaders,
} from "@/lib/api/server-auth";
import { getApiErrorMessage } from "@/lib/api/errors";

function errorResponse(error: unknown, fallback: string) {
  const status = axios.isAxiosError(error)
    ? error.response?.status ?? 502
    : 500;

  return NextResponse.json(
    {
      success: false,
      message: getApiErrorMessage(error, fallback),
    },
    { status }
  );
}

// PUBLIC: Retrieve published news articles.
export async function GET() {
  try {
    const response = await apiClient.get("/content/news");

    return NextResponse.json(response.data, {
      status: response.status,
    });
  } catch (error) {
    return errorResponse(error, "Unable to retrieve news articles.");
  }
}

// ADMIN: Create a news article.
export async function POST(request: NextRequest) {
  try {
    const token = await getSessionToken();

    if (!token) {
      return NextResponse.json(
        { success: false, message: "You are not authenticated." },
        { status: 401 }
      );
    }

    const body = await request.json();

    const response = await apiClient.post(
      "/content/news",
      body,
      {
        headers: createAuthHeaders(token),
      }
    );

    return NextResponse.json(response.data, {
      status: response.status,
    });
  } catch (error) {
    return errorResponse(error, "Unable to create news article.");
  }
}
