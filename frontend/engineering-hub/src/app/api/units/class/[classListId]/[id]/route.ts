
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
    id: string;
  }>;
};

/**
 * UPDATE UNIT
 * PATCH /api/units/class/:classListId/:id
 */
export async function PATCH(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const { classListId, id } = await context.params;

    if (!classListId || !id) {
      return NextResponse.json(
        {
          success: false,
          message: "Class list ID and unit ID are required.",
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

    const body = await request.json();

    const response = await apiClient.patch(
      `/units/class/${encodeURIComponent(classListId)}/${encodeURIComponent(id)}`,
      body,
      {
        headers: createAuthHeaders(token),
      }
    );

    return NextResponse.json(response.data, {
      status: response.status,
    });
  } catch (error) {
    if (error instanceof SyntaxError) {
      return NextResponse.json(
        {
          success: false,
          message: "The request body must contain valid JSON.",
        },
        { status: 400 }
      );
    }

    const status = axios.isAxiosError(error)
      ? error.response?.status ?? 502
      : 500;

    return NextResponse.json(
      {
        success: false,
        message: getApiErrorMessage(
          error,
          "Unable to update the unit."
        ),
      },
      { status }
    );
  }
}

/**
 * DELETE UNIT
 * DELETE /api/units/class/:classListId/:id
 */
export async function DELETE(
  _request: NextRequest,
  context: RouteContext
) {
  try {
    const { classListId, id } = await context.params;

    if (!classListId || !id) {
      return NextResponse.json(
        {
          success: false,
          message: "Class list ID and unit ID are required.",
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

    const response = await apiClient.delete(
      `/units/class/${encodeURIComponent(classListId)}/${encodeURIComponent(id)}`,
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
          "Unable to delete the unit."
        ),
      },
      { status }
    );
  }
}
