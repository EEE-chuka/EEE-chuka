
import { NextRequest, NextResponse } from "next/server";

import { API_CONFIG } from "@/lib/api/config";
import {
  getSessionToken,
  createAuthHeaders,
} from "@/lib/api/server-auth";

type RouteContext = {
  params: Promise<{
    classLIstId: string;
  }>;
};

export async function GET(
  _request: NextRequest,
  context: RouteContext
) {
  try {
    const { classLIstId } = await context.params;

    if (!classLIstId) {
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
      return NextResponse.json(
        {
          success: false,
          message: "Authentication required.",
        },
        { status: 401 }
      );
    }

    const baseURL = API_CONFIG.baseURL.replace(/\/+$/, "");

    const endpoint =
      `${baseURL}/exam-cards/class/` +
      `${encodeURIComponent(classLIstId)}/download`;

    const response = await fetch(endpoint, {
      method: "GET",
      headers: {
        ...createAuthHeaders(token),
        Accept: "application/zip, application/json",
      },
      cache: "no-store",
    });

    // Preserve backend error responses.
    if (!response.ok) {
      const errorBody = await response.text();

      return new NextResponse(errorBody, {
        status: response.status,
        headers: {
          "Content-Type":
            response.headers.get("Content-Type") ??
            "application/json",
        },
      });
    }

    if (!response.body) {
      return NextResponse.json(
        {
          success: false,
          message: "The ZIP download returned an empty response.",
        },
        { status: 502 }
      );
    }

    const headers = new Headers({
      "Content-Type":
        response.headers.get("Content-Type") ??
        "application/zip",
      "Content-Disposition":
        response.headers.get("Content-Disposition") ??
        'attachment; filename="exam-cards.zip"',
      "Cache-Control": "no-store",
    });

    const fileCount = response.headers.get(
      "X-Exam-Card-Count"
    );

    if (fileCount) {
      headers.set("X-Exam-Card-Count", fileCount);
    }

    return new NextResponse(response.body, {
      status: 200,
      headers,
    });
  } catch (error) {
    console.error(
      "[EXAM CARDS ZIP PROXY] Error:",
      error
    );

    return NextResponse.json(
      {
        success: false,
        message: "Unable to download class exam cards.",
      },
      { status: 500 }
    );
  }
}
