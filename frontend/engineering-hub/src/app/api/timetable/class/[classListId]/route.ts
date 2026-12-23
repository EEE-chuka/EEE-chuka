import { NextRequest, NextResponse } from "next/server";
import axios from "axios";

import { apiClient } from "@/lib/api/client";
import {
  getSessionToken,
  createAuthHeaders,
} from "@/lib/api/server-auth";
import { getApiErrorMessage } from "@/lib/api/errors";

type RouteContext = {
  params: Promise<{
    classListId: string;
  }>;
};

/**
 * GET CLASS TIMETABLE
 *
 * GET /api/timetable/class/:classListId
 *
 * Retrieves the timetable entries belonging to a class.
 */
export async function GET(
  _request: NextRequest,
  context: RouteContext
) {
  try {
    const { classListId } = await context.params;

    if (!classListId) {
      return NextResponse.json(
        {
          success: false,
          message: "Class list ID is required.",
        },
        { status: 400 }
      );
    }

    const token = await getSessionToken();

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
      `/timetable/class/${encodeURIComponent(classListId)}`,
      {
        headers: createAuthHeaders(token),
      }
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
          "Unable to retrieve the class timetable."
        ),
      },
      { status }
    );
  }
}