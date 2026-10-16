"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/features/auth/auth-context";
import { getMyClass } from "./api";
import type { ClassList } from "./types";

const managementCards = [
  {
    title: "Exam Timetable",
    description: "Schedule examinations, manage dates, and update venues.",
    href: "/class-rep/exams",
    action: "Manage examinations",
    number: "02",
    accent: "border-sky-200 bg-sky-50 text-sky-800",
  },
  {
    title: "Units",
    description: "Set up the units for your programme, year, and semester.",
    href: "/class-rep/units",
    action: "Manage units",
    number: "03",
    accent: "border-violet-200 bg-violet-50 text-violet-800",
  },
  {
    title: "Class List",
    description: "View students, add individuals, and upload a class list.",
    href: "/class-rep/class-list",
    action: "Manage students",
    number: "04",
    accent: "border-teal-200 bg-teal-50 text-teal-800",
  },
  {
    title: "Exam Cards",
    description:
      "Track submissions, find outstanding cards, and download files.",
    href: "/class-rep/exam-cards",
    action: "Track submissions",
    number: "05",
    accent: "border-amber-200 bg-amber-50 text-amber-800",
  },
];

export default function ClassRepDashboard() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  const [assignedClass, setAssignedClass] = useState<ClassList | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const hasAccess =
    user?.organizationRoles?.includes("CLASS_REP") ||
    user?.platformRole === "SUPER_ADMIN";

  useEffect(() => {
    if (authLoading || !hasAccess) return;

    let cancelled = false;

    async function loadAssignedClass() {
      try {
        setLoading(true);
        setError(null);

        const result = await getMyClass();

        if (cancelled) return;

        if (!result) {
          router.replace("/academics/class-register");
          return;
        }

        setAssignedClass(result);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load your assigned class.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadAssignedClass();

    return () => {
      cancelled = true;
    };
  }, [authLoading, hasAccess, router]);

  if (authLoading || (hasAccess && loading)) {
    return (
      <section className="flex min-h-[60vh] items-center justify-center">
        <div className="text-center">
          <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-slate-200 border-t-[#29258F]" />
          <p className="mt-4 text-sm text-slate-500">
            Preparing your class overview...
          </p>
        </div>
      </section>
    );
  }

  if (!hasAccess) {
    return (
      <section className="mx-auto max-w-2xl rounded-2xl border border-red-100 bg-white p-8 text-center">
        <h1 className="text-xl font-bold text-[#172033]">
          Class Representative Access Required
        </h1>
        <p className="mt-3 text-sm leading-6 text-slate-500">
          This workspace is available to assigned class representatives and
          super admins.
        </p>
        <Link
          href="/academics"
          className="mt-6 inline-flex rounded-lg bg-[#29258F] px-5 py-3 text-sm font-semibold text-white hover:bg-[#201d72]"
        >
          Back to Academics
        </Link>
      </section>
    );
  }

  const classLabel = assignedClass
    ? [
        assignedClass.programme?.code ?? assignedClass.programme?.name,
        assignedClass.yearOfStudy != null
          ? `Year ${assignedClass.yearOfStudy}`
          : null,
        assignedClass.semester != null
          ? `Semester ${assignedClass.semester}`
          : null,
      ]
        .filter(Boolean)
        .join(" · ")
    : "Assigned class";

  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-3xl bg-[#29258F] p-6 text-white shadow-sm sm:p-9 lg:p-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full border-[36px] border-white/5"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-28 right-40 h-64 w-64 rounded-full bg-[#6C7EEA]/20 blur-3xl"
        />

        <div className="relative">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-200">
            Class operations
          </p>
          <h1 className="mt-3 max-w-2xl text-3xl font-bold tracking-tight sm:text-4xl">
            Welcome back,{" "}
            {user?.name?.trim().split(/\s+/)[0] || "Representative"}.
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-6 text-indigo-100 sm:text-base">
            Keep your class organised. Manage teaching schedules, examination
            dates, units, and student administration from one workspace.
          </p>

          <div className="mt-6 inline-flex max-w-full items-center gap-3 rounded-xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/15">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                className="h-5 w-5"
                aria-hidden="true"
              >
                <rect x="3" y="5" width="18" height="16" rx="2" />
                <path d="M16 3v4M8 3v4M3 10h18" />
              </svg>
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-200">
                Your assigned class
              </p>
              <p className="mt-1 break-words text-sm font-semibold">
                {classLabel}
              </p>
              {assignedClass?.academicYear?.name && (
                <p className="mt-1 text-xs text-indigo-100">
                  {assignedClass.academicYear.name}
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 sm:flex-row sm:items-center sm:justify-between"
        >
          <p>{error}</p>
          <button
            type="button"
            onClick={() => router.refresh()}
            className="shrink-0 self-start font-semibold underline underline-offset-4 sm:self-auto"
          >
            Retry
          </button>
        </div>
      )}

      <section className="grid gap-4 lg:grid-cols-[1.35fr_1fr]">
        <Link
          href="/class-rep/timetable"
          className="group relative overflow-hidden rounded-2xl border border-indigo-100 bg-white p-6 transition duration-200 hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-lg sm:p-7"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-[#29258F] transition group-hover:bg-[#29258F] group-hover:text-white">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                className="h-6 w-6"
                aria-hidden="true"
              >
                <rect x="3" y="5" width="18" height="16" rx="2" />
                <path d="M16 3v4M8 3v4M3 10h18M8 14h3M8 17h7" />
              </svg>
            </div>
            <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
              Priority 01
            </span>
          </div>

          <h2 className="mt-6 text-xl font-bold text-[#172033] sm:text-2xl">
            Class Timetable
          </h2>
          <p className="mt-2 max-w-lg text-sm leading-6 text-slate-500">
            Build and maintain your class schedule. Coordinate units, times,
            venues, and lecturers in one place.
          </p>

          <div className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-[#29258F]">
            Manage timetable
            <span
              aria-hidden="true"
              className="transition-transform group-hover:translate-x-1"
            >
              →
            </span>
          </div>
        </Link>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-7">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-400">
            Recommended workflow
          </p>
          <h2 className="mt-3 text-lg font-bold text-[#172033]">
            Set up your semester
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            Configure your units before creating timetable sessions so you can
            select the correct unit for each class.
          </p>
          <Link
            href="/class-rep/units"
            className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-[#29258F] hover:underline"
          >
            Start with Units <span aria-hidden="true">→</span>
          </Link>
        </div>
      </section>

      <section>
        <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#6C7EEA]">
              Management workspace
            </p>
            <h2 className="mt-1 text-xl font-bold text-[#172033]">
              Everything your class needs
            </h2>
          </div>
          <p className="text-sm text-slate-500">
            Choose a section to get started.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {managementCards.map((card) => (
            <Link
              key={card.href}
              href={card.href}
              className="group rounded-2xl border border-slate-200 bg-white p-5 transition duration-200 hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md"
            >
              <div className="flex items-center justify-between gap-3">
                <span
                  className={`inline-flex rounded-lg border px-2.5 py-1 text-xs font-bold ${card.accent}`}
                >
                  {card.number}
                </span>
                <span className="text-lg text-slate-300 transition group-hover:translate-x-1 group-hover:text-[#29258F]">
                  →
                </span>
              </div>
              <h3 className="mt-5 font-bold text-[#172033]">{card.title}</h3>
              <p className="mt-2 min-h-12 text-sm leading-6 text-slate-500">
                {card.description}
              </p>
              <p className="mt-4 text-sm font-semibold text-[#29258F]">
                {card.action}
              </p>
            </Link>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-400">
              Keep in view
            </p>
            <h2 className="mt-1 text-lg font-bold text-[#172033]">
              Maintain an up-to-date class
            </h2>
            <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-500">
              Keep the student register accurate and check exam-card submissions
              when collection is required.
            </p>
          </div>
          <Link
            href="/class-rep/class-list"
            className="inline-flex shrink-0 items-center justify-center rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-[#29258F]"
          >
            Open class list
          </Link>
        </div>
      </section>
    </div>
  );
}
