
import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import axios from "axios";

import { apiClient } from "@/lib/api/client";

type RouteContext = {
  params: Promise<{ id: string }>;
};

// File uploads require the Node.js runtime for Buffer handling.
export const runtime = "nodejs";

export async function POST(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const { id } = await context.params;

    if (!id) {
      return NextResponse.json(
        {
          success: false,
          message: "A class-list ID is required.",
        },
        { status: 400 }
      );
    }

    const cookieStore = await cookies();
    const token = cookieStore.get("eh_session")?.value;

    if (!token) {
      return NextResponse.json(
        {
          success: false,
          message: "Authentication required.",
        },
        { status: 401 }
      );
    }

    const contentType = request.headers.get("content-type");

    if (!contentType?.toLowerCase().includes("multipart/form-data")) {
      return NextResponse.json(
        {
          success: false,
          message: "The upload must use multipart/form-data.",
        },
        { status: 415 }
      );
    }

    // Preserve the original multipart body and boundary.
    const fileBody = Buffer.from(await request.arrayBuffer());

    const response = await apiClient.post(
      `/academics/class-lists/${encodeURIComponent(id)}/eligible-students/upload`,
      fileBody,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": contentType,
          "Content-Length": String(fileBody.byteLength),
        },
        maxBodyLength: 6 * 1024 * 1024,
      }
    );

    return NextResponse.json(response.data, {
      status: response.status,
    });
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const backendData = error.response?.data;

      return NextResponse.json(
        backendData ?? {
          success: false,
          message: "Student upload failed. Please try again.",
        },
        {
          status: error.response?.status ?? 502,
        }
      );
    }

    return NextResponse.json(
      {
        success: false,
        message: "An unexpected error occurred during upload.",
      },
      { status: 500 }
    );
  }
}
