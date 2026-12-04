import { NextRequest, NextResponse } from "next/server";
import axios from "axios";

import { apiClient } from "@/lib/api/client";
import { getApiErrorMessage } from "@/lib/api/errors";
import { createAuthHeaders, getSessionToken } from "@/lib/api/server-auth";

type RouteContext = {
  params: Promise<{ path: string[] }>;
};

async function proxyPublicationRequest(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const { path } = await context.params;
    const endpoint = `/publication/${path.map((segment) => encodeURIComponent(segment)).join("/")}${request.nextUrl.search}`;
    const token = await getSessionToken();
    const headers: Record<string, string> = token
      ? createAuthHeaders(token)
      : {};

    let data: unknown;
    const method = request.method.toUpperCase();

    if (!["GET", "HEAD", "DELETE"].includes(method)) {
      const contentType = request.headers.get("content-type") ?? "";

      if (contentType.includes("multipart/form-data")) {
        data = await request.formData();
      } else if (contentType.includes("application/json")) {
        data = await request.json();
        headers["Content-Type"] = "application/json";
      } else {
        data = await request.text();
      }
    }

    const response = await apiClient.request({
      url: endpoint,
      method,
      data,
      headers,
      validateStatus: () => true,
    });

    return NextResponse.json(response.data, {
      status: response.status,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    const status = axios.isAxiosError(error)
      ? error.response?.status ?? 502
      : 500;

    if (axios.isAxiosError(error) && error.response?.data) {
      return NextResponse.json(error.response.data, { status });
    }

    return NextResponse.json(
      {
        success: false,
        message: getApiErrorMessage(
          error,
          "Unable to complete the publication request."
        ),
      },
      { status }
    );
  }
}

export async function GET(request: NextRequest, context: RouteContext) {
  return proxyPublicationRequest(request, context);
}

export async function POST(request: NextRequest, context: RouteContext) {
  return proxyPublicationRequest(request, context);
}

export async function PUT(request: NextRequest, context: RouteContext) {
  return proxyPublicationRequest(request, context);
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  return proxyPublicationRequest(request, context);
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  return proxyPublicationRequest(request, context);
}
