
"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

import {
  ApiError,
  clearAuthToken,
  getAuthToken,
} from "@/lib/api/client";

import { getCurrentUser } from "./api";
import type { AuthUser } from "./types";

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  isAuthenticated: boolean;
  sessionError: Error | null;
  refreshUser: () => Promise<AuthUser | null>;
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
  const [sessionError, setSessionError] = useState<Error | null>(
    null
  );

  const mountedRef = useRef(false);
  const requestIdRef = useRef(0);

  const loadSession = useCallback(
    async (showLoading: boolean): Promise<AuthUser | null> => {
      const requestId = ++requestIdRef.current;

      if (showLoading) {
        setLoading(true);
      }

      setSessionError(null);

      try {
        const token = getAuthToken();

        if (!token) {
          if (mountedRef.current && requestId === requestIdRef.current) {
            setUser(null);
          }

          throw new Error("Your session has expired. Please sign in again.");
        }

        const currentUser = await getCurrentUser();

        if (
          mountedRef.current &&
          requestId === requestIdRef.current
        ) {
          setUser(currentUser);
        }

        return currentUser;
      } catch (error: unknown) {
        const refreshError =
          error instanceof Error
            ? error
            : new Error("Unable to restore your session.");

        if (
          mountedRef.current &&
          requestId === requestIdRef.current
        ) {
          if (
            refreshError instanceof ApiError &&
            refreshError.status === 401
          ) {
            clearAuthToken();
            setUser(null);
          }

          setSessionError(refreshError);
        }

        throw refreshError;
      } finally {
        if (
          mountedRef.current &&
          requestId === requestIdRef.current
        ) {
          setLoading(false);
        }
      }
    },
    []
  );

  const refreshUser = useCallback(
    (): Promise<AuthUser | null> => loadSession(true),
    [loadSession]
  );

  const logout = useCallback((): void => {
    // Invalidate pending requests so they cannot restore a logged-out user.
    requestIdRef.current += 1;

    clearAuthToken();
    setUser(null);
    setSessionError(null);
    setLoading(false);
  }, []);

  useEffect(() => {
    mountedRef.current = true;

    // Defer the initial request so it does not synchronously update
    // React state inside the effect body.
    const timeoutId = setTimeout(() => {
      void loadSession(false).catch(() => {
        // The error is exposed through sessionError.
      });
    }, 0);

    return () => {
      mountedRef.current = false;
      requestIdRef.current += 1;
      clearTimeout(timeoutId);
    };
  }, [loadSession]);

  const value: AuthContextValue = {
    user,
    loading,
    isAuthenticated: user !== null,
    sessionError,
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
