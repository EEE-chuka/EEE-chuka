import { NextRequest, NextResponse } from "next/server";
import axios from "axios";

import { apiClient } from "@/lib/api/client";
import {
  getSessionToken,
  createAuthHeaders,
} from "@/lib/api/server-auth";
import { getApiErrorMessage } from "@/lib/api/errors";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;

    if (!id) {
      return NextResponse.json(
        { success: false, message: "Exam entry ID is required." },
        { status: 400 }
      );
    }

    const token = await getSessionToken();

    if (!token) {
      return NextResponse.json(
        { success: false, message: "Authentication required." },
        { status: 401 }
      );
    }

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        {
          success: false,
          message: "The request body must contain valid JSON.",
        },
        { status: 400 }
      );
    }

    const response = await apiClient.patch(
      `/timetable/exams/${encodeURIComponent(id)}`,
      body,
      { headers: createAuthHeaders(token) }
    );

    return NextResponse.json(response.data, {
      status: response.status,
    });
  } catch (error) {
    const status = axios.isAxiosError(error)
      ? error.response?.status ?? 502
      : 500;

    return NextResponse.json(
      {
        success: false,
        message: getApiErrorMessage(
          error,
          "Unable to update the exam timetable entry."
        ),
      },
      { status }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  context: RouteContext
) {
  try {
    const { id } = await context.params;

    if (!id) {
      return NextResponse.json(
        { success: false, message: "Exam entry ID is required." },
        { status: 400 }
      );
    }

    const token = await getSessionToken();

    if (!token) {
      return NextResponse.json(
        { success: false, message: "Authentication required." },
        { status: 401 }
      );
    }

    const response = await apiClient.delete(
      `/timetable/exams/${encodeURIComponent(id)}`,
      { headers: createAuthHeaders(token) }
    );

    return NextResponse.json(response.data, {
      status: response.status,
    });
  } catch (error) {
    const status = axios.isAxiosError(error)
      ? error.response?.status ?? 502
      : 500;

    return NextResponse.json(
      {
        success: false,
        message: getApiErrorMessage(
          error,
          "Unable to delete the exam timetable entry."
        ),
      },
      { status }
    );
  }
}