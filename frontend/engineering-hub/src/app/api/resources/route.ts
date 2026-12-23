
import { NextRequest, NextResponse } from "next/server";
import { apiClient } from "@/lib/api/client";
import { getSessionToken, createAuthHeaders } from "@/lib/api/server-auth";
import axios from "axios";

/**
 * GET /api/resources
 *
 * Retrieves resources available to the authenticated
 * Class Representative from the Express backend.
 */
export async function GET(request: NextRequest) {
  try {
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

    const queryParams = Object.fromEntries(
      request.nextUrl.searchParams.entries()
    );

    const response = await apiClient.get("/resources", {
      headers: {
        ...createAuthHeaders(token),
      },
      params: queryParams,
    });

    return NextResponse.json(response.data);
  } catch (error) {
    if (axios.isAxiosError(error)) {
      return NextResponse.json(
        error.response?.data ?? {
          success: false,
          message: "Unable to retrieve resources.",
        },
        {
          status: error.response?.status ?? 500,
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

/**
 * POST /api/resources
 *
 * Forwards multipart resource uploads to Express.
 * Expected multipart field for the uploaded file: file
 */
export async function POST(request: NextRequest) {
  try {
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

    const incomingFormData = await request.formData();
    const outgoingFormData = new FormData();

    incomingFormData.forEach((value, key) => {
      if (typeof value === "string") {
        outgoingFormData.append(key, value);
      } else {
        outgoingFormData.append(key, value, value.name);
      }
    });

    const response = await apiClient.post(
      "/resources",
      outgoingFormData,
      {
        headers: {
          ...createAuthHeaders(token),
          "Content-Type": "multipart/form-data",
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
          message: "Unable to upload the resource.",
        },
        {
          status: error.response?.status ?? 500,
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
