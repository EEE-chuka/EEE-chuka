"use client";

import { usePathname } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type EngineeringHubTheme = "ocean" | "circuit";

type ThemeContextValue = {
  theme: EngineeringHubTheme;
  setTheme: (theme: EngineeringHubTheme) => void;
  isReady: boolean;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);
const GUEST_THEME_KEY = "engineering-hub:theme:guest";
const ACCOUNT_THEME_PREFIX = "engineering-hub:theme:account:";

function isTheme(value: string | null): value is EngineeringHubTheme {
  return value === "ocean" || value === "circuit";
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<EngineeringHubTheme>("ocean");
  const [userId, setUserId] = useState<string | null>(null);
  const [isReady, setIsReady] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    const savedTheme = window.localStorage.getItem(GUEST_THEME_KEY);
    if (isTheme(savedTheme)) setThemeState(savedTheme);
    setIsReady(true);
  }, []);

  useEffect(() => {
    let active = true;

    async function loadAccountPreference() {
      try {
        const response = await fetch("/api/auth/me", {
          method: "GET",
          cache: "no-store",
        });
        if (response.status === 401) {
          if (active) setUserId(null);
          return;
        }
        if (!response.ok) return;

        const result = (await response.json()) as {
          success?: boolean;
          data?: { id?: string; user?: { id?: string } };
        };
        const id = result.data?.id ?? result.data?.user?.id;
        if (!active || !result.success || !id) return;

        const accountTheme = window.localStorage.getItem(
          `${ACCOUNT_THEME_PREFIX}${id}`,
        );
        setUserId(id);
        if (isTheme(accountTheme)) setThemeState(accountTheme);
      } catch {
        // Keep local theme selection available if account lookup is unavailable.
      }
    }

    void loadAccountPreference();
    return () => {
      active = false;
    };
  }, [pathname]);

  useEffect(() => {
    if (!isReady) return;

    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem(GUEST_THEME_KEY, theme);

    // Account-scoped local persistence. Cross-device sync requires a user
    // preference endpoint; the existing system-settings API is not suitable.
    if (userId) {
      window.localStorage.setItem(
        `${ACCOUNT_THEME_PREFIX}${userId}`,
        theme,
      );
    }
  }, [theme, userId, isReady]);

  const setTheme = useCallback((nextTheme: EngineeringHubTheme) => {
    setThemeState(nextTheme);
  }, []);

  const value = useMemo(
    () => ({ theme, setTheme, isReady }),
    [theme, setTheme, isReady],
  );

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useEngineeringHubTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useEngineeringHubTheme must be used inside ThemeProvider.");
  }
  return context;
}
