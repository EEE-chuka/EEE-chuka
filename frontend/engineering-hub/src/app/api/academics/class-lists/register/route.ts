import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import axios from "axios";

import { apiClient } from "@/lib/api/client";

export async function POST(request: NextRequest) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("eh_session")?.value;

    if (!token) {
      return NextResponse.json(
        {
          success: false,
          message: "You must log in to register a class.",
        },
        { status: 401 }
      );
    }

    const body = await request.json();

    const response = await apiClient.post(
      "/academics/class-lists/register",
      {
        programmeId: body.programmeId,
        yearOfStudy: Number(body.yearOfStudy),
        semester: Number(body.semester),
      },
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    return NextResponse.json({
      success: true,
      message: "Class registered successfully.",
      data: response.data.data,
    });
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const backendError = error.response?.data;

      return NextResponse.json(
        {
          success: false,
          message:
            backendError?.error?.message ??
            backendError?.message ??
            "Unable to register your class.",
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