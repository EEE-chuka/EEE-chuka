import { NextRequest, NextResponse } from "next/server";
import axios from "axios";
import { apiClient } from "@/lib/api/client";
import { createAuthHeaders, getSessionToken } from "@/lib/api/server-auth";
import { getApiErrorMessage } from "@/lib/api/errors";
type Context = { params: Promise<{ identifier: string }> };
export async function POST(request: NextRequest, context: Context) {
  try {
    const token = await getSessionToken();
    if (!token) return NextResponse.json({ success: false, message: "You are not authenticated." }, { status: 401 });
    const { identifier } = await context.params;
    const body = await request.json().catch(() => ({}));
    const response = await apiClient.post(`/content/events/${encodeURIComponent(identifier)}/register/cancel`, body, { headers: createAuthHeaders(token) });
    return NextResponse.json(response.data, { status: response.status });
  } catch (error) {
    const status = axios.isAxiosError(error) ? error.response?.status ?? 502 : 500;
    return NextResponse.json({ success: false, message: getApiErrorMessage(error, "Unable to cancel this registration.") }, { status });
  }
}
