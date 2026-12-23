import { NextRequest, NextResponse } from "next/server";
import axios from "axios";
import { apiClient } from "@/lib/api/client";
import { createAuthHeaders, getSessionToken } from "@/lib/api/server-auth";
import { getApiErrorMessage } from "@/lib/api/errors";

type Context = { params: Promise<{ identifier: string; segments: string[] }> };
async function proxy(request: NextRequest, context: Context) {
  try {
    const { identifier, segments } = await context.params;
    const path = `/content/events/${encodeURIComponent(identifier)}/${segments.map(encodeURIComponent).join("/")}`;
    const isPublicAlbumRead = request.method === "GET" && segments[0] === "albums";
    const token = await getSessionToken();
    if (!isPublicAlbumRead && !token) return NextResponse.json({ success: false, message: "You are not authenticated." }, { status: 401 });
    const hasBody = !["GET", "HEAD"].includes(request.method);
    const body = hasBody ? await request.json().catch(() => ({})) : undefined;
    const response = await apiClient.request({
      url: path,
      method: request.method,
      data: body,
      params: Object.fromEntries(request.nextUrl.searchParams.entries()),
      headers: token ? createAuthHeaders(token) : undefined,
    });
    return NextResponse.json(response.data, { status: response.status });
  } catch (error) {
    const status = axios.isAxiosError(error) ? error.response?.status ?? 502 : 500;
    return NextResponse.json({ success: false, message: getApiErrorMessage(error, "The event request could not be completed.") }, { status });
  }
}
export const GET = proxy;
export const POST = proxy;
export const PUT = proxy;
export const PATCH = proxy;
export const DELETE = proxy;
