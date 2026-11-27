import { NextRequest, NextResponse } from "next/server";
import axios from "axios";
import { apiClient } from "@/lib/api/client";
import { createAuthHeaders, getSessionToken } from "@/lib/api/server-auth";
import { getApiErrorMessage } from "@/lib/api/errors";
function fail(error: unknown, fallback: string) {
  const status = axios.isAxiosError(error) ? error.response?.status ?? 502 : 500;
  return NextResponse.json({ success: false, message: getApiErrorMessage(error, fallback) }, { status });
}
export async function GET() {
  try { const response = await apiClient.get("/content/events"); return NextResponse.json(response.data, { status: response.status }); }
  catch (error) { return fail(error, "Unable to load events."); }
}
export async function POST(request: NextRequest) {
  try {
    const token = await getSessionToken();
    if (!token) return NextResponse.json({ success: false, message: "You are not authenticated." }, { status: 401 });
    const response = await apiClient.post("/content/events", await request.json(), { headers: createAuthHeaders(token) });
    return NextResponse.json(response.data, { status: response.status });
  } catch (error) { return fail(error, "Unable to create the event."); }
}
