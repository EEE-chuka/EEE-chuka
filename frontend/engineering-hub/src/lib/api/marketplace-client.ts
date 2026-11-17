
/**
 * Browser-side marketplace API client.
 *
 * All requests go through our Next.js API routes.
 * Authentication is handled server-side using the existing
 * HTTP-only eh_session cookie.
 */

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code?: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

type ErrorBody = {
  message?: unknown;
  error?: {
    message?: unknown;
    code?: unknown;
  };
  code?: unknown;
};

async function readBody(response: Response): Promise<unknown> {
  if (response.status === 204) {
    return undefined;
  }

  const text = await response.text();

  if (!text) {
    return undefined;
  }

  if (response.headers.get("content-type")?.includes("application/json")) {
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
  options: RequestInit = {},
): Promise<T> {
  const normalizedEndpoint = endpoint.startsWith("/")
    ? endpoint
    : `/${endpoint}`;

  // Example: /marketplace/products becomes
  // /api/marketplace/products
  const url = `/api${normalizedEndpoint}`;

  const headers = new Headers(options.headers);

  const isFormData =
    typeof FormData !== "undefined" &&
    options.body instanceof FormData;

  // Never set Content-Type manually for FormData.
  // The browser must generate the multipart boundary.
  if (
    options.body != null &&
    !isFormData &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(url, {
    ...options,
    headers,
    credentials: "same-origin",
    cache: options.cache ?? "no-store",
  });

  const data = await readBody(response);

  if (!response.ok) {
    const body =
      typeof data === "object" && data !== null
        ? (data as ErrorBody)
        : undefined;

    const nested = body?.error;

    const message =
      typeof nested?.message === "string"
        ? nested.message
        : typeof body?.message === "string"
          ? body.message
          : typeof data === "string" && data.trim()
            ? data
            : `API request failed with status ${response.status}`;

    const code =
      typeof nested?.code === "string"
        ? nested.code
        : typeof body?.code === "string"
          ? body.code
          : undefined;

    throw new ApiError(message, response.status, code);
  }

  return data as T;
}
