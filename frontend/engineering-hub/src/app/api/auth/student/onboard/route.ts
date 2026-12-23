
import { NextRequest, NextResponse } from "next/server";
import axios from "axios";

import { apiClient } from "@/lib/api/client";
import { getApiErrorMessage } from "@/lib/api/errors";
import { setSessionCookie } from "@/lib/api/server-auth";

import type { AuthResponse } from "@/features/auth/types/auth.types";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    if (!body.registrationNumber || !body.password) {
      return NextResponse.json(
        {
          success: false,
          message: "Registration number and password are required.",
        },
        { status: 400 }
      );
    }

    // Create the student account through Express.
    const response = await apiClient.post<AuthResponse>(
      "/auth/student/onboard",
      {
        registrationNumber: body.registrationNumber.trim(),
        password: body.password,
      }
    );

    const { token, user } = response.data.data;

    // Prepare the successful response.
    const result = NextResponse.json({
      success: true,
      message: "Student account created successfully.",
      user,
    });

    // Automatically authenticate the newly registered student.
    setSessionCookie(result, token);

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
          "Student onboarding failed. Please verify your registration number."
        ),
      },
      { status }
    );
  }
}

