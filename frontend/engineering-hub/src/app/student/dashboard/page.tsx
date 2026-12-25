
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";

import DashboardShell from "@/components/dashboard/dashboard-shell";
import { useStudent } from "@/components/student/student-provider";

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

function getAssessmentLabel(type: ExamEntry["examType"]) {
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

function getAssessmentColor(type: ExamEntry["examType"]) {
  switch (type) {
    case "CAT":
      return "border-[#E7DAFC] bg-[#F1EAFE] text-[#7651B7]";
    case "END_SEMESTER":
      return "border-blue-100 bg-blue-50 text-blue-700";
    case "SUPPLEMENTARY":
      return "border-amber-100 bg-amber-50 text-amber-700";
    default:
      return "border-slate-100 bg-slate-50 text-slate-600";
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

function getStatusColor(status: string) {
  switch (status) {
    case "CANCELLED":
      return "bg-red-50 text-red-700";
    case "BOUNCED":
      return "bg-amber-50 text-amber-700";
    case "RESCHEDULED":
      return "bg-purple-50 text-purple-700";
    case "ONGOING":
      return "bg-green-50 text-green-700";
    default:
      return "bg-blue-50 text-blue-700";
  }
}

function DashboardSkeleton() {
  return (
    <div className="space-y-5" aria-busy="true" role="status">
      <section className="rounded-2xl bg-[#292469] p-5 sm:p-7">
        <div className="animate-pulse space-y-3">
          <div className="h-3 w-32 rounded bg-white/20" />
          <div className="h-7 w-56 max-w-full rounded bg-white/20" />
          <div className="h-3 w-48 rounded bg-white/10" />
        </div>
      </section>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {[1, 2, 3].map((item) => (
          <div
            key={item}
            className="rounded-2xl border border-slate-100 bg-white p-4"
          >
            <div className="h-3 w-24 animate-pulse rounded bg-slate-200" />
            <div className="mt-4 h-8 w-12 animate-pulse rounded bg-slate-200" />
          </div>
        ))}
      </div>

      {[1, 2].map((item) => (
        <section
          key={item}
          className="rounded-2xl border border-slate-100 bg-white p-5"
        >
          <div className="h-4 w-40 animate-pulse rounded bg-slate-200" />
          <div className="mt-5 space-y-4">
            {[1, 2, 3].map((row) => (
              <div key={row} className="h-14 animate-pulse rounded-xl bg-slate-100" />
            ))}
          </div>
        </section>
      ))}

      <span className="sr-only">Loading your academic dashboard...</span>
    </div>
  );
}

function EmptyState({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="rounded-xl bg-slate-50 px-4 py-8 text-center">
      <p className="text-sm font-semibold text-slate-700">{title}</p>
      <p className="mt-1 text-xs text-slate-500">{description}</p>
    </div>
  );
}

export default function StudentDashboardPage() {
  const {
    student,
    classData,
    availability,
    isLoading: studentLoading,
    error: studentError,
    refreshStudent,
  } = useStudent();

  const [timetable, setTimetable] = useState<TimetableEntry[]>([]);
  const [exams, setExams] = useState<ExamEntry[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [currentDate, setCurrentDate] = useState<Date | null>(null);

  useEffect(() => {
    // Initialize browser time after hydration.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCurrentDate(new Date());
  }, []);

  const loadDashboard = useCallback(
    async (signal?: AbortSignal) => {
      if (!classData?.id || !availability) return;

      try {
        setLoading(true);
        setError("");

        const classId = encodeURIComponent(classData.id);
        const shouldLoadTimetable = availability.classTimetableEnabled;
        const shouldLoadExams =
          availability.catTimetableEnabled || availability.examTimetableEnabled;

        const [timetableResponse, examResponse] = await Promise.all([
          shouldLoadTimetable
            ? fetch(`/api/timetable/class/${classId}`, {
                method: "GET",
                cache: "no-store",
                signal,
              })
            : Promise.resolve(null),
          shouldLoadExams
            ? fetch(`/api/timetable/exams/class/${classId}`, {
                method: "GET",
                cache: "no-store",
                signal,
              })
            : Promise.resolve(null),
        ]);

        const [timetableResult, examResult] = await Promise.all([
          timetableResponse
            ? timetableResponse.json() as Promise<ApiResponse<TimetableEntry[]>>
            : Promise.resolve(null),
          examResponse
            ? examResponse.json() as Promise<ApiResponse<ExamEntry[]>>
            : Promise.resolve(null),
        ]);

        if (signal?.aborted) return;

        if (timetableResponse?.status === 401 || examResponse?.status === 401) {
          throw new Error("Your session has expired. Please sign in again.");
        }

        if (timetableResponse && (!timetableResponse.ok || !timetableResult?.success)) {
          throw new Error(
            timetableResult?.message || "Unable to load your class timetable."
          );
        }

        if (examResponse && (!examResponse.ok || !examResult?.success)) {
          throw new Error(
            examResult?.message || "Unable to load your exam timetable."
          );
        }

        setTimetable(timetableResult?.data ?? []);
        setExams(examResult?.data ?? []);
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load your academic information."
        );
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [classData, availability]
  );

  useEffect(() => {
    if (studentLoading) return;

    if (studentError) return;

    if (!classData?.id || !availability) return;

    const controller = new AbortController();

    // The loader updates React state after its asynchronous requests settle.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadDashboard(controller.signal);

    return () => controller.abort();
  }, [
    studentLoading,
    studentError,
    classData?.id,
    availability,
    loadDashboard,
  ]);

  const todayClasses = useMemo(() => {
    if (!currentDate) return [];

    const today = dayNames[currentDate.getDay()];

    return timetable
      .filter((entry) => entry.dayOfWeek.toUpperCase() === today)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  }, [timetable, currentDate]);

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
      .slice(0, 4);
  }, [exams, currentDate]);

  const todayLabel = currentDate
    ? currentDate.toLocaleDateString("en-KE", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    })
    : "";

  const greeting = currentDate
    ? currentDate.getHours() < 12
      ? "Good morning"
      : currentDate.getHours() < 17
        ? "Good afternoon"
        : "Good evening"
    : "Welcome";

  const displayError = studentError || error;

  return (
    <DashboardShell
      role="STUDENT"
      title="Student Dashboard"
      description="Your academic information"
      userName={student?.name || "Student"}
    >
      <div className="mx-auto max-w-[1400px] space-y-5 sm:space-y-6">
        <section className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#9274D5]">
              STUDENT PORTAL
            </p>

            <h2 className="mt-2 text-xl font-extrabold tracking-tight text-[#292469] sm:text-2xl">
              Academic Overview
            </h2>

            <p className="mt-1 text-xs text-slate-500 sm:text-sm">
              Your timetable, examinations and academic resources.
            </p>
          </div>

          <div className="w-fit rounded-xl border border-[#EAE4F4] bg-white px-3 py-2.5 shadow-sm">
            <p className="text-[9px] font-semibold uppercase tracking-wide text-slate-400">
              Today
            </p>
            <p className="text-xs font-bold text-[#292469]">
              {todayLabel || "Loading date..."}
            </p>
          </div>
        </section>

        {(studentLoading || (loading && !displayError)) && (
          <DashboardSkeleton />
        )}

        {!studentLoading && displayError && (
          <section className="rounded-2xl border border-red-100 bg-white p-6 text-center">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-red-50 text-lg font-bold text-red-600">
              !
            </div>

            <h3 className="mt-3 text-sm font-bold text-slate-800">
              Unable to load your dashboard
            </h3>

            <p className="mx-auto mt-2 max-w-lg text-xs text-slate-500">
              {displayError}
            </p>

            <button
              type="button"
              onClick={() => {
                if (studentError) {
                  void refreshStudent();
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

        {!studentLoading &&
          !loading &&
          !displayError &&
          student &&
          classData && (
            <>
              {/* STUDENT AND CLASS INFORMATION */}
              <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#292469] via-[#40358B] to-[#7256B7] p-5 text-white shadow-md sm:p-7">
                <div className="pointer-events-none absolute -right-12 -top-16 h-48 w-48 rounded-full border-[24px] border-white/5" />

                <div className="relative z-10">
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/60">
                    {greeting}
                  </p>

                  <h2 className="mt-2 text-xl font-extrabold sm:text-3xl">
                    {student.name}
                  </h2>

                  <p className="mt-2 text-xs text-white/75 sm:text-sm">
                    {student.studentProfile?.eligibleStudent?.registrationNumber}
                  </p>

                  <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
                    <div className="rounded-xl border border-white/10 bg-white/10 p-3">
                      <p className="text-[9px] font-semibold uppercase tracking-wide text-white/60">
                        Programme
                      </p>
                      <p className="mt-1 text-xs font-bold sm:text-sm">
                        {classData.programme.name}
                      </p>
                    </div>

                    <div className="rounded-xl border border-white/10 bg-white/10 p-3">
                      <p className="text-[9px] font-semibold uppercase tracking-wide text-white/60">
                        Year of Study
                      </p>
                      <p className="mt-1 text-sm font-bold">
                        Year {classData.yearOfStudy}
                      </p>
                    </div>

                    <div className="col-span-2 rounded-xl border border-white/10 bg-white/10 p-3 sm:col-span-1">
                      <p className="text-[9px] font-semibold uppercase tracking-wide text-white/60">
                        Academic Period
                      </p>
                      <p className="mt-1 text-xs font-bold sm:text-sm">
                        {classData.academicYear.name} · Semester{" "}
                        {classData.semester}
                      </p>
                    </div>
                  </div>
                </div>
              </section>

              {/* OVERVIEW CARDS */}
              <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
                {availability.classTimetableEnabled && (
                                  <Link
                                    href="/student/dashboard/timetable"
                                    className="rounded-2xl border border-[#EDE9F4] bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                                  >
                                    <div className="flex items-center justify-between gap-2">
                                      <p className="text-[10px] font-semibold text-slate-500 sm:text-xs">
                                        Today&apos;s Classes
                                      </p>
                                      <span className="rounded-lg bg-blue-50 p-2 text-blue-700">
                                        <span aria-hidden="true">▦</span>
                                      </span>
                                    </div>
                                    <p className="mt-3 text-2xl font-extrabold text-[#292469]">
                                      {todayClasses.length}
                                    </p>
                                    <p className="mt-1 text-[10px] text-slate-400">
                                      Scheduled today
                                    </p>
                                  </Link>
                )}

                {(availability.catTimetableEnabled || availability.examTimetableEnabled) && (
                                  <Link
                                    href="/student/dashboard/exams"
                                    className="rounded-2xl border border-[#EDE9F4] bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                                  >
                                    <div className="flex items-center justify-between gap-2">
                                      <p className="text-[10px] font-semibold text-slate-500 sm:text-xs">
                                        Upcoming Exams
                                      </p>
                                      <span className="rounded-lg bg-amber-50 p-2 text-amber-700">
                                        <span aria-hidden="true">▣</span>
                                      </span>
                                    </div>
                                    <p className="mt-3 text-2xl font-extrabold text-[#292469]">
                                      {upcomingExams.length}
                                    </p>
                                    <p className="mt-1 text-[10px] text-slate-400">
                                      Upcoming assessments
                                    </p>
                                  </Link>
                )}

                <Link
                  href="/student/dashboard/units"
                  className="col-span-2 rounded-2xl border border-[#EDE9F4] bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md sm:col-span-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[10px] font-semibold text-slate-500 sm:text-xs">
                      My Units
                    </p>
                    <span className="rounded-lg bg-[#F1EAFE] p-2 text-[#7651B7]">
                      <span aria-hidden="true">▤</span>
                    </span>
                  </div>
                  <p className="mt-3 text-lg font-extrabold text-[#292469]">
                    View units
                  </p>
                  <p className="mt-1 text-[10px] text-slate-400">
                    Access your registered units
                  </p>
                </Link>
              </section>

              {availability.classTimetableEnabled && (
                <>
                  {/* TODAY'S TIMETABLE */}
                  <section className="overflow-hidden rounded-2xl border border-[#EDE9F4] bg-white shadow-sm">
                <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-4 sm:px-6">
                  <div>
                    <h3 className="text-sm font-bold text-[#292469]">
                      Today&apos;s Timetable
                    </h3>
                    <p className="mt-1 text-[10px] text-slate-400">
                      Your scheduled classes for today
                    </p>
                  </div>

                  <Link
                    href="/student/dashboard/timetable"
                    className="shrink-0 text-[10px] font-bold text-[#7651B7] hover:underline sm:text-xs"
                  >
                    Full timetable →
                  </Link>
                </div>

                <div className="divide-y divide-slate-100">
                  {todayClasses.length === 0 ? (
                    <div className="p-4">
                      <EmptyState
                        title="No classes scheduled today"
                        description="There are currently no timetable entries for today."
                      />
                    </div>
                  ) : (
                    todayClasses.slice(0, 4).map((entry) => {
                      const status = getTimetableStatus(entry);

                      return (
                        <div
                          key={entry.id}
                          className="flex gap-3 px-4 py-4 sm:gap-5 sm:px-6"
                        >
                          <div className="w-[88px] shrink-0 border-r border-slate-100 pr-3">
                            <p className="text-[11px] font-bold text-[#292469]">
                              {formatTime(entry.startTime)}
                            </p>
                            <p className="mt-1 text-[10px] text-slate-400">
                              {formatTime(entry.endTime)}
                            </p>
                          </div>

                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-bold text-slate-800 sm:text-sm">
                              {entry.unit.code} — {entry.unit.name}
                            </p>
                            <p className="mt-1 text-[10px] text-slate-500">
                              {entry.venue || "Venue not specified"}
                            </p>
                            {entry.lecturer && (
                              <p className="mt-1 truncate text-[10px] text-slate-400">
                                {entry.lecturer}
                              </p>
                            )}
                          </div>

                          <span
                            className={`h-fit shrink-0 rounded-full px-2 py-1 text-[9px] font-bold ${getStatusColor(status)}`}
                          >
                            {status}
                          </span>
                        </div>
                      );
                    })
                  )}
                </div>
                  </section>
                </>
              )}

              { (availability.catTimetableEnabled || availability.examTimetableEnabled) && (
                <>
                  {/* UPCOMING EXAMINATIONS */}
              <section className="overflow-hidden rounded-2xl border border-[#EDE9F4] bg-white shadow-sm">
                <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-4 sm:px-6">
                  <div>
                    <h3 className="text-sm font-bold text-[#292469]">
                      Upcoming Assessments
                    </h3>
                    <p className="mt-1 text-[10px] text-slate-400">
                      Your next CATs and examinations
                    </p>
                  </div>

                  <Link
                    href="/student/dashboard/exams"
                    className="shrink-0 text-[10px] font-bold text-[#7651B7] hover:underline sm:text-xs"
                  >
                    Full schedule →
                  </Link>
                </div>

                <div className="divide-y divide-slate-100">
                  {upcomingExams.length === 0 ? (
                    <div className="p-4">
                      <EmptyState
                        title="No upcoming assessments"
                        description="There are currently no scheduled upcoming examinations."
                      />
                    </div>
                  ) : (
                    upcomingExams.map((exam) => (
                      <div
                        key={exam.id}
                        className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6"
                      >
                        <div className="min-w-0">
                          <span
                            className={`inline-flex rounded-full border px-2 py-1 text-[9px] font-bold ${getAssessmentColor(exam.examType)}`}
                          >
                            {getAssessmentLabel(exam.examType)}
                          </span>

                          <p className="mt-2 truncate text-xs font-bold text-slate-800 sm:text-sm">
                            {exam.unit.code} — {exam.unit.name}
                          </p>

                          <p className="mt-1 text-[10px] text-slate-500">
                            {exam.venue || "Venue not specified"}
                          </p>
                        </div>

                        <div className="shrink-0 sm:text-right">
                          <p className="text-[11px] font-bold text-[#292469]">
                            {formatDate(exam.examDate)}
                          </p>
                          <p className="mt-1 text-[10px] text-slate-500">
                            {formatTime(exam.startTime)} –{" "}
                            {formatTime(exam.endTime)}
                          </p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
                  </section>
                </>
              )}

              {/* QUICK ACCESS */}
              <section className="rounded-2xl border border-[#EDE9F4] bg-white p-4 shadow-sm sm:p-6">
                <h3 className="text-sm font-bold text-[#292469]">
                  Academic Resources
                </h3>
                <p className="mt-1 text-[10px] text-slate-400">
                  Quickly access your academic materials.
                </p>

                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  <Link
                    href="/student/dashboard/units"
                    className="rounded-xl border border-slate-100 p-3 transition hover:border-[#9274D5] hover:bg-[#F8F6FC]"
                  >
                    <span className="text-lg text-[#7651B7]">▤</span>
                    <p className="mt-2 text-xs font-bold text-slate-700">
                      My Units
                    </p>
                    <p className="mt-1 text-[10px] text-slate-400">
                      View unit details
                    </p>
                  </Link>

                  <Link
                    href="/student/dashboard/resources"
                    className="rounded-xl border border-slate-100 p-3 transition hover:border-[#9274D5] hover:bg-[#F8F6FC]"
                  >
                    <span className="text-lg text-[#7651B7]">▧</span>
                    <p className="mt-2 text-xs font-bold text-slate-700">
                      Learning Resources
                    </p>
                    <p className="mt-1 text-[10px] text-slate-400">
                      Notes and assignments
                    </p>
                  </Link>

                  {availability.examCardsEnabled && (
                                      <Link
                                        href="/student/dashboard/exam-cards"
                                        className="col-span-2 rounded-xl border border-slate-100 p-3 transition hover:border-[#9274D5] hover:bg-[#F8F6FC] sm:col-span-1"
                                      >
                                        <span className="text-lg text-[#7651B7]">▧</span>
                                        <p className="mt-2 text-xs font-bold text-slate-700">
                                          Exam Cards
                                        </p>
                                        <p className="mt-1 text-[10px] text-slate-400">
                                          Access exam card services
                                        </p>
                                      </Link>
                  )}
                </div>
              </section>
            </>
          )}
      </div>
    </DashboardShell>
  );
}
