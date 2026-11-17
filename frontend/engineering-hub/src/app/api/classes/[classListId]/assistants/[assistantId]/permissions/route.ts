
import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import axios from "axios";

import { apiClient } from "@/lib/api/client";

type RouteContext = {
  params: Promise<{
    classListId: string;
    assistantId: string;
  }>;
};

export async function PATCH(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const { classListId, assistantId } = await context.params;

    if (!classListId || !assistantId) {
      return NextResponse.json(
        {
          success: false,
          message: "Class-list ID and assistant ID are required.",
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

    const body: unknown = await request.json();

    const response = await apiClient.patch(
      `/classes/${encodeURIComponent(classListId)}/assistants/${encodeURIComponent(assistantId)}/permissions`,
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

    if (axios.isAxiosError(error)) {
      return NextResponse.json(
        error.response?.data ?? {
          success: false,
          message: "Unable to update assistant permissions.",
        },
        { status: error.response?.status ?? 502 }
      );
    }

    return NextResponse.json(
      {
        success: false,
        message: "Unable to update assistant permissions.",
      },
      { status: 500 }
    );
  }
}
