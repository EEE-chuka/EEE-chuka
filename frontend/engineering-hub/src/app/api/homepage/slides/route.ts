
import { NextRequest, NextResponse } from "next/server";
import { apiClient } from "@/lib/api/client";
import {
  getSessionToken,
  createAuthHeaders,
} from "@/lib/api/server-auth";
import { getApiErrorMessage } from "@/lib/api/errors";

export async function GET() {
  try {
    const token = await getSessionToken();

    if (!token) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    const response = await apiClient.get("/homepage/slides", {
      headers: createAuthHeaders(token),
    });

    return NextResponse.json(response.data);
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        message: getApiErrorMessage(
          error,
          "Failed to fetch homepage hero slides."
        ),
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const token = await getSessionToken();

    if (!token) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    const contentType = request.headers.get("content-type");

    if (!contentType?.includes("multipart/form-data")) {
      return NextResponse.json(
        {
          success: false,
          message: "Request must use multipart/form-data.",
        },
        { status: 400 }
      );
    }

    // Preserve the original multipart body and its boundary.
    const body = Buffer.from(await request.arrayBuffer());

    const response = await apiClient.post(
      "/homepage/slides",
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
    return NextResponse.json(
      {
        success: false,
        message: getApiErrorMessage(
          error,
          "Failed to create homepage hero slide."
        ),
      },
      { status: 500 }
    );
  }
}
