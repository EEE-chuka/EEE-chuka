import {
  clearAuthToken,
  getAuthToken,
  setAuthToken,
} from "@/lib/api/client";

import { getCurrentUser } from "./api";
import type { AuthUser } from "./types";

export { clearAuthToken, getAuthToken, setAuthToken };

export async function getAuthenticatedUser(): Promise<AuthUser | null> {
  const token = getAuthToken();

  if (!token) {
    return null;
  }

  try {
    return await getCurrentUser();
  } catch {
    clearAuthToken();
    return null;
  }
}