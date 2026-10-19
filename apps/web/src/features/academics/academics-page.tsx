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

    if (platformRole === "SUPER_ADMIN" || platformRole === "ADMIN") {
      router.replace("/academics/admin/resources");
      return;
    }

    // Class representatives are students too.
    // Give them the normal academic view instead of redirecting
    // them automatically to the management workspace.
    if (organizationRoles.includes("CLASS_REP")) {
      router.replace("/academics/overview");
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
      <section className="relative overflow-hidden bg-[#29258F] px-6 py-20 text-white md:py-28">
        <div className="absolute -right-20 -top-24 h-72 w-72 rounded-full bg-[#6C7EEA]/20 blur-3xl" />
        <div className="absolute -bottom-32 left-1/3 h-72 w-72 rounded-full bg-[#38BDF8]/10 blur-3xl" />

        <div className="relative mx-auto max-w-6xl">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#38BDF8]">
            Engineering Hub
          </p>

          <h1 className="mt-5 max-w-3xl text-4xl font-bold tracking-tight md:text-6xl">
            Your academic journey starts here.
          </h1>

          <p className="mt-6 max-w-2xl text-base leading-8 text-white/80 md:text-lg">
            Your classes, timetables, learning resources, and academic updates —
            all in one place.
          </p>

          <div className="mt-9 grid max-w-2xl gap-4 sm:grid-cols-2">
            <Link
              href="/auth/student/login"
              className="inline-flex items-center justify-center rounded-xl bg-white px-7 py-4 text-sm font-bold text-[#29258F] transition hover:bg-[#EEF0FF]"
            >
              Student Login
              <span className="ml-3" aria-hidden="true">
                →
              </span>
            </Link>

            <Link
              href="/auth/student/onboard"
              className="inline-flex items-center justify-center rounded-xl border border-white/30 px-7 py-4 text-sm font-semibold text-white transition hover:bg-white/10"
            >
              Activate Student Account
            </Link>
          </div>

          <p className="mt-5 text-sm text-white/65">
            Already activated your student account? Use Student Login whenever
            you return to Academics.
          </p>

          <p className="mt-4 text-sm text-white/75">
            Staff or using another Engineering Hub account?{" "}
            <Link
              href="/auth/login"
              className="font-semibold text-white underline underline-offset-4 hover:text-[#38BDF8]"
            >
              Sign in with email
            </Link>
          </p>
        </div>
      </section>

      <section className="px-6 py-12 md:py-16">
        <div className="mx-auto grid max-w-6xl gap-6 md:grid-cols-3">
          <article className="rounded-2xl border border-[#E3E8F2] bg-white p-6">
            <h2 className="font-bold text-[#29258F]">Academic resources</h2>
            <p className="mt-3 text-sm leading-6 text-slate-600">
              Access learning materials and resources available to your academic
              programme.
            </p>
          </article>

          <article className="rounded-2xl border border-[#E3E8F2] bg-white p-6">
            <h2 className="font-bold text-[#29258F]">Classes and timetables</h2>
            <p className="mt-3 text-sm leading-6 text-slate-600">
              Keep track of scheduled classes, venues, and examination
              information.
            </p>
          </article>

          <article className="rounded-2xl border border-[#E3E8F2] bg-white p-6">
            <h2 className="font-bold text-[#29258F]">
              Your academic community
            </h2>
            <p className="mt-3 text-sm leading-6 text-slate-600">
              Stay connected with academic activities and updates from your
              faculty.
            </p>
          </article>
        </div>
      </section>
    </main>
  );
}
