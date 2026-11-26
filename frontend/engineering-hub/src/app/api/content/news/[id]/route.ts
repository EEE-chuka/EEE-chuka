
import { NextResponse } from "next/server";
import axios from "axios";

import { apiClient } from "@/lib/api/client";
import {
  getSessionToken,
  createAuthHeaders,
} from "@/lib/api/server-auth";
import { getApiErrorMessage } from "@/lib/api/errors";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(
  _request: Request,
  context: RouteContext
) {
  try {
    const { id } = await context.params;

    const response = await apiClient.get(
      `/content/news/${encodeURIComponent(id)}`
    );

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
          "Unable to retrieve this news article."
        ),
      },
      { status }
    );
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const token = await getSessionToken();

    if (!token) {
      return NextResponse.json(
        { success: false, message: "You are not authenticated." },
        { status: 401 }
      );
    }

    const { id } = await context.params;
    const body = await request.json();

    const response = await apiClient.patch(
      `/content/news/${encodeURIComponent(id)}`,
      body,
      { headers: createAuthHeaders(token) }
    );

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
        message: getApiErrorMessage(error, "Unable to update article."),
      },
      { status }
    );
  }
}
