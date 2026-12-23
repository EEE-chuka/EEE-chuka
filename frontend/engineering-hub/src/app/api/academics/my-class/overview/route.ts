import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import axios from "axios";

import { apiClient } from "@/lib/api/client";

export async function GET() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("eh_session")?.value;

    if (!token) {
      return NextResponse.json(
        {
          success: false,
          message: "You must log in to access your class.",
        },
        { status: 401 }
      );
    }

    const response = await apiClient.get(
      "/academics/my-class/overview",
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    return NextResponse.json(
      {
        success: true,
        data: response.data.data,
      },
      { status: response.status }
    );
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const backendError = error.response?.data;

      return NextResponse.json(
        {
          success: false,
          message:
            backendError?.error?.message ??
            backendError?.message ??
            "Unable to retrieve your class overview.",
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