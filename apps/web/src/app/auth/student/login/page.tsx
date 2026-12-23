"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";

import { studentLogin } from "@/features/auth/api";
import { setAuthToken } from "@/lib/api/client";
import { useAuth } from "@/features/auth/auth-context";

function getSafeDestination(value: string | null): string | null {
  if (!value || !value.startsWith("/") || value.startsWith("//")) {
    return null;
  }

  try {
    const url = new URL(value, window.location.origin);

    if (
      url.origin !== window.location.origin ||
      url.pathname === "/auth/student/login" ||
      url.pathname === "/auth/login"
    ) {
      return null;
    }

    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return null;
  }
}

export default function StudentLoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedDestination = getSafeDestination(searchParams.get("next"));

  const { refreshUser, logout } = useAuth();

  const [name, setName] = useState("");
  const [registrationNumber, setRegistrationNumber] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      const response = await studentLogin(
        name.trim(),
        registrationNumber.trim(),
      );

      setAuthToken(response.token);

      let authenticatedUser;

      try {
        authenticatedUser = await refreshUser();
      } catch {
        logout();
        setError(
          "Your details were accepted, but we couldn't verify your session. Please try again.",
        );
        return;
      }

      if (!authenticatedUser) {
        logout();
        setError("Unable to verify your session. Please sign in again.");
        return;
      }

      const { platformRole, organizationRoles = [] } = authenticatedUser;

      if (
        !organizationRoles.includes("STUDENT") &&
        platformRole !== "SUPER_ADMIN" &&
        platformRole !== "ADMIN"
      ) {
        logout();
        setError(
          "This account does not have student access. Please use the appropriate sign-in page.",
        );
        return;
      }

      if (requestedDestination) {
        router.replace(requestedDestination);
        return;
      }

      if (platformRole === "SUPER_ADMIN" || platformRole === "ADMIN") {
        router.replace("/academics/admin/resources");
        return;
      }

      router.replace("/academics/overview");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to sign in. Check your details and try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-[calc(100vh-116px)] bg-[#F5F8FC]">
      <div className="mx-auto flex min-h-[calc(100vh-116px)] max-w-7xl items-center justify-center px-6 py-12">
        <div className="grid w-full max-w-5xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl lg:grid-cols-2">
          <section className="relative hidden overflow-hidden bg-[#29258F] p-12 text-white lg:flex lg:flex-col lg:justify-between">
            <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#6C7EEA]/30 blur-3xl" />
            <div className="absolute -bottom-32 -left-20 h-80 w-80 rounded-full bg-[#38BDF8]/20 blur-3xl" />

            <div className="relative">
              <Link
                href="/"
                className="inline-flex rounded-2xl bg-white px-4 py-3"
              >
                <Image
                  src="/images/eee-chuka-logo.png"
                  alt="Electrical and Electronic Engineering, Chuka University"
                  width={190}
                  height={75}
                  className="h-14 w-auto object-contain"
                />
              </Link>

              <p className="mt-14 text-sm font-bold uppercase tracking-[0.25em] text-[#BFC8FF]">
                Engineering Hub · Academics
              </p>

              <h1 className="mt-5 max-w-md text-4xl font-bold leading-tight">
                Welcome back to your academic space.
              </h1>

              <p className="mt-6 max-w-md text-base leading-7 text-indigo-100">
                Sign in to access your allocated units, timetable, learning
                resources and academic updates.
              </p>
            </div>

            <p className="relative text-sm text-indigo-200">
              Chuka University Engineering Community
            </p>
          </section>

          <section className="p-8 sm:p-12">
            <div className="mx-auto max-w-md">
              <Link href="/" className="inline-flex lg:hidden">
                <Image
                  src="/images/eee-chuka-logo.png"
                  alt="Electrical and Electronic Engineering, Chuka University"
                  width={180}
                  height={70}
                  className="h-14 w-auto object-contain"
                />
              </Link>

              <div className="mt-8 lg:mt-0">
                <p className="text-sm font-bold uppercase tracking-[0.2em] text-[#6C7EEA]">
                  Student portal
                </p>

                <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#172033]">
                  Student Login
                </h2>

                <p className="mt-3 text-sm leading-6 text-slate-500">
                  Use the name and registration number associated with your
                  activated student account.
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
                    htmlFor="name"
                    className="mb-2 block text-sm font-semibold text-[#172033]"
                  >
                    Full name
                  </label>

                  <input
                    id="name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    required
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="Enter your registered name"
                    className="h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm text-[#172033] outline-none transition focus:border-[#6C7EEA] focus:ring-4 focus:ring-[#6C7EEA]/10"
                  />
                </div>

                <div>
                  <label
                    htmlFor="registrationNumber"
                    className="mb-2 block text-sm font-semibold text-[#172033]"
                  >
                    Registration number
                  </label>

                  <input
                    id="registrationNumber"
                    name="registrationNumber"
                    type="text"
                    autoComplete="username"
                    required
                    value={registrationNumber}
                    onChange={(event) =>
                      setRegistrationNumber(event.target.value)
                    }
                    placeholder="e.g. ENG/01/2025"
                    className="h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm text-[#172033] outline-none transition focus:border-[#6C7EEA] focus:ring-4 focus:ring-[#6C7EEA]/10"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="flex h-12 w-full items-center justify-center rounded-xl bg-[#29258F] px-5 text-sm font-semibold text-white transition hover:bg-[#201d72] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading ? "Signing in..." : "Sign in to Academics"}
                </button>
              </form>

              <div className="mt-7 text-center text-sm text-slate-500">
                Haven&apos;t activated your account yet?{" "}
                <Link
                  href="/auth/student/onboard"
                  className="font-semibold text-[#29258F] hover:underline"
                >
                  Activate account
                </Link>
              </div>

              <div className="mt-4 text-center text-sm text-slate-500">
                Using an email account instead?{" "}
                <Link
                  href="/auth/login"
                  className="font-semibold text-[#29258F] hover:underline"
                >
                  General login
                </Link>
              </div>

              <div className="mt-8 text-center">
                <Link
                  href="/academics"
                  className="text-xs font-medium text-slate-400 transition hover:text-[#29258F]"
                >
                  ← Back to Academics
                </Link>
              </div>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
