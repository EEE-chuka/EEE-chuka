
const TOKEN_KEY = "engineering_hub_token";

function getApiUrl(): string {
  const url = process.env.NEXT_PUBLIC_API_URL;

  if (!url) {
    throw new Error(
      "NEXT_PUBLIC_API_URL is not defined. Check your .env.local file and restart the Next.js server."
    );
  }

  return url.replace(/\/+$/, "");
}

export function getAuthToken(): string | null {
  if (typeof window === "undefined") {
    return null;
  }

  return localStorage.getItem(TOKEN_KEY);
}

export function setAuthToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearAuthToken(): void {
  localStorage.removeItem(TOKEN_KEY);
}

/**
 * Represents an unsuccessful HTTP response.
 * Preserves the status and backend error code so callers
 * can handle authentication and other API failures correctly.
 */
export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code?: string
  ) {
    super(message);
    this.name = "ApiError";
  }
}

interface ApiErrorBody {
  message?: unknown;
  error?: {
    message?: unknown;
    code?: unknown;
  };
  code?: unknown;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function getErrorDetails(
  data: unknown,
  status: number
): { message: string; code?: string } {
  const body: ApiErrorBody = isRecord(data)
    ? (data as ApiErrorBody)
    : {};

  const nestedError = isRecord(body.error) ? body.error : undefined;

  const message =
    typeof nestedError?.message === "string"
      ? nestedError.message
      : typeof body.message === "string"
        ? body.message
        : typeof data === "string" && data.trim()
          ? data
          : `API request failed with status ${status}`;

  const code =
    typeof nestedError?.code === "string"
      ? nestedError.code
      : typeof body.code === "string"
        ? body.code
        : undefined;

  return { message, code };
}

/**
 * Reads a response body once and handles JSON, plain text,
 * empty responses, and malformed JSON safely.
 */
async function readResponseBody(
  response: Response
): Promise<unknown> {
  if (response.status === 204) {
    return undefined;
  }

  const text = await response.text();

  if (!text) {
    return undefined;
  }

  const contentType = response.headers.get("content-type") ?? "";

  if (contentType.includes("application/json")) {
    try {
      return JSON.parse(text) as unknown;
    } catch {
      return text;
    }
  }

  return text;
}

export async function apiClient<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const apiUrl = getApiUrl();
  const token = getAuthToken();

  const isFormData =
    typeof FormData !== "undefined" &&
    options.body instanceof FormData;

  const headers = new Headers(options.headers);

  // Only set JSON Content-Type when sending a non-FormData body.
  // The browser must set the multipart boundary for FormData.
  if (
    options.body != null &&
    !isFormData &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json");
  }

  // Attach the token unless the caller supplied an Authorization header.
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  // Keep this header while required by the ngrok development setup.
  headers.set("ngrok-skip-browser-warning", "true");

  const normalizedEndpoint = endpoint.startsWith("/")
    ? endpoint
    : `/${endpoint}`;

  const url = `${apiUrl}${normalizedEndpoint}`;

  // Let fetch network errors propagate. They are not HTTP responses
  // and must not be confused with a 401 or another server status.
  const response = await fetch(url, {
    ...options,
    headers,
  });

  const data = await readResponseBody(response);

  if (!response.ok) {
    const { message, code } = getErrorDetails(
      data,
      response.status
    );

    throw new ApiError(message, response.status, code);
  }

  return data as T;
}
