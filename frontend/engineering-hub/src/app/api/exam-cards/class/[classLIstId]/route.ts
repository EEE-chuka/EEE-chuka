

import { NextRequest, NextResponse } from "next/server";
import axios from "axios";

import { apiClient } from "@/lib/api/client";
import { API_CONFIG } from "@/lib/api/config";
import {
  getSessionToken,
  createAuthHeaders,
} from "@/lib/api/server-auth";
import { getApiErrorMessage } from "@/lib/api/errors";

type RouteContext = {
  params: Promise<{
    classLIstId: string;
  }>;
};

export async function GET(
  _request: NextRequest,
  context: RouteContext
) {
  console.log("[NEXT EXAM CARDS PROXY] Request received");

  try {
    const params = await context.params;
    const classListId = params.classLIstId;

    console.log("[NEXT EXAM CARDS PROXY] Route params:", params);
    console.log(
      "[NEXT EXAM CARDS PROXY] Class list ID:",
      classListId
    );
    console.log(
      "[NEXT EXAM CARDS PROXY] Backend URL:",
      API_CONFIG.baseURL
    );

    if (!classListId) {
      console.error(
        "[NEXT EXAM CARDS PROXY] Missing classListId"
      );

      return NextResponse.json(
        {
          success: false,
          message: "Class list ID is required.",
        },
        { status: 400 }
      );
    }

    const token = await getSessionToken();

    if (!token) {
      console.error(
        "[NEXT EXAM CARDS PROXY] Authentication token missing"
      );

      return NextResponse.json(
        {
          success: false,
          message: "Authentication required.",
        },
        { status: 401 }
      );
    }

    const endpoint =
      `/exam-cards/class/${encodeURIComponent(classListId)}`;

    console.log(
      "[NEXT EXAM CARDS PROXY] Calling backend endpoint:",
      endpoint
    );

    const response = await apiClient.get(endpoint, {
      headers: createAuthHeaders(token),
    });

    console.log(
      "[NEXT EXAM CARDS PROXY] Backend response status:",
      response.status
    );

    return NextResponse.json(response.data, {
      status: response.status,
    });
  } catch (error) {
    if (axios.isAxiosError(error)) {
      console.error(
        "[NEXT EXAM CARDS PROXY] Backend error:",
        {
          status: error.response?.status,
          data: error.response?.data,
          url: error.config?.url,
          baseURL: error.config?.baseURL,
        }
      );
    } else {
      console.error(
        "[NEXT EXAM CARDS PROXY] Unexpected error:",
        error
      );
    }

    const status = axios.isAxiosError(error)
      ? error.response?.status ?? 502
      : 500;

    return NextResponse.json(
      {
        success: false,
        message: getApiErrorMessage(
          error,
          "Unable to retrieve class exam cards."
        ),
      },
      { status }
    );
  }
}
