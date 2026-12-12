import { NextRequest, NextResponse } from "next/server";
import axios from "axios";
import { apiClient } from "@/lib/api/client";
import { createAuthHeaders, getSessionToken } from "@/lib/api/server-auth";
import { getApiErrorMessage } from "@/lib/api/errors";
type Context = { params: Promise<{ identifier: string }> };
function fail(error: unknown, fallback: string) {
  const status = axios.isAxiosError(error) ? error.response?.status ?? 502 : 500;
  return NextResponse.json({ success: false, message: getApiErrorMessage(error, fallback) }, { status });
}
export async function GET(_request: NextRequest, context: Context) {
  try { const { identifier } = await context.params; const response = await apiClient.get(`/content/events/${encodeURIComponent(identifier)}`); return NextResponse.json(response.data, { status: response.status }); }
  catch (error) { return fail(error, "Unable to load this event."); }
}
export async function PATCH(request: NextRequest, context: Context) {
  try {
    const token = await getSessionToken();
    if (!token) return NextResponse.json({ success: false, message: "You are not authenticated." }, { status: 401 });
    const { identifier } = await context.params;
    const response = await apiClient.patch(`/content/events/${encodeURIComponent(identifier)}`, await request.json(), { headers: createAuthHeaders(token) });
    return NextResponse.json(response.data, { status: response.status });
  } catch (error) { return fail(error, "Unable to update this event."); }
}
