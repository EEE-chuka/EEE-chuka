
import { NextResponse } from "next/server";
import axios from "axios";
import { Buffer } from "node:buffer";

import { apiClient } from "@/lib/api/client";
import {
  getSessionToken,
  createAuthHeaders,
} from "@/lib/api/server-auth";
import { getApiErrorMessage } from "@/lib/api/errors";

type RouteContext = {
  params: Promise<{ id: string }>;
};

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

// UPDATE HERO SLIDE
export async function PATCH(
  request: Request,
  context: RouteContext
) {
  try {
    const token = await getSessionToken();

    if (!token) {
      return NextResponse.json(
        { success: false, message: "You are not authenticated." },
        { status: 401 }
      );
    }

    const { id } = await context.params;
    const contentType = request.headers.get("content-type");

    if (!contentType?.includes("multipart/form-data")) {
      return NextResponse.json(
        {
          success: false,
          message: "A multipart form upload is required.",
        },
        { status: 400 }
      );
    }

    const body = Buffer.from(await request.arrayBuffer());

    const response = await apiClient.patch(
      `/homepage/slides/${encodeURIComponent(id)}`,
      body,
      {
        headers: {
          ...createAuthHeaders(token),
          "Content-Type": contentType,
        },
        maxBodyLength: Infinity,
      }
    );

    return NextResponse.json(response.data, {
      status: response.status,
    });
  } catch (error) {
    return errorResponse(error, "Unable to update hero slide.");
  }
}

// DELETE HERO SLIDE
export async function DELETE(
  _request: Request,
  context: RouteContext
) {
  try {
    const token = await getSessionToken();

    if (!token) {
      return NextResponse.json(
        { success: false, message: "You are not authenticated." },
        { status: 401 }
      );
    }

    const { id } = await context.params;

    const response = await apiClient.delete(
      `/homepage/slides/${encodeURIComponent(id)}`,
      {
        headers: createAuthHeaders(token),
      }
    );

    return NextResponse.json(response.data, {
      status: response.status,
    });
  } catch (error) {
    return errorResponse(error, "Unable to delete hero slide.");
  }
}
