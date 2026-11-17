
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export const SESSION_COOKIE_NAME = "eh_session";

/**
 * Retrieves the JWT from the HTTP-only session cookie.
 * Server-side only.
 */
export async function getSessionToken(): Promise<string | null> {
  const cookieStore = await cookies();

  return cookieStore.get(SESSION_COOKIE_NAME)?.value ?? null;
}

/**
 * Creates the Authorization header expected by Express.
 */
export function createAuthHeaders(token: string) {
  return {
    Authorization: `Bearer ${token}`,
  };
}

/**
 * Stores the JWT in an HTTP-only cookie.
 *
 * rememberMe = true:
 * Persistent cookie lasting seven days.
 *
 * rememberMe = false:
 * Session cookie removed when the browser session ends.
 */
export function setSessionCookie(
  response: NextResponse,
  token: string,
  rememberMe = true
): void {
  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    ...(rememberMe
      ? { maxAge: 60 * 60 * 24 * 7 }
      : {}),
  });
}
