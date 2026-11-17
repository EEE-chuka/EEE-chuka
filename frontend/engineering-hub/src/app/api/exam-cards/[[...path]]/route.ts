
import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { apiClient } from "@/lib/api/client";
import axios from "axios";

type RouteContext = {
  params: Promise<{
    path?: string[];
  }>;
};

async function forwardRequest(
  request: NextRequest,
  context: RouteContext,
  method: "GET" | "POST"
) {
  try {
    const { path } = await context.params;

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

    const examCardPath = path?.length
      ? `/${path
          .map((segment) => encodeURIComponent(segment))
          .join("/")}`
      : "";

    let data: FormData | undefined;

    if (method === "POST") {
      data = await request.formData();
    }

    const response = await apiClient.request({
      method,
      url: `/exam-cards${examCardPath}`,
      params: Object.fromEntries(
        request.nextUrl.searchParams.entries()
      ),
      data,
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    return NextResponse.json(response.data, {
      status: response.status,
    });
  } catch (error) {
    if (axios.isAxiosError(error)) {
      return NextResponse.json(
        error.response?.data ?? {
          success: false,
          message: "Unable to complete the exam card operation.",
        },
        {
          status: error.response?.status ?? 502,
        }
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

export async function GET(
  request: NextRequest,
  context: RouteContext
) {
  return forwardRequest(request, context, "GET");
}

export async function POST(
  request: NextRequest,
  context: RouteContext
) {
  return forwardRequest(request, context, "POST");
}
