
import { NextRequest, NextResponse } from "next/server";
import axios from "axios";

import { apiClient } from "@/lib/api/client";
import type {
  AuthResponse,
  RegisterUserInput,
} from "@/features/auth/types/auth.types";

export async function POST(request: NextRequest) {
  try {
    const body: RegisterUserInput = await request.json();

    const response = await apiClient.post<AuthResponse>(
      "/auth/register",
      body
    );

    const { token, user } = response.data.data;

    const result = NextResponse.json({
      success: true,
      message: "Registration successful.",
      user,
    });

    // Store the JWT in a secure HTTP-only cookie.
    result.cookies.set("eh_session", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return result;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const backendError = error.response?.data;

      return NextResponse.json(
        {
          success: false,
          message:
            backendError?.error?.message ??
            backendError?.message ??
            "Registration failed. Please try again.",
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
