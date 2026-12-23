
"use client";

import Link from "next/link";
import Image from "next/image";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

import { studentOnboard } from "@/features/auth/api";
import { useAuth } from "@/features/auth/auth-context";
import { setAuthToken } from "@/lib/api/client";

export default function StudentOnboardingPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [registrationNumber, setRegistrationNumber] = useState("");
  const { refreshUser } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  

  
async function handleSubmit(event: FormEvent<HTMLFormElement>) {
  event.preventDefault();

  setError("");
  setSuccess("");
  setLoading(true);

  try {
    const response = await studentOnboard(
      name.trim(),
      registrationNumber.trim()
    );

    // Save the JWT returned by the backend.
    setAuthToken(response.token);

    // Load the authenticated student's profile and roles.
    await refreshUser();

    router.replace("/academics/overview");
  } catch (error) {
    setError(
      error instanceof Error
        ? error.message
        : "Unable to verify your student details. Please try again."
    );
  } finally {
    setLoading(false);
  }
}


  return (
    <main className="min-h-[calc(100vh-116px)] bg-[#F5F8FC]">
      <div className="mx-auto flex min-h-[calc(100vh-116px)] max-w-7xl items-center justify-center px-4 py-10 sm:px-6 sm:py-16">
        <div className="grid w-full max-w-5xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl lg:grid-cols-2">
          {/* Branded welcome panel */}
          <section className="relative hidden overflow-hidden bg-[#29258F] p-10 text-white lg:flex lg:flex-col lg:justify-between xl:p-12">
            <div
              aria-hidden="true"
              className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#6C7EEA]/30 blur-3xl"
            />

            <div
              aria-hidden="true"
              className="absolute -bottom-32 -left-20 h-80 w-80 rounded-full bg-[#38BDF8]/20 blur-3xl"
            />

            <div className="relative">
              <Link href="/" className="inline-flex">
                <div className="rounded-2xl bg-white px-4 py-3">
                  <Image
                    src="/images/eee-chuka-logo.png"
                    alt="Electrical and Electronic Engineering, Chuka University"
                    width={190}
                    height={75}
                    priority
                    className="h-14 w-auto object-contain"
                  />
                </div>
              </Link>

              <p className="mt-14 text-sm font-bold uppercase tracking-[0.25em] text-[#BFC8FF]">
                Student Access
              </p>

              <h1 className="mt-5 max-w-md text-4xl font-bold leading-tight xl:text-[2.6rem]">
                Your engineering journey starts here.
              </h1>

              <p className="mt-6 max-w-md text-base leading-7 text-indigo-100">
                One community for your academic journey, engineering
                projects, opportunities and everything you will build
                along the way.
              </p>

              <div className="mt-9 flex items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.06] p-4">
                <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#6C7EEA]/25">
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    className="h-5 w-5 text-[#BFC8FF]"
                  >
                    <path
                      d="M12 3 5 6v5c0 4.5 2.9 7.8 7 10 4.1-2.2 7-5.5 7-10V6l-7-3Z"
                      strokeLinejoin="round"
                    />
                    <path
                      d="m9 12 2 2 4-4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>

                <div>
                  <p className="text-sm font-semibold text-white">
                    Access made for you
                  </p>
                  <p className="mt-1 text-sm leading-6 text-indigo-100/80">
                    Your student details must match the records provided
                    by your Class Representative.
                  </p>
                </div>
              </div>
            </div>

            <div className="relative">
              <div className="h-px w-full bg-white/15" />
              <p className="mt-6 text-sm text-indigo-200">
                Chuka University Engineering Community
              </p>
            </div>
          </section>

          {/* Student activation form */}
          <section className="p-6 sm:p-10 lg:p-12">
            <div className="mx-auto max-w-md">
              {/* Mobile branding */}
              <div className="mb-9 flex items-center justify-between gap-3 lg:hidden">
                <Link href="/" className="inline-flex">
                  <Image
                    src="/images/eee-chuka-logo.png"
                    alt="Electrical and Electronic Engineering, Chuka University"
                    width={180}
                    height={70}
                    priority
                    className="h-12 w-auto object-contain sm:h-14"
                  />
                </Link>

                <span className="rounded-full border border-[#6C7EEA]/20 bg-[#EEF0FF] px-3 py-1.5 text-xs font-semibold text-[#29258F]">
                  Student Access
                </span>
              </div>

              <div>
                <p className="text-sm font-bold uppercase tracking-[0.2em] text-[#6C7EEA]">
                  Student onboarding
                </p>

                <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#172033] sm:text-[2.1rem]">
                  Activate your student access
                </h2>

                <p className="mt-4 text-sm leading-6 text-slate-500 sm:text-base">
                  Verify your student details to unlock your academic
                  workspace, class information and learning resources.
                </p>
              </div>

              {/* Activation steps */}
              <div className="mt-6 flex items-center gap-3 rounded-xl border border-[#E3E8F2] bg-[#F8FAFF] p-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EEF0FF] text-[#29258F]">
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    className="h-5 w-5"
                  >
                    <circle cx="11" cy="8" r="4" />
                    <path
                      d="M4 20c.5-3.4 3.2-5.5 7-5.5 2 0 3.6.6 4.8 1.7M17 19l2 2 4-4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>

                <div>
                  <p className="text-sm font-semibold text-[#172033]">
                    Have your class details ready
                  </p>
                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    Use the same name and registration number as your
                    official class record.
                  </p>
                </div>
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
                  <p className="mt-1 text-xs">
                    Redirecting you to your academic overview...
                  </p>
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-7 space-y-5">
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
                    maxLength={120}
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="Enter your registered name"
                    disabled={loading || !!success}
                    className="h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm text-[#172033] outline-none transition placeholder:text-slate-400 focus:border-[#6C7EEA] focus:ring-4 focus:ring-[#6C7EEA]/10 disabled:cursor-not-allowed disabled:bg-slate-50"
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
                    maxLength={50}
                    value={registrationNumber}
                    onChange={(event) =>
                      setRegistrationNumber(event.target.value)
                    }
                    placeholder="e.g. EB24/12345/25"
                    disabled={loading || !!success}
                    className="h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm uppercase text-[#172033] outline-none transition placeholder:normal-case placeholder:text-slate-400 focus:border-[#6C7EEA] focus:ring-4 focus:ring-[#6C7EEA]/10 disabled:cursor-not-allowed disabled:bg-slate-50"
                  />

                  <p className="mt-2 text-xs leading-5 text-slate-400">
                    Enter the registration number exactly as it appears
                    in your class records.
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={loading || !!success}
                  className="flex h-12 w-full items-center justify-center rounded-xl bg-[#29258F] px-5 text-sm font-semibold text-white transition hover:bg-[#201d72] focus:outline-none focus:ring-4 focus:ring-[#6C7EEA]/25 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading ? (
                    <>
                      <span className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                      Activating access...
                    </>
                  ) : (
                    <>
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        className="mr-2 h-4 w-4"
                      >
                        <path
                          d="M12 15V3m0 0L7 8m5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                      Activate Student Access
                    </>
                  )}
                </button>
              </form>

              <div className="my-8 flex items-center gap-4">
                <div className="h-px flex-1 bg-slate-200" />
                <span className="whitespace-nowrap text-xs font-medium text-slate-400">
                  ALREADY ACTIVATED?
                </span>
                <div className="h-px flex-1 bg-slate-200" />
              </div>

              <Link
                href="/auth/login"
                className="flex h-12 w-full items-center justify-center rounded-xl border border-[#29258F]/20 bg-[#F5F8FC] px-5 text-sm font-semibold text-[#29258F] transition hover:border-[#29258F]/40 hover:bg-[#EEF0FF] focus:outline-none focus:ring-4 focus:ring-[#6C7EEA]/15"
              >
                Sign in to Engineering Hub
              </Link>

              <p className="mt-5 text-center text-xs leading-5 text-slate-500">
                Not on your class list? Contact your Class Representative.
              </p>

              <div className="mt-8 text-center">
                <Link
                  href="/"
                  className="text-xs font-medium text-slate-400 transition hover:text-[#29258F]"
                >
                  ← Back to Engineering Hub
                </Link>
              </div>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
