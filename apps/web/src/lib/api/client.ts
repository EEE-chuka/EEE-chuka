const TOKEN_KEY = "engineering_hub_token";

function getApiUrl(): string {
  const url = process.env.NEXT_PUBLIC_API_URL;

  if (!url) {
    throw new Error(
      "NEXT_PUBLIC_API_URL is not defined. Check your .env.local file and restart the Next.js server."
    );
  }

  return url.replace(/\/$/, "");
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

export async function apiClient<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const apiUrl = getApiUrl();
  const token = getAuthToken();

  const isFormData =
    typeof FormData !== "undefined" && options.body instanceof FormData;

  const headers = new Headers(options.headers);

  // Required for JSON requests, but avoid setting it for FormData.
  if (!isFormData && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  // Automatically attach the user's authentication token.
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  // Bypass the ngrok browser warning for all API requests.
  headers.set("ngrok-skip-browser-warning", "true");

  const url = `${apiUrl}${endpoint.startsWith("/") ? endpoint : `/${endpoint}`}`;

  console.log("[API REQUEST]", {
    method: options.method ?? "GET",
    url,
    hasToken: Boolean(token),
  });

  const response = await fetch(url, {
    ...options,
    headers,
  });

  const contentType = response.headers.get("content-type");

  const data = contentType?.includes("application/json")
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    const message =
      typeof data === "object" &&
      data !== null &&
      "error" in data &&
      typeof data.error === "object" &&
      data.error !== null &&
      "message" in data.error
        ? String(data.error.message)
        : typeof data === "object" &&
            data !== null &&
            "message" in data
          ? String(data.message)
          : typeof data === "string" && data.length > 0
            ? data
            : `API request failed with status ${response.status}`;

    throw new Error(message);
  }

  return data as T;
}