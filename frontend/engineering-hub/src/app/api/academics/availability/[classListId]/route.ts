import { NextRequest, NextResponse } from "next/server";
import axios from "axios";
import { apiClient } from "@/lib/api/client";
import { getSessionToken, createAuthHeaders } from "@/lib/api/server-auth";

type RouteContext = {
  params: Promise<{ classListId: string }>;
};

async function getToken() {
  const token = await getSessionToken();
  if (!token) {
    return {
      token: null,
      response: NextResponse.json(
        { success: false, message: "Authentication required." },
        { status: 401 }
      ),
    };
  }
  return { token, response: null };
}

function errorResponse(error: unknown, fallback: string) {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data;
    return NextResponse.json(
      {
        success: false,
        message: data?.message ?? data?.error?.message ?? fallback,
      },
      { status: error.response?.status ?? 502 }
    );
  }
  return NextResponse.json(
    { success: false, message: fallback },
    { status: 500 }
  );
}

export async function GET(_request: NextRequest, context: RouteContext) {
  try {
    const { classListId } = await context.params;
    if (!classListId) {
      return NextResponse.json(
        { success: false, message: "A class-list ID is required." },
        { status: 400 }
      );
    }

    const { token, response: authResponse } = await getToken();
    if (!token) return authResponse;

    const result = await apiClient.get(
      `/academics/availability/${encodeURIComponent(classListId)}`,
      { headers: createAuthHeaders(token), params: { _ts: Date.now() } }
    );
    return NextResponse.json(result.data, { status: result.status });
  } catch (error) {
    return errorResponse(error, "Unable to retrieve class service availability.");
  }
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const { classListId } = await context.params;
    if (!classListId) {
      return NextResponse.json(
        { success: false, message: "A class-list ID is required." },
        { status: 400 }
      );
    }

    const { token, response: authResponse } = await getToken();
    if (!token) return authResponse;

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { success: false, message: "The request body must contain valid JSON." },
        { status: 400 }
      );
    }

    const result = await apiClient.patch(
      `/academics/availability/${encodeURIComponent(classListId)}`,
      body,
      { headers: createAuthHeaders(token) }
    );
    return NextResponse.json(result.data, { status: result.status });
  } catch (error) {
    return errorResponse(error, "Unable to update class service availability.");
  }
}
