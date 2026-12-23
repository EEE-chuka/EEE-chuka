
import axios from "axios";

interface ApiErrorResponse {
  success?: boolean;
  message?: string;
  error?: {
    code?: string;
    message?: string;
  } | string;
}

/**
 * Extracts a meaningful error message from backend
 * responses and Axios/network errors.
 */
export function getApiErrorMessage(
  error: unknown,
  fallback = "Something went wrong. Please try again."
): string {
  if (axios.isAxiosError<ApiErrorResponse>(error)) {
    const responseData = error.response?.data;

    // Backend returned a structured error.
    if (responseData?.error) {
      if (typeof responseData.error === "string") {
        return responseData.error;
      }

      if (responseData.error.message) {
        return responseData.error.message;
      }
    }

    // Backend returned a top-level message.
    if (responseData?.message) {
      return responseData.message;
    }

    // Network or connection errors.
    if (!error.response) {
      if (error.code === "ECONNABORTED") {
        return "The request timed out. Please try again.";
      }

      return "Unable to connect to the server. Please check your connection.";
    }
  }

  if (error instanceof Error) {
    return error.message || fallback;
  }

  return fallback;
}
