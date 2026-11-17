
import { NextResponse } from "next/server";
import axios from "axios";

import { apiClient } from "@/lib/api/client";
import { getApiErrorMessage } from "@/lib/api/errors";

export async function GET() {
  try {
    const response = await apiClient.get(
      "/homepage/slides/active"
    );

    return NextResponse.json(
      {
        success: true,
        data: response.data.data,
      },
      { status: response.status }
    );
  } catch (error) {
    const status = axios.isAxiosError(error)
      ? error.response?.status ?? 502
      : 500;

    return NextResponse.json(
      {
        success: false,
        message: getApiErrorMessage(
          error,
          "Unable to retrieve homepage slides."
        ),
      },
      { status }
    );
  }
}
