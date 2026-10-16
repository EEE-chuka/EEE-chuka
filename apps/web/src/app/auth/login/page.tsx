"use client";

import Link from "next/link";
import Image from "next/image";
import { FormEvent, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import { getMyClass } from "@/features/class-rep/api";

import { login } from "@/features/auth/api";
import { setAuthToken } from "@/lib/api/client";
import { useAuth } from "@/features/auth/auth-context";



function getSafeDestination(value: string | null): string | null {
  if (!value || !value.startsWith("/") || value.startsWith("//")) {
    return null;
  }

  try {
    const url = new URL(value, window.location.origin);

    if (url.origin !== window.location.origin) {
      return null;
    }

    // Prevent redirecting back into the login page.
    if (url.pathname === "/auth/login") {
      return null;
    }

    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return null;
  }
}


export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
const requestedDestination = getSafeDestination(searchParams.get("next"));

  const { refreshUser, logout } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      const loginResponse = await login(email, password);
      setAuthToken(loginResponse.token);

      let authenticatedUser;

        try {
          authenticatedUser = await refreshUser();
        } catch {
          logout();
          setError(
            "Your credentials were accepted, but we couldn't verify your session. Please try again."
          );
          return;
        }

if (!authenticatedUser) {
  logout();
  setError("Unable to verify your session. Please sign in again.");
  return;
}

      const {
        platformRole,
        organizationRoles = [],
      } = authenticatedUser;

      if (requestedDestination) {
        router.replace(requestedDestination);
        return;
      }

      // Administrators take priority over organization roles.
      if (platformRole === "SUPER_ADMIN" || platformRole === "ADMIN") {
        router.replace("/academics/admin/resources");
        return;
      }

      // Check whether the Class Rep actually has an assigned class.
      if (organizationRoles.includes("CLASS_REP")) {
        const myClass = await getMyClass();

        if (myClass) {
          router.replace("/class-rep");
        } else {
          router.replace("/academics/class-register");
        }

        return;
      }

      // Ordinary students go to the Academics overview.
      if (organizationRoles.includes("STUDENT")) {
        router.replace("/academics/overview");
        return;
      }

      // Users without a specific destination return home.
      router.replace("/");
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Unable to sign in. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-[calc(100vh-116px)] bg-[#F5F8FC]">
      <div className="mx-auto flex min-h-[calc(100vh-116px)] max-w-7xl items-center justify-center px-6 py-16">
        <div className="grid w-full max-w-5xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl lg:grid-cols-2">
          {/* Left side */}
          <div className="relative hidden overflow-hidden bg-[#29258F] p-12 text-white lg:flex lg:flex-col lg:justify-between">
            <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#6C7EEA]/30 blur-3xl" />

            <div className="absolute -bottom-32 -left-20 h-80 w-80 rounded-full bg-[#38BDF8]/20 blur-3xl" />

            <div className="relative">
              <Link href="/" className="inline-flex">
                <div className="rounded-2xl bg-white px-4 py-3">
                  <Image
                    src="/images/eee-chuka-logo.png"
                    alt="Electrical and Electronic Engineering, Chuka University"
                    width={190}
                    height={75}
                    className="h-14 w-auto object-contain"
                  />
                </div>
              </Link>

              <p className="mt-14 text-sm font-bold uppercase tracking-[0.25em] text-[#BFC8FF]">
                Engineering Hub
              </p>

              <h1 className="mt-5 max-w-md text-4xl font-bold leading-tight">
                Connect. Learn. Build.
              </h1>

              <p className="mt-6 max-w-md text-base leading-7 text-indigo-100">
                Your digital engineering community for academics,
                communities, events, opportunities and more.
              </p>
            </div>

            <div className="relative">
              <div className="h-px w-full bg-white/15" />

              <p className="mt-6 text-sm text-indigo-200">
                Chuka University Engineering Community
              </p>
            </div>
          </div>

          {/* Right side */}
          <div className="p-8 sm:p-12">
            <div className="mx-auto max-w-md">
              <div className="lg:hidden">
                <Link href="/" className="inline-flex">
                  <Image
                    src="/images/eee-chuka-logo.png"
                    alt="Electrical and Electronic Engineering, Chuka University"
                    width={180}
                    height={70}
                    className="h-14 w-auto object-contain"
                  />
                </Link>
              </div>

              <div className="mt-8 lg:mt-0">
                <p className="text-sm font-bold uppercase tracking-[0.2em] text-[#6C7EEA]">
                  Welcome back
                </p>

                <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#172033]">
                  Sign in to Engineering Hub
                </h2>

                <p className="mt-3 text-sm leading-6 text-slate-500">
                  Sign in to access features that require an authenticated
                  Engineering Hub account.
                </p>
              </div>

              {error && (
                <div
                  role="alert"
                  className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                >
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-8 space-y-5">
                <div>
                  <label
                    htmlFor="email"
                    className="mb-2 block text-sm font-semibold text-[#172033]"
                  >
                    Email address
                  </label>

                  <input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="you@example.com"
                    className="h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm text-[#172033] outline-none transition focus:border-[#6C7EEA] focus:ring-4 focus:ring-[#6C7EEA]/10"
                  />
                </div>

                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <label
                      htmlFor="password"
                      className="block text-sm font-semibold text-[#172033]"
                    >
                      Password
                    </label>

                    <button
                      type="button"
                      className="text-xs font-semibold text-[#29258F] hover:underline"
                      onClick={() => {
                        // Password recovery endpoint is not in the current API contract.
                      }}
                    >
                      Forgot password?
                    </button>
                  </div>

                  <div className="relative">
                    <input
                      id="password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      required
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      placeholder="Enter your password"
                      className="h-12 w-full rounded-xl border border-slate-200 bg-white px-4 pr-12 text-sm text-[#172033] outline-none transition focus:border-[#6C7EEA] focus:ring-4 focus:ring-[#6C7EEA]/10"
                    />

                    <button
                      type="button"
                      onClick={() => setShowPassword((current) => !current)}
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                      className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-[#29258F]"
                    >
                      {showPassword ? (
                        <svg
                          width="19"
                          height="19"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                        >
                          <path d="M3 3l18 18" />
                          <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" />
                          <path d="M9.9 4.2A10.8 10.8 0 0 1 12 4c5.2 0 9.2 4.5 10 8-.3 1.4-1.2 2.9-2.5 4.2" />
                          <path d="M6.6 6.6C4.6 8 3.3 10 2 12c.8 3.5 4.8 8 10 8 1.4 0 2.7-.3 3.9-.8" />
                        </svg>
                      ) : (
                        <svg
                          width="19"
                          height="19"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                        >
                          <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
                          <circle cx="12" cy="12" r="3" />
                        </svg>
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="flex h-12 w-full items-center justify-center rounded-xl bg-[#29258F] px-5 text-sm font-semibold text-white transition hover:bg-[#201d72] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading ? (
                    <>
                      <span className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                      Signing in...
                    </>
                  ) : (
                    "Sign in"
                  )}
                </button>
              </form>

              <div className="my-8 flex items-center gap-4">
                <div className="h-px flex-1 bg-slate-200" />
                <span className="text-xs font-medium text-slate-400">
                  OR
                </span>
                <div className="h-px flex-1 bg-slate-200" />
              </div>

              <div className="space-y-3">
                <Link
                  href="/auth/student/onboard"
                  className="flex h-12 w-full items-center justify-center rounded-xl border border-[#29258F]/20 bg-[#F5F8FC] px-5 text-sm font-semibold text-[#29258F] transition hover:border-[#29258F]/40 hover:bg-[#EEF0FF]"
                >
                  Student onboarding
                </Link>

                <p className="text-center text-sm text-slate-500">
                  Don&apos;t have an account?{" "}
                  <Link
                    href="/auth/register"
                    className="font-semibold text-[#29258F] hover:underline"
                  >
                    Create an account
                  </Link>
                </p>
              </div>

              <div className="mt-8 text-center">
                <Link
                  href="/"
                  className="text-xs font-medium text-slate-400 transition hover:text-[#29258F]"
                >
                  ← Back to Engineering Hub
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}