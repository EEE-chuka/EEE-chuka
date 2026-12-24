

"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import DashboardShell from "@/components/dashboard/dashboard-shell";
import { useClassRep } from "@/components/class-rep/class-rep-provider";

type Unit = {
  id: string;
  code: string;
  name: string;
};

type TimetableEntry = {
  id: string;
  dayOfWeek: string;
  startTime: string;
  endTime: string;
  venue: string | null;
  lecturer: string | null;
  status: string;
  displayStatus: string;
  unit: Unit;
};

type ExamEntry = {
  id: string;
  examType: "CAT" | "END_SEMESTER" | "SUPPLEMENTARY";
  examDate: string;
  startTime: string;
  endTime: string;
  venue: string;
  status: string;
  displayStatus: string;
  unit: Unit;
};

type ApiResponse<T> = {
  success: boolean;
  message?: string;
  data: T;
};

const dayNames = [
  "SUNDAY",
  "MONDAY",
  "TUESDAY",
  "WEDNESDAY",
  "THURSDAY",
  "FRIDAY",
  "SATURDAY",
];

function formatTime(time: string) {
  const [hours, minutes] = time.split(":").map(Number);
  const date = new Date(2000, 0, 1, hours, minutes);

  return date.toLocaleTimeString("en-KE", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

function formatDate(dateString: string) {
  return new Date(dateString).toLocaleDateString("en-KE", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function assessmentLabel(type: ExamEntry["examType"]) {
  switch (type) {
    case "CAT":
      return "CAT";
    case "END_SEMESTER":
      return "END SEMESTER";
    case "SUPPLEMENTARY":
      return "SUPPLEMENTARY";
    default:
      return type;
  }
}

function assessmentColor(type: ExamEntry["examType"]) {
  switch (type) {
    case "CAT":
      return "bg-[#F1EAFE] text-[#7651B7] border-[#E7DAFC]";
    case "END_SEMESTER":
      return "bg-blue-50 text-blue-700 border-blue-100";
    case "SUPPLEMENTARY":
      return "bg-amber-50 text-amber-700 border-amber-100";
    default:
      return "bg-slate-50 text-slate-600 border-slate-100";
  }
}

function getTimetableStatus(entry: TimetableEntry) {
  const status = (entry.status || "").toUpperCase();
  const displayStatus = (entry.displayStatus || "").toUpperCase();

  if (status === "CANCELLED") return "CANCELLED";
  if (status === "BOUNCED") return "BOUNCED";
  if (status === "RESCHEDULED") return "RESCHEDULED";

  return displayStatus || status || "SCHEDULED";
}

function timetableStatusColor(status: string) {
  switch (status) {
    case "CANCELLED":
      return "bg-red-50 text-red-700 border border-red-100";

    case "BOUNCED":
      return "bg-amber-50 text-amber-700 border border-amber-100";

    case "RESCHEDULED":
      return "bg-purple-50 text-purple-700 border border-purple-100";

    case "ONGOING":
      return "bg-green-50 text-green-700 border border-green-100";

    default:
      return "bg-blue-50 text-blue-700 border border-blue-100";
  }
}

function DashboardSkeleton() {
  return (
    <div
      className="space-y-6"
      role="status"
      aria-label="Loading class representative dashboard"
      aria-busy="true"
    >
      <section className="rounded-2xl bg-[#292469] p-4 shadow-md sm:p-6">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div className="space-y-3">
            <div className="h-3 w-36 animate-pulse rounded bg-white/20" />
            <div className="h-6 w-64 max-w-full animate-pulse rounded bg-white/20" />
            <div className="h-3 w-44 animate-pulse rounded bg-white/10" />
          </div>

          <div className="grid grid-cols-3 gap-2 sm:gap-4">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-20 w-20 animate-pulse rounded-xl bg-white/15 sm:w-24"
              />
            ))}
          </div>
        </div>
      </section>

      <section>
        <div className="mb-3 space-y-2">
          <div className="h-4 w-36 animate-pulse rounded bg-slate-200" />
          <div className="h-3 w-48 animate-pulse rounded bg-slate-100" />
        </div>

        <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="rounded-2xl border border-[#EDE9F4] bg-white p-3 shadow-sm sm:p-5"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 space-y-3">
                  <div className="h-3 w-28 animate-pulse rounded bg-slate-200" />
                  <div className="h-9 w-14 animate-pulse rounded bg-slate-200" />
                </div>

                <div className="h-9 w-9 animate-pulse rounded-xl bg-slate-100 sm:h-11 sm:w-11" />
              </div>

              <div className="mt-5 h-3 w-36 animate-pulse rounded bg-slate-100" />
            </div>
          ))}
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-[#EDE9F4] bg-white shadow-sm">
        <div className="border-b border-slate-100 px-4 py-4 sm:px-6">
          <div className="h-4 w-36 animate-pulse rounded bg-slate-200" />
          <div className="mt-3 h-3 w-48 animate-pulse rounded bg-slate-100" />
        </div>

        <div className="divide-y divide-slate-100">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="flex gap-3 px-4 py-4 sm:gap-5 sm:px-6"
            >
              <div className="w-[76px] shrink-0 space-y-2 border-r border-slate-100 pr-3 sm:w-24">
                <div className="h-3 w-16 animate-pulse rounded bg-slate-200" />
                <div className="h-3 w-12 animate-pulse rounded bg-slate-100" />
              </div>

              <div className="min-w-0 flex-1 space-y-3">
                <div className="h-3 w-52 max-w-full animate-pulse rounded bg-slate-200" />
                <div className="h-3 w-32 animate-pulse rounded bg-slate-100" />
                <div className="h-3 w-40 max-w-full animate-pulse rounded bg-slate-100" />
              </div>

              <div className="h-6 w-20 shrink-0 animate-pulse rounded-full bg-slate-100" />
            </div>
          ))}
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-[#EDE9F4] bg-white shadow-sm">
        <div className="border-b border-slate-100 px-4 py-4 sm:px-6">
          <div className="h-4 w-44 animate-pulse rounded bg-slate-200" />
          <div className="mt-3 h-3 w-48 animate-pulse rounded bg-slate-100" />
        </div>

        <div className="divide-y divide-slate-100">
          {[1, 2].map((item) => (
            <div
              key={item}
              className="flex flex-col gap-4 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6"
            >
              <div className="space-y-3">
                <div className="h-5 w-24 animate-pulse rounded bg-slate-100" />
                <div className="h-4 w-56 max-w-full animate-pulse rounded bg-slate-200" />
                <div className="h-3 w-36 animate-pulse rounded bg-slate-100" />
              </div>

              <div className="space-y-3 sm:text-right">
                <div className="h-3 w-32 animate-pulse rounded bg-slate-200" />
                <div className="h-3 w-24 animate-pulse rounded bg-slate-100" />
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-[#EDE9F4] bg-white p-4 shadow-sm sm:p-6">
        <div className="h-4 w-40 animate-pulse rounded bg-slate-200" />

        <div className="mt-5 grid grid-cols-2 gap-3">
          {[1, 2].map((item) => (
            <div key={item} className="rounded-xl bg-slate-50 p-4">
              <div className="h-3 w-24 animate-pulse rounded bg-slate-100" />
              <div className="mt-3 h-8 w-12 animate-pulse rounded bg-slate-200" />
            </div>
          ))}
        </div>
      </section>

      <span className="sr-only">Loading your academic overview...</span>
    </div>
  );
}

export default function ClassRepDashboardPage() {
  const router = useRouter();

  const {
    classData,
    isLoading: classLoading,
    error: classError,
  } = useClassRep();

  const [timetable, setTimetable] = useState<TimetableEntry[]>([]);
  const [exams, setExams] = useState<ExamEntry[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [currentDate, setCurrentDate] = useState<Date | null>(null);
  const loadDashboard = useCallback(
    async (signal?: AbortSignal) => {
      if (!classData?.id) return;

      try {
        const classId = encodeURIComponent(classData.id);

        const [timetableResponse, examResponse] = await Promise.all([
          fetch(`/api/timetable/class/${classId}`, {
            method: "GET",
            cache: "no-store",
            signal,
          }),

          fetch(`/api/timetable/exams/class/${classId}`, {
            method: "GET",
            cache: "no-store",
            signal,
          }),
        ]);

        const [timetableResult, examResult] = await Promise.all([
          timetableResponse.json() as Promise<
            ApiResponse<TimetableEntry[]>
          >,

          examResponse.json() as Promise<ApiResponse<ExamEntry[]>>,
        ]);

        if (signal?.aborted) return;

        if (
          timetableResponse.status === 401 ||
          examResponse.status === 401
        ) {
          router.replace("/login");
          return;
        }

        if (
          timetableResponse.status === 403 ||
          examResponse.status === 403
        ) {
          throw new Error(
            "You do not have permission to view this class timetable or examination timetable."
          );
        }

        if (!timetableResponse.ok || !timetableResult.success) {
          throw new Error(
            timetableResult.message || "Unable to load your timetable."
          );
        }

        if (!examResponse.ok || !examResult.success) {
          throw new Error(
            examResult.message ||
            "Unable to load your examination timetable."
          );
        }

        setError("");
        setTimetable(timetableResult.data ?? []);
        setExams(examResult.data ?? []);
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load your dashboard."
        );
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [classData, router]
  );

  // Load dashboard-specific information after shared class data is ready.
  useEffect(() => {
    if (classLoading) return;

    if (classError) return;

    if (!classData) return;

    const controller = new AbortController();

    // The loader updates React state only after its asynchronous requests settle.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadDashboard(controller.signal);

    return () => {
      controller.abort();
    };
  }, [classLoading, classError, classData, loadDashboard]);

  // Refresh dashboard-specific information when the user returns to this tab.
  useEffect(() => {
    let refreshTimeout: ReturnType<typeof setTimeout> | undefined;

    const handleVisibilityChange = () => {
      if (document.visibilityState !== "visible") return;

      if (refreshTimeout) {
        clearTimeout(refreshTimeout);
      }

      refreshTimeout = setTimeout(() => {
        setCurrentDate(new Date());
        void loadDashboard();
      }, 250);
    };

    document.addEventListener(
      "visibilitychange",
      handleVisibilityChange
    );

    return () => {
      document.removeEventListener(
        "visibilitychange",
        handleVisibilityChange
      );

      if (refreshTimeout) {
        clearTimeout(refreshTimeout);
      }
    };
  }, [loadDashboard]);

  // Today's timetable entries, including cancelled and rescheduled entries.
  const todayClasses = useMemo(() => {
    if (!currentDate) return [];

    const today = dayNames[currentDate.getDay()];

    return timetable
      .filter(
        (entry) => entry.dayOfWeek.toUpperCase() === today
      )
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  }, [timetable, currentDate]);

  // Upcoming examinations and CATs.
  const upcomingExams = useMemo(() => {
    if (!currentDate) return [];

    return exams
      .filter((exam) => {
        const examDate = new Date(exam.examDate);
        const [hours, minutes] = exam.startTime.split(":").map(Number);

        examDate.setHours(hours, minutes, 0, 0);

        return (
          examDate >= currentDate &&
          exam.status === "SCHEDULED" &&
          exam.displayStatus !== "CANCELLED" &&
          exam.displayStatus !== "BOUNCED"
        );
      })
      .sort((a, b) => {
        const dateDifference =
          new Date(a.examDate).getTime() -
          new Date(b.examDate).getTime();

        return (
          dateDifference ||
          a.startTime.localeCompare(b.startTime)
        );
      })
      .slice(0, 5);
  }, [exams, currentDate]);

  const todayLabel = currentDate
    ? currentDate.toLocaleDateString("en-KE", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    })
    : "";

  const overviewCards = [
    {
      title: "Eligible Students",
      value: classData?.eligibleStudentCount ?? 0,
      subtitle: "Approved class records",
      icon: "♧",
      accent: "bg-[#F0EAFE]",
      iconColor: "text-[#7956BA]",
      line: "bg-[#9274D5]",
      href: "/class-rep/dashboard/class-list",
    },
    {
      title: "Today's Classes",
      value: todayClasses.length,
      subtitle: "Timetable entries today",
      icon: "▦",
      accent: "bg-blue-50",
      iconColor: "text-blue-700",
      line: "bg-blue-500",
      href: "/class-rep/dashboard/timetable",
    },
    {
      title: "Upcoming Assessments",
      value: upcomingExams.length,
      subtitle: "CATs and examinations",
      icon: "▣",
      accent: "bg-amber-50",
      iconColor: "text-amber-700",
      line: "bg-amber-500",
      href: "/class-rep/dashboard/exams",
    },
  ];

  return (
    <DashboardShell
      role="CLASS_REP"
      title="Dashboard Overview"
      description="Academic activities and class management"
      userName="Class Representative"
    >
      <div className="mx-auto max-w-[1400px] space-y-6">
        {/* PAGE HEADING */}
        <section className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#9274D5]">
              CLASS REPRESENTATIVE PORTAL
            </p>

            <h2 className="mt-2 text-lg font-extrabold tracking-tight text-[#292469] sm:text-2xl">
              Academic Overview
            </h2>

            <p className="mt-1 text-xs text-slate-500 sm:text-sm">
              Monitor your class schedule, assessments and student statistics.
            </p>
          </div>

          <div className="flex w-fit items-center gap-2 rounded-xl border border-[#EAE4F4] bg-white px-3 py-2.5 shadow-sm">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#F0EAFE] text-sm text-[#7956BA]">
              ◷
            </span>

            <div>
              <p className="text-[9px] font-semibold uppercase tracking-wide text-slate-400">
                Today
              </p>

              <p className="text-[10px] font-bold text-[#292469] sm:text-xs">
                {todayLabel}
              </p>
            </div>
          </div>
        </section>

        {/* LOADING STATE */}
        {(classLoading || loading && !classError) && <DashboardSkeleton />}

        {/* ERROR STATE */}
        {!classLoading && (error || classError) && (
          <section className="rounded-2xl border border-red-100 bg-white p-6 text-center sm:p-8">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-xl text-red-600">
              !
            </div>

            <h2 className="mt-3 text-sm font-bold text-slate-800">
              Unable to load dashboard
            </h2>

            <p className="mt-2 text-xs text-slate-500">
              {error || classError}
            </p>

            <button
              type="button"
              onClick={() => {
                if (classError) {
                  router.refresh();
                } else {
                  void loadDashboard();
                }
              }}
              className="mt-5 rounded-xl bg-[#292469] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#40368D]"
            >
              Try again
            </button>
          </section>
        )}

        {/* DASHBOARD CONTENT */}
        {!classLoading && !loading && !error && !classError && classData && (
          <>
            {/* CLASS INFORMATION */}
            <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#292469] via-[#40358B] to-[#7256B7] p-4 text-white shadow-md sm:p-6">
              <div className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full border-[24px] border-white/5" />

              <div className="pointer-events-none absolute -bottom-20 right-24 h-40 w-40 rounded-full border-[20px] border-white/5" />

              <div className="relative z-10 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
                <div className="min-w-0">
                  <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-white/60">
                    REGISTERED PROGRAMME
                  </p>

                  <h2 className="mt-2 max-w-2xl text-base font-bold leading-snug sm:text-xl">
                    {classData.programme.name}
                  </h2>

                  <p className="mt-1 text-[11px] text-white/65">
                    {classData.programme.faculty.name}
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-2 sm:gap-4">
                  <div className="rounded-xl border border-white/10 bg-white/10 px-2.5 py-3 text-center backdrop-blur-sm sm:min-w-24 sm:px-4">
                    <p className="text-[8px] font-semibold uppercase text-white/60">
                      Year
                    </p>

                    <p className="mt-1 text-sm font-bold sm:text-lg">
                      {classData.yearOfStudy}
                    </p>
                  </div>

                  <div className="rounded-xl border border-white/10 bg-white/10 px-2.5 py-3 text-center backdrop-blur-sm sm:min-w-24 sm:px-4">
                    <p className="text-[8px] font-semibold uppercase text-white/60">
                      Semester
                    </p>

                    <p className="mt-1 text-sm font-bold sm:text-lg">
                      {classData.semester}
                    </p>
                  </div>

                  <div className="rounded-xl border border-white/10 bg-white/10 px-2.5 py-3 text-center backdrop-blur-sm sm:min-w-24 sm:px-4">
                    <p className="text-[8px] font-semibold uppercase text-white/60">
                      Academic year
                    </p>

                    <p className="mt-1 text-xs font-bold sm:text-sm">
                      {classData.academicYear.name}
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* SUMMARY CARDS */}
            <section>
              <div className="mb-3">
                <h3 className="text-sm font-bold text-[#292469]">
                  Class at a Glance
                </h3>

                <p className="mt-0.5 text-[10px] text-slate-400">
                  Your key academic indicators
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3">
                {overviewCards.map((card) => (
                  <Link
                    key={card.title}
                    href={card.href}
                    className="group relative min-w-0 overflow-hidden rounded-2xl border border-[#EDE9F4] bg-white p-3 shadow-[0_3px_12px_rgba(41,36,105,0.04)] transition duration-200 hover:-translate-y-1 hover:shadow-[0_10px_25px_rgba(41,36,105,0.10)] sm:p-5"
                  >
                    <div
                      className={`absolute left-0 top-0 h-full w-1 ${card.line}`}
                    />

                    <div className="flex items-start justify-between gap-1">
                      <div className="min-w-0">
                        <p className="text-[9px] font-bold uppercase leading-snug tracking-wide text-slate-500 sm:text-[10px]">
                          {card.title}
                        </p>

                        <h3 className="mt-3 text-2xl font-extrabold leading-none tracking-tight text-[#292469] sm:mt-4 sm:text-4xl">
                          {card.value}
                        </h3>
                      </div>

                      <div
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-sm sm:h-11 sm:w-11 sm:text-xl ${card.accent} ${card.iconColor}`}
                      >
                        {card.icon}
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-1 border-t border-slate-100 pt-2.5 sm:mt-5 sm:pt-3">
                      <p className="min-w-0 truncate text-[9px] text-slate-400 sm:text-[11px]">
                        {card.subtitle}
                      </p>

                      <span className="shrink-0 text-xs text-[#9274D5] transition group-hover:translate-x-1">
                        →
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </section>

            {/* TODAY'S CLASSES */}
            <section className="overflow-hidden rounded-2xl border border-[#EDE9F4] bg-white shadow-[0_3px_12px_rgba(41,36,105,0.04)]">
              <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-4 sm:px-6">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-sm text-blue-700">
                      ▦
                    </span>

                    <h3 className="text-sm font-bold text-[#292469]">
                      Today&apos;s Timetable
                    </h3>
                  </div>

                  <p className="mt-1.5 text-[10px] text-slate-400">
                    Your scheduled classes for today
                  </p>
                </div>

                <Link
                  href="/class-rep/dashboard/timetable"
                  className="shrink-0 text-[10px] font-bold text-[#9274D5] hover:underline sm:text-xs"
                >
                  View timetable →
                </Link>
              </div>

              {!currentDate ? (
                <div className="space-y-4 px-4 py-6 sm:px-6">
                  {[1, 2, 3].map((item) => (
                    <div
                      key={item}
                      className="flex gap-4"
                    >
                      <div className="w-20 space-y-2">
                        <div className="h-3 w-16 animate-pulse rounded bg-slate-200" />
                        <div className="h-3 w-12 animate-pulse rounded bg-slate-100" />
                      </div>

                      <div className="flex-1 space-y-2">
                        <div className="h-3 w-2/3 animate-pulse rounded bg-slate-200" />
                        <div className="h-3 w-1/3 animate-pulse rounded bg-slate-100" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : todayClasses.length === 0 ? (
                <div className="px-4 py-10 text-center sm:py-12">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F5F2FA] text-xl text-[#9274D5]">
                    ▦
                  </div>

                  <p className="mt-3 text-xs font-bold text-slate-700">
                    No classes scheduled today
                  </p>

                  <p className="mt-1 text-[10px] text-slate-400">
                    Your timetable entries for today will appear here.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {todayClasses.map((entry, index) => {
                    const status = getTimetableStatus(entry);

                    return (
                      <div
                        key={entry.id}
                        className="flex gap-3 px-4 py-4 transition hover:bg-[#FCFBFE] sm:gap-5 sm:px-6"
                      >
                        <div className="w-[76px] shrink-0 border-r border-slate-100 pr-3 sm:w-24">
                          <p className="text-[10px] font-extrabold text-[#292469] sm:text-xs">
                            {formatTime(entry.startTime)}
                          </p>

                          <p className="mt-1 text-[9px] text-slate-400">
                            {formatTime(entry.endTime)}
                          </p>
                        </div>

                        <div className="flex min-w-0 flex-1 items-start gap-3">
                          <div className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F0EAFE] text-xs font-bold text-[#7956BA] sm:flex">
                            {String(index + 1).padStart(2, "0")}
                          </div>

                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-bold text-slate-800 sm:text-sm">
                              {entry.unit.code} - {entry.unit.name}
                            </p>

                            <p className="mt-1 truncate text-[10px] text-slate-400">
                              {entry.lecturer || "Lecturer not specified"}
                            </p>

                            <p className="mt-1 truncate text-[10px] text-slate-400">
                              Venue: {entry.venue || "Not specified"}
                            </p>
                          </div>

                          <span
                            className={`shrink-0 rounded-full px-2 py-1 text-[8px] font-bold ${timetableStatusColor(
                              status
                            )}`}
                          >
                            {status}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* UPCOMING ASSESSMENTS */}
            <section className="overflow-hidden rounded-2xl border border-[#EDE9F4] bg-white shadow-[0_3px_12px_rgba(41,36,105,0.04)]">
              <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-4 sm:px-6">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-sm text-amber-700">
                      ▣
                    </span>

                    <h3 className="text-sm font-bold text-[#292469]">
                      Upcoming Assessments
                    </h3>
                  </div>

                  <p className="mt-1.5 text-[10px] text-slate-400">
                    CATs and scheduled examinations
                  </p>
                </div>

                <Link
                  href="/class-rep/dashboard/exams"
                  className="shrink-0 text-[10px] font-bold text-[#9274D5] hover:underline sm:text-xs"
                >
                  View all →
                </Link>
              </div>

              {!currentDate ? (
                <div className="space-y-4 px-4 py-6 sm:px-6">
                  {[1, 2].map((item) => (
                    <div key={item} className="space-y-2">
                      <div className="h-4 w-24 animate-pulse rounded bg-slate-100" />
                      <div className="h-3 w-1/2 animate-pulse rounded bg-slate-200" />
                      <div className="h-3 w-1/3 animate-pulse rounded bg-slate-100" />
                    </div>
                  ))}
                </div>
              ) : upcomingExams.length === 0 ? (
                <div className="px-4 py-10 text-center sm:py-12">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-xl text-amber-600">
                    ▣
                  </div>

                  <p className="mt-3 text-xs font-bold text-slate-700">
                    No upcoming assessments
                  </p>

                  <p className="mt-1 text-[10px] text-slate-400">
                    Scheduled CATs and examinations will appear here.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {upcomingExams.map((exam) => (
                    <div
                      key={exam.id}
                      className="flex flex-col gap-3 px-4 py-4 transition hover:bg-[#FCFBFE] sm:flex-row sm:items-center sm:justify-between sm:px-6"
                    >
                      <div className="min-w-0">
                        <span
                          className={`inline-block rounded-md border px-2 py-1 text-[8px] font-extrabold tracking-wide ${assessmentColor(
                            exam.examType
                          )}`}
                        >
                          {assessmentLabel(exam.examType)}
                        </span>

                        <p className="mt-2 text-xs font-bold text-slate-800 sm:text-sm">
                          {exam.unit.code} - {exam.unit.name}
                        </p>

                        <p className="mt-1 text-[10px] text-slate-400">
                          Venue: {exam.venue || "Not specified"}
                        </p>
                      </div>

                      <div className="flex items-center justify-between gap-3 sm:block sm:text-right">
                        <div>
                          <p className="text-[10px] font-bold text-[#292469] sm:text-xs">
                            {formatDate(exam.examDate)}
                          </p>

                          <p className="mt-1 text-[9px] text-slate-400">
                            {formatTime(exam.startTime)} –{" "}
                            {formatTime(exam.endTime)}
                          </p>
                        </div>

                        <span className="rounded-full bg-green-50 px-2 py-1 text-[8px] font-bold text-green-700 sm:mt-2 sm:inline-block">
                          SCHEDULED
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* STUDENT STATISTICS */}
            <section className="overflow-hidden rounded-2xl border border-[#EDE9F4] bg-white shadow-[0_3px_12px_rgba(41,36,105,0.04)]">
              <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-4 sm:px-6">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-green-50 text-sm text-green-700">
                      ♧
                    </span>

                    <h3 className="text-sm font-bold text-[#292469]">
                      Student Statistics
                    </h3>
                  </div>

                  <p className="mt-1.5 text-[10px] text-slate-400">
                    Summary of your class records
                  </p>
                </div>

                <Link
                  href="/class-rep/dashboard/class-list"
                  className="shrink-0 text-[10px] font-bold text-[#9274D5] hover:underline sm:text-xs"
                >
                  Manage students →
                </Link>
              </div>

              <div className="grid grid-cols-2 gap-3 bg-[#FCFBFE] p-4 sm:p-5">
                <div className="rounded-xl border border-[#EDE9F4] bg-white p-3">
                  <p className="text-[9px] font-semibold uppercase tracking-wide text-slate-400">
                    Total eligible
                  </p>

                  <p className="mt-2 text-2xl font-extrabold text-[#292469]">
                    {classData.eligibleStudentCount}
                  </p>
                </div>

                <div className="rounded-xl border border-[#EDE9F4] bg-white p-3">
                  <p className="text-[9px] font-semibold uppercase tracking-wide text-slate-400">
                    Total class records
                  </p>

                  <p className="mt-2 text-2xl font-extrabold text-[#292469]">
                    {classData.totalStudentRecords}
                  </p>
                </div>
              </div>
            </section>
          </>
        )}
      </div>
    </DashboardShell>
  );
}
