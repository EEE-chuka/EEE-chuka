
import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import axios from "axios";

import { apiClient } from "@/lib/api/client";

type RouteContext = {
  params: Promise<{ userId: string }>;
};

function handleError(error: unknown) {
  if (axios.isAxiosError(error)) {
    return NextResponse.json(
      error.response?.data ?? {
        success: false,
        message: "Unable to update organizational role.",
      },
      { status: error.response?.status ?? 502 }
    );
  }

  return NextResponse.json(
    { success: false, message: "An unexpected error occurred." },
    { status: 500 }
  );
}

async function getToken() {
  const cookieStore = await cookies();
  return cookieStore.get("eh_session")?.value;
}

export async function POST(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const { userId } = await context.params;
    const token = await getToken();

    if (!token) {
      return NextResponse.json(
        { success: false, message: "Authentication required." },
        { status: 401 }
      );
    }

    const body = await request.json();

    const response = await apiClient.post(
      `/users/${encodeURIComponent(userId)}/organization-roles`,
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
        { success: false, message: "Invalid JSON body." },
        { status: 400 }
      );
    }

    return handleError(error);
  }
}

export async function DELETE(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const { userId } = await context.params;
    const role = request.nextUrl.searchParams.get("role");
    const token = await getToken();

    if (!token) {
      return NextResponse.json(
        { success: false, message: "Authentication required." },
        { status: 401 }
      );
    }

    if (!role) {
      return NextResponse.json(
        { success: false, message: "Role is required." },
        { status: 400 }
      );
    }

    const response = await apiClient.delete(
      `/users/${encodeURIComponent(userId)}/organization-roles/${encodeURIComponent(role)}`,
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
    return handleError(error);
  }
}
