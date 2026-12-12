import { NextRequest, NextResponse } from "next/server";
import axios from "axios";
import { apiClient } from "@/lib/api/client";
import { getApiErrorMessage } from "@/lib/api/errors";
type Context = { params: Promise<{ code: string }> };
export async function GET(_request: NextRequest, context: Context) {
  try {
    const { code } = await context.params;
    const response = await apiClient.get(`/content/events/certificates/verify/${encodeURIComponent(code)}`);
    return NextResponse.json(response.data, { status: response.status });
  } catch (error) {
    const status = axios.isAxiosError(error) ? error.response?.status ?? 502 : 500;
    return NextResponse.json({ success: false, message: getApiErrorMessage(error, "Unable to verify this certificate.") }, { status });
  }
}
