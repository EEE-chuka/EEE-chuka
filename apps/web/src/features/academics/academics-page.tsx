
"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

import { useAuth } from "@/features/auth/auth-context";

export default function AcademicsPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();

  useEffect(() => {
    if (authLoading || !user) {
      return;
    }

    const { platformRole, organizationRoles = [] } = user;

    if (
      platformRole === "SUPER_ADMIN" ||
      platformRole === "ADMIN"
    ) {
      router.replace("/academics/admin/resources");
      return;
    }

    if (organizationRoles.includes("CLASS_REP")) {
      // Login already checks whether the representative has a class.
      // Keep the dashboard as the destination for an assigned representative.
      router.replace("/class-rep");
      return;
    }

    if (organizationRoles.includes("STUDENT")) {
      router.replace("/academics/overview");
    }
  }, [authLoading, user, router]);

  if (authLoading || user) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center bg-[#F5F8FC] px-6">
        <div className="text-center">
          <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-slate-200 border-t-[#29258F]" />
          <p className="mt-4 text-sm text-slate-500">
            Preparing your Academics workspace...
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#F5F8FC]">
      <section className="bg-[#29258F] px-6 py-16 text-white md:py-20">
        <div className="mx-auto max-w-6xl">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#38BDF8]">
            Engineering Hub
          </p>

          <h1 className="mt-4 text-4xl font-bold tracking-tight md:text-5xl">
            Your academic journey starts here.
          </h1>

          <p className="mt-5 max-w-2xl text-base leading-7 text-white/80 md:text-lg">
            Access your learning workspace or manage your assigned class.
            Choose the option that matches your role.
          </p>
        </div>
      </section>

      <section className="px-6 py-14 md:py-20">
        <div className="mx-auto max-w-6xl">
          <div className="mb-9">
            <p className="text-sm font-semibold uppercase tracking-[0.15em] text-[#6C7EEA]">
              Get started
            </p>

            <h2 className="mt-2 text-2xl font-bold text-[#172033] md:text-3xl">
              How would you like to continue?
            </h2>

            <p className="mt-3 max-w-2xl leading-7 text-slate-600">
              Students can onboard using their registration details.
              Class representatives can sign in to register or manage
              their assigned class.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <article className="rounded-2xl border border-[#E3E8F2] bg-white p-7 shadow-sm transition hover:-translate-y-1 hover:shadow-lg md:p-9">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EEF0FF] text-[#29258F]">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  className="h-7 w-7"
                >
                  <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5z" />
                  <path d="M4 5.5v16M8 7h8M8 11h8" />
                </svg>
              </div>

              <h3 className="mt-6 text-xl font-bold text-[#172033]">
                Student Onboarding
              </h3>

              <p className="mt-3 text-sm leading-6 text-slate-600">
                Set up your student access using your name and
                registration number to enter the academic workspace.
              </p>

              <Link
                href="/auth/student/onboard"
                className="mt-7 inline-flex w-full items-center justify-center rounded-xl bg-[#29258F] px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-[#201d72]"
              >
                Start student onboarding
              </Link>

              <p className="mt-4 text-center text-sm text-slate-500">
                Already onboarded?{" "}
                <Link
                  href="/auth/login"
                  className="font-semibold text-[#29258F] hover:underline"
                >
                  Sign in
                </Link>
              </p>
            </article>

            <article className="rounded-2xl border border-[#E3E8F2] bg-white p-7 shadow-sm transition hover:-translate-y-1 hover:shadow-lg md:p-9">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E6F8F7] text-[#087F83]">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  className="h-7 w-7"
                >
                  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="M20 8v6M23 11h-6" />
                </svg>
              </div>

              <h3 className="mt-6 text-xl font-bold text-[#172033]">
                Class Representative
              </h3>

              <p className="mt-3 text-sm leading-6 text-slate-600">
                Sign in with your assigned account to register your class,
                manage its student list, track exam cards, and maintain
                class timetables.
              </p>

              <Link
                href="/auth/login"
                className="mt-7 inline-flex w-full items-center justify-center rounded-xl border border-[#087F83]/20 bg-[#E6F8F7] px-5 py-3.5 text-sm font-semibold text-[#087F83] transition hover:bg-[#D3F3F1]"
              >
                Sign in as Class Rep
              </Link>

              <p className="mt-4 text-center text-sm text-slate-500">
                Class Rep access must be assigned to your account.
              </p>
            </article>
          </div>

          <div className="mt-8 text-center">
            <Link
              href="/"
              className="text-sm font-medium text-slate-500 transition hover:text-[#29258F]"
            >
              ← Back to Engineering Hub
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
