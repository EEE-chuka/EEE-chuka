
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import axios from "axios";

import { apiClient } from "@/lib/api/client";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(
  _request: Request,
  context: RouteContext
) {
  try {
    const { id } = await context.params;

    if (!id) {
      return NextResponse.json(
        {
          success: false,
          message: "A class-list ID is required.",
        },
        { status: 400 }
      );
    }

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

    const response = await apiClient.get(
      `/academics/class-lists/${encodeURIComponent(id)}`,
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
            "Unable to retrieve student records.",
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
