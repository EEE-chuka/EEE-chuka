"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import {
  clearAuthToken,
  getAuthToken,
} from "@/lib/api/client";

import { getCurrentUser } from "./api";
import type { AuthUser } from "./types";

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  isAuthenticated: boolean;
  refreshUser: () => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(
  undefined
);

export function AuthProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  async function refreshUser() {
    console.log("[AUTH] Starting session check...");

    setLoading(true);

    try {
      const token = getAuthToken();

      console.log("[AUTH] Token exists:", Boolean(token));

      // No token means the visitor is not logged in.
      if (!token) {
        console.log("[AUTH] No token found. Continuing as guest.");

        setUser(null);
        return;
      }

      console.log("[AUTH] Calling /auth/me...");

      const currentUser = await getCurrentUser();

      console.log("[AUTH] Current user received:", currentUser);

      setUser(currentUser);
    } catch (error) {
      console.error(
        "[AUTH] Failed to restore authenticated session:",
        error
      );

      // The token may be invalid or expired.
      clearAuthToken();
      setUser(null);
    } finally {
      console.log("[AUTH] Session check finished.");

      setLoading(false);
    }
  }

  function logout() {
    console.log("[AUTH] Logging out...");

    clearAuthToken();
    setUser(null);
    setLoading(false);
  }

  useEffect(() => {
  console.log("[AUTH] AuthProvider mounted.");

  async function restoreSession() {
    console.log("[AUTH] Starting session check...");

    try {
      const token = getAuthToken();

      console.log(
        "[AUTH] Token exists:",
        Boolean(token)
      );

      if (!token) {
        console.log(
          "[AUTH] No token found. Continuing as guest."
        );

        setUser(null);
        return;
      }

      console.log("[AUTH] Calling /auth/me...");

      const currentUser = await getCurrentUser();

      console.log(
        "[AUTH] Current user received:",
        currentUser
      );

      setUser(currentUser);
    } catch (error) {
      console.error(
        "[AUTH] Failed to restore authenticated session:",
        error
      );

      clearAuthToken();
      setUser(null);
    } finally {
      console.log("[AUTH] Session check finished.");

      setLoading(false);
    }
  }

  void restoreSession();
}, []);

  const value: AuthContextValue = {
    user,
    loading,
    isAuthenticated: user !== null,
    refreshUser,
    logout,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);

  if (context === undefined) {
    throw new Error(
      "useAuth must be used inside an AuthProvider"
    );
  }

  return context;
}