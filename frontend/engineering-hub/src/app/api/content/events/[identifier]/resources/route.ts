import { NextRequest, NextResponse } from "next/server";
import axios from "axios";
import { apiClient } from "@/lib/api/client";
import { createAuthHeaders, getSessionToken } from "@/lib/api/server-auth";
import { getApiErrorMessage } from "@/lib/api/errors";
type Context = { params: Promise<{ identifier: string }> };
export async function GET(_request: NextRequest, context: Context) {
  try {
    const token = await getSessionToken();
    if (!token) return NextResponse.json({ success: false, message: "You are not authenticated." }, { status: 401 });
    const { identifier } = await context.params;
    const response = await apiClient.get(`/content/events/${encodeURIComponent(identifier)}/resources`, { headers: createAuthHeaders(token) });
    return NextResponse.json(response.data, { status: response.status });
  } catch (error) {
    const status = axios.isAxiosError(error) ? error.response?.status ?? 502 : 500;
    return NextResponse.json({ success: false, message: getApiErrorMessage(error, "Unable to load event resources.") }, { status });
  }
}
export async function POST(request: NextRequest, context: Context) {
  try {
    const token = await getSessionToken();
    if (!token) return NextResponse.json({ success: false, message: "You are not authenticated." }, { status: 401 });
    const { identifier } = await context.params;
    const incoming = await request.formData();
    const outgoing = new FormData();
    for (const [key, value] of incoming.entries()) outgoing.append(key, value);
    const response = await apiClient.post(`/content/events/${encodeURIComponent(identifier)}/resources`, outgoing, {
      headers: createAuthHeaders(token),
    });
    return NextResponse.json(response.data, { status: response.status });
  } catch (error) {
    const status = axios.isAxiosError(error) ? error.response?.status ?? 502 : 500;
    return NextResponse.json({ success: false, message: getApiErrorMessage(error, "Unable to upload event media.") }, { status });
  }
}
