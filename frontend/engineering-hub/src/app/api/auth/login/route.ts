
import { NextRequest, NextResponse } from "next/server";
import axios from "axios";

import { apiClient } from "@/lib/api/client";
import { getApiErrorMessage } from "@/lib/api/errors";
import type { AuthResponse } from "@/features/auth/types/auth.types";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    if (!body.email || !body.password) {
      return NextResponse.json(
        {
          success: false,
          message: "Email address and password are required.",
        },
        { status: 400 }
      );
    }

    // Remember Me defaults to true if not provided.
    const rememberMe = body.rememberMe !== false;

    // Authenticate with the Express backend.
    const response = await apiClient.post<AuthResponse>(
      "/auth/login",
      {
        email: body.email,
        password: body.password,
      }
    );

    const { token, user } = response.data.data;

    // Preserve the existing frontend response structure.
    const result = NextResponse.json({
      success: true,
      message: "Login successful.",
      user,
    });

    // Store the JWT in an HTTP-only cookie.
    result.cookies.set("eh_session", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",

      // Persistent cookie when Remember Me is enabled.
      // Otherwise, the browser session cookie expires
      // when the browser session ends.
      ...(rememberMe
        ? { maxAge: 60 * 60 * 24 * 7 }
        : {}),
    });

    return result;
  } catch (error) {
    const status = axios.isAxiosError(error)
      ? error.response?.status ?? 502
      : 500;

    return NextResponse.json(
      {
        success: false,
        message: getApiErrorMessage(
          error,
          "Unable to authenticate. Please check your credentials."
        ),
      },
      { status }
    );
  }
}

