
import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import axios from "axios";

import { apiClient } from "@/lib/api/client";

type RouteContext = {
  params: Promise<{ classListId: string }>;
};

async function getAuthToken() {
  const cookieStore = await cookies();
  return cookieStore.get("eh_session")?.value;
}

function handleError(error: unknown, fallbackMessage: string) {
  if (axios.isAxiosError(error)) {
    const backendData = error.response?.data;

    return NextResponse.json(
      backendData ?? {
        success: false,
        message: fallbackMessage,
      },
      {
        status: error.response?.status ?? 502,
      }
    );
  }

  return NextResponse.json(
    {
      success: false,
      message: fallbackMessage,
    },
    { status: 500 }
  );
}

// GET: List assistants assigned to a class.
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
          message: "A class-list ID is required.",
        },
        { status: 400 }
      );
    }

    const token = await getAuthToken();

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
      `/classes/${encodeURIComponent(classListId)}/assistants`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    return NextResponse.json(response.data, {
      status: response.status,
    });
  } catch (error) {
    return handleError(
      error,
      "Unable to retrieve class assistants."
    );
  }
}

// POST: Appoint a new class assistant.
export async function POST(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const { classListId } = await context.params;

    if (!classListId) {
      return NextResponse.json(
        {
          success: false,
          message: "A class-list ID is required.",
        },
        { status: 400 }
      );
    }

    const token = await getAuthToken();

    if (!token) {
      return NextResponse.json(
        {
          success: false,
          message: "Authentication required.",
        },
        { status: 401 }
      );
    }

    const body: unknown = await request.json();

    const response = await apiClient.post(
      `/classes/${encodeURIComponent(classListId)}/assistants`,
      body,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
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

    return handleError(
      error,
      "Unable to appoint class assistant."
    );
  }
}
