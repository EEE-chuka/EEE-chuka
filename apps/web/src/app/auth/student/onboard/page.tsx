"use client";

import Link from "next/link";
import Image from "next/image";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

import { studentOnboard } from "@/features/auth/api";

export default function StudentOnboardingPage() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [registrationNumber, setRegistrationNumber] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setSuccess("");
    setLoading(true);

    try {
      await studentOnboard(name.trim(), registrationNumber.trim());

      setSuccess(
        "Your student account has been created. You can now sign in."
      );

      setTimeout(() => {
        router.push("/auth/login");
      }, 1500);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Unable to create your student account. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-[calc(100vh-116px)] bg-[#F5F8FC]">
      <div className="mx-auto flex min-h-[calc(100vh-116px)] max-w-7xl items-center justify-center px-6 py-16">
        <div className="grid w-full max-w-5xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl lg:grid-cols-2">
          {/* Left panel */}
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
                Student Access
              </p>

              <h1 className="mt-5 max-w-md text-4xl font-bold leading-tight">
                Welcome to your engineering community.
              </h1>

              <p className="mt-6 max-w-md text-base leading-7 text-indigo-100">
                Create your Engineering Hub student account using the
                registration details provided by your class.
              </p>
            </div>

            <div className="relative">
              <div className="h-px w-full bg-white/15" />

              <p className="mt-6 text-sm text-indigo-200">
                Chuka University Engineering Community
              </p>
            </div>
          </div>

          {/* Form panel */}
          <div className="p-8 sm:p-12">
            <div className="mx-auto max-w-md">
              {/* Mobile logo */}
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
                  Student onboarding
                </p>

                <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#172033]">
                  Create your student account
                </h2>

                <p className="mt-3 text-sm leading-6 text-slate-500">
                  Use the name and registration number associated with your
                  eligible class record.
                </p>
              </div>

              {error && (
                <div
                  role="alert"
                  className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-700"
                >
                  {error}
                </div>
              )}

              {success && (
                <div
                  role="status"
                  className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm leading-6 text-emerald-700"
                >
                  {success}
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
                    placeholder="John Doe"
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
                    autoComplete="off"
                    required
                    value={registrationNumber}
                    onChange={(event) =>
                      setRegistrationNumber(event.target.value)
                    }
                    placeholder="EB24/12345/25"
                    className="h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm uppercase text-[#172033] outline-none transition focus:border-[#6C7EEA] focus:ring-4 focus:ring-[#6C7EEA]/10"
                  />

                  <p className="mt-2 text-xs leading-5 text-slate-400">
                    Enter the registration number exactly as it appears in
                    your class records.
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={loading || !!success}
                  className="flex h-12 w-full items-center justify-center rounded-xl bg-[#29258F] px-5 text-sm font-semibold text-white transition hover:bg-[#201d72] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading ? (
                    <>
                      <span className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                      Creating account...
                    </>
                  ) : (
                    "Create student account"
                  )}
                </button>
              </form>

              <div className="my-8 flex items-center gap-4">
                <div className="h-px flex-1 bg-slate-200" />

                <span className="text-xs font-medium text-slate-400">
                  ALREADY REGISTERED?
                </span>

                <div className="h-px flex-1 bg-slate-200" />
              </div>

              <Link
                href="/auth/login"
                className="flex h-12 w-full items-center justify-center rounded-xl border border-[#29258F]/20 bg-[#F5F8FC] px-5 text-sm font-semibold text-[#29258F] transition hover:border-[#29258F]/40 hover:bg-[#EEF0FF]"
              >
                Sign in
              </Link>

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