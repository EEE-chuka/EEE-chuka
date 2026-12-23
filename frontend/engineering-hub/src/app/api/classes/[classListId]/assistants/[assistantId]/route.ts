
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import axios from "axios";

import { apiClient } from "@/lib/api/client";

type RouteContext = {
  params: Promise<{
    classListId: string;
    assistantId: string;
  }>;
};

export async function DELETE(
  _request: Request,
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

    const response = await apiClient.delete(
      `/classes/${encodeURIComponent(classListId)}/assistants/${encodeURIComponent(assistantId)}`,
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
    if (axios.isAxiosError(error)) {
      return NextResponse.json(
        error.response?.data ?? {
          success: false,
          message: "Unable to revoke class assistant.",
        },
        { status: error.response?.status ?? 502 }
      );
    }

    return NextResponse.json(
      {
        success: false,
        message: "Unable to revoke class assistant.",
      },
      { status: 500 }
    );
  }
}
