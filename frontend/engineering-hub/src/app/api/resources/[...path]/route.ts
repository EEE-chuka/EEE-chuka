
import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { apiClient } from "@/lib/api/client";
import axios from "axios";
import { Readable } from "node:stream";

type RouteContext = {
  params: Promise<{
    path: string[];
  }>;
};

async function forwardRequest(
  request: NextRequest,
  context: RouteContext,
  method: "GET" | "POST" | "PATCH" | "DELETE"
) {
  try {
    const { path } = await context.params;

    if (!path || path.length === 0) {
      return NextResponse.json(
        { success: false, message: "Resource ID is required." },
        { status: 400 }
      );
    }

    const cookieStore = await cookies();
    const token = cookieStore.get("eh_session")?.value;

    if (!token) {
      return NextResponse.json(
        { success: false, message: "Authentication required." },
        { status: 401 }
      );
    }

    const resourcePath = `/resources/${path
      .map((segment) => encodeURIComponent(segment))
      .join("/")}`;

    // PDF delivery must remain a stream so browser PDF viewers can use byte ranges.
    if (method === "GET" && path.length === 2 && path[1] === "file") {
      const response = await apiClient.get(
        `/resources/${encodeURIComponent(path[0])}/file`,
        {
          responseType: "stream",
          headers: {
            Authorization: `Bearer ${token}`,
            ...(request.headers.get("range")
              ? { Range: request.headers.get("range") as string }
              : {}),
          },
          validateStatus: (status) => status === 200 || status === 206,
        }
      );

      const headers = new Headers();
      for (const name of [
        "content-type",
        "content-length",
        "content-range",
        "accept-ranges",
        "content-disposition",
        "cache-control",
        "x-content-type-options",
      ]) {
        const value = response.headers[name];
        if (value) headers.set(name, value);
      }
      headers.set("Cache-Control", "private, no-store");
      return new NextResponse(
        Readable.toWeb(response.data) as ReadableStream,
        { status: response.status, headers }
      );
    }

    let data: unknown = undefined;

    if (method === "PATCH" || method === "POST") {
      const contentType = request.headers.get("content-type") ?? "";

      if (contentType.includes("application/json")) {
        const body = await request.text();
        data = body ? JSON.parse(body) : undefined;
      }
    }

    const response = await apiClient.request({
      method,
      url: resourcePath,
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
          message: "Unable to complete the resource operation.",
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

export async function PATCH(
  request: NextRequest,
  context: RouteContext
) {
  return forwardRequest(request, context, "PATCH");
}

export async function DELETE(
  request: NextRequest,
  context: RouteContext
) {
  return forwardRequest(request, context, "DELETE");
}
