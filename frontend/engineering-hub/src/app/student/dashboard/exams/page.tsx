
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CalendarDays,
  Clock3,
  MapPin,
  BookOpen,
  GraduationCap,
  Search,
  RefreshCw,
  ClipboardList,
} from "lucide-react";

import DashboardShell from "@/components/dashboard/dashboard-shell";
import { useStudent } from "@/components/student/student-provider";

type ExamType = "CAT" | "END_SEMESTER" | "SUPPLEMENTARY";

type ExamStatus =
  | "SCHEDULED"
  | "CANCELLED"
  | "BOUNCED"
  | "RESCHEDULED";

type ExamEntry = {
  id: string;
  classListId: string;
  unitId: string;
  examType: ExamType;
  examDate: string;
  startTime: string;
  endTime: string;
  venue: string;
  status: ExamStatus;
  statusNote?: string | null;
  displayStatus?: string;
  unit: {
    id: string;
    code: string;
    name: string;
  };
};

type ApiResponse<T> = {
  success: boolean;
  message?: string;
  data: T;
};

type StatusFilter =
  | "ALL"
  | "UPCOMING"
  | "ONGOING"
  | "COMPLETED"
  | "CANCELLED";

type TypeFilter =
  | "ALL"
  | ExamType;

const TYPE_OPTIONS: {
  value: TypeFilter;
  label: string;
}[] = [
    { value: "ALL", label: "All examination types" },
    { value: "CAT", label: "CAT" },
    { value: "END_SEMESTER", label: "End semester" },
    { value: "SUPPLEMENTARY", label: "Supplementary" },
  ];

const STATUS_OPTIONS: {
  value: StatusFilter;
  label: string;
}[] = [
    { value: "ALL", label: "All statuses" },
    { value: "UPCOMING", label: "Upcoming" },
    { value: "ONGOING", label: "Ongoing" },
    { value: "COMPLETED", label: "Completed" },
    { value: "CANCELLED", label: "Cancelled" },
  ];

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-KE", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(value));
}

function formatTime(value: string) {
  const [hours, minutes] = value.split(":").map(Number);

  const date = new Date(2000, 0, 1, hours, minutes);

  return date.toLocaleTimeString("en-KE", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

function examTypeLabel(type: ExamType) {
  switch (type) {
    case "CAT":
      return "CAT";
    case "END_SEMESTER":
      return "End Semester";
    case "SUPPLEMENTARY":
      return "Supplementary";
    default:
      return type;
  }
}

function examTypeClass(type: ExamType) {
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

function getDisplayStatus(
  exam: ExamEntry,
  currentDate: Date | null
) {
  const status = (exam.status || "").toUpperCase();

  if (status !== "SCHEDULED") {
    return status;
  }

  if (exam.displayStatus) {
    return exam.displayStatus.toUpperCase();
  }

  if (!currentDate) {
    return "UPCOMING";
  }

  const examDate = new Date(exam.examDate);

  const [startHours, startMinutes] =
    exam.startTime.split(":").map(Number);

  const [endHours, endMinutes] =
    exam.endTime.split(":").map(Number);

  const start = new Date(examDate);
  start.setHours(startHours, startMinutes, 0, 0);

  const end = new Date(examDate);
  end.setHours(endHours, endMinutes, 0, 0);

  if (currentDate < start) return "UPCOMING";
  if (currentDate <= end) return "ONGOING";

  return "COMPLETED";
}

function statusClass(status: string) {
  switch (status) {
    case "ONGOING":
      return "border-green-100 bg-green-50 text-green-700";
    case "COMPLETED":
      return "border-slate-200 bg-slate-100 text-slate-600";
    case "CANCELLED":
      return "border-red-100 bg-red-50 text-red-700";
    case "BOUNCED":
      return "border-orange-100 bg-orange-50 text-orange-700";
    case "RESCHEDULED":
      return "border-purple-100 bg-purple-50 text-purple-700";
    default:
      return "border-blue-100 bg-blue-50 text-blue-700";
  }
}

function statusLabel(status: string) {
  return status
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function LoadingState() {
  return (
    <div className="space-y-5" aria-busy="true" role="status">
      <section className="rounded-2xl bg-[#292469] p-6">
        <div className="animate-pulse space-y-3">
          <div className="h-3 w-32 rounded bg-white/20" />
          <div className="h-7 w-56 rounded bg-white/20" />
          <div className="h-3 w-48 rounded bg-white/10" />
        </div>
      </section>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[1, 2, 3, 4].map((item) => (
          <div
            key={item}
            className="rounded-2xl border border-slate-100 bg-white p-4"
          >
            <div className="h-3 w-20 animate-pulse rounded bg-slate-200" />
            <div className="mt-4 h-8 w-12 animate-pulse rounded bg-slate-200" />
          </div>
        ))}
      </div>

      <div className="space-y-3">
        {[1, 2, 3].map((item) => (
          <div
            key={item}
            className="h-36 animate-pulse rounded-2xl bg-white"
          />
        ))}
      </div>

      <span className="sr-only">
        Loading your examination timetable...
      </span>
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
    <div className="rounded-2xl border border-dashed border-slate-200 bg-white px-5 py-12 text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F1EAFE] text-[#7651B7]">
        <ClipboardList size={25} />
      </div>

      <h3 className="mt-4 text-sm font-bold text-slate-800">
        {title}
      </h3>

      <p className="mx-auto mt-2 max-w-sm text-xs leading-5 text-slate-500">
        {description}
      </p>
    </div>
  );
}

export default function StudentExamsPage() {
  const {
    student,
    classData,
    isLoading: studentLoading,
    error: studentError,
    refreshStudent,
  } = useStudent();

  const [exams, setExams] = useState<ExamEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [currentDate, setCurrentDate] = useState<Date | null>(null);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setCurrentDate(new Date());
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, []);

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] =
    useState<TypeFilter>("ALL");
  const [statusFilter, setStatusFilter] =
    useState<StatusFilter>("ALL");

  const loadExams = useCallback(
    async (classId: string, signal?: AbortSignal) => {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(
          `/api/timetable/exams/class/${encodeURIComponent(classId)}`,
          {
            method: "GET",
            cache: "no-store",
            signal,
          }
        );

        const result =
          (await response.json()) as ApiResponse<ExamEntry[]>;

        if (signal?.aborted) return;

        if (response.status === 401) {
          throw new Error(
            "Your session has expired. Please sign in again."
          );
        }

        if (!response.ok || !result.success) {
          throw new Error(
            result.message ||
            "Unable to retrieve your examination timetable."
          );
        }

        setExams(result.data ?? []);
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }

        setError(
          err instanceof Error
            ? err.message
            : "Unable to retrieve your examination timetable."
        );
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    []
  );

  useEffect(() => {
    if (studentLoading || studentError || !classData?.id) return;

    const controller = new AbortController();

    // The callback manages request state after the effect starts the fetch.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadExams(classData.id, controller.signal);

    return () => controller.abort();
  }, [studentLoading, studentError, classData, loadExams]);

  const examStatuses = useMemo(() => {
    return exams.map((exam) => ({
      ...exam,
      computedStatus: getDisplayStatus(exam, currentDate),
    }));
  }, [exams, currentDate]);

  const upcomingCount = examStatuses.filter(
    (exam) => exam.computedStatus === "UPCOMING"
  ).length;

  const ongoingCount = examStatuses.filter(
    (exam) => exam.computedStatus === "ONGOING"
  ).length;

  const completedCount = examStatuses.filter(
    (exam) => exam.computedStatus === "COMPLETED"
  ).length;

  const filteredExams = useMemo(() => {
    const query = search.trim().toLowerCase();

    return examStatuses
      .filter((exam) => {
        const matchesSearch =
          !query ||
          exam.unit.code.toLowerCase().includes(query) ||
          exam.unit.name.toLowerCase().includes(query) ||
          exam.venue.toLowerCase().includes(query);

        const matchesType =
          typeFilter === "ALL" ||
          exam.examType === typeFilter;

        const matchesStatus =
          statusFilter === "ALL" ||
          exam.computedStatus === statusFilter;

        return matchesSearch && matchesType && matchesStatus;
      })
      .sort((a, b) => {
        return (
          new Date(a.examDate).getTime() -
          new Date(b.examDate).getTime() ||
          a.startTime.localeCompare(b.startTime)
        );
      });
  }, [examStatuses, search, typeFilter, statusFilter]);

  const displayError = studentError || error;

  const todayLabel = currentDate
    ? currentDate.toLocaleDateString("en-KE", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    })
    : "Loading date...";

  return (
    <DashboardShell
      role="STUDENT"
      title="Exam Timetable"
      description="Your examination schedule"
      userName={student?.name || "Student"}
    >
      <div className="mx-auto max-w-[1400px] space-y-5 sm:space-y-6">

        {/* PAGE HEADER */}
        <section className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#9274D5]">
              STUDENT PORTAL
            </p>

            <h2 className="mt-2 text-xl font-extrabold tracking-tight text-[#292469] sm:text-2xl">
              Examination Timetable
            </h2>

            <p className="mt-1 text-xs text-slate-500 sm:text-sm">
              View your scheduled CATs, end-semester and supplementary examinations.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="rounded-xl border border-[#EAE4F4] bg-white px-3 py-2.5 shadow-sm">
              <p className="text-[9px] font-semibold uppercase tracking-wide text-slate-400">
                Today
              </p>

              <p className="text-xs font-bold text-[#292469]">
                {todayLabel}
              </p>
            </div>

            <button
              type="button"
              onClick={() => classData?.id && void loadExams(classData.id)}
              disabled={loading || studentLoading || !classData?.id}
              aria-label="Refresh examination timetable"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#EAE4F4] bg-white text-[#292469] shadow-sm transition hover:bg-[#F1EAFE] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RefreshCw
                size={16}
                className={loading ? "animate-spin" : ""}
              />
            </button>
          </div>
        </section>

        {/* LOADING */}
        {(studentLoading || loading) && !displayError && (
          <LoadingState />
        )}

        {/* ERROR */}
        {!studentLoading && displayError && (
          <section className="rounded-2xl border border-red-100 bg-white p-6 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
              <AlertCircle size={22} />
            </div>

            <h3 className="mt-3 text-sm font-bold text-slate-800">
              Unable to load examination timetable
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
                  if (classData?.id) void loadExams(classData.id);
                }
              }}
              className="mt-5 rounded-xl bg-[#292469] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#40368D]"
            >
              Try again
            </button>
          </section>
        )}

        {/* MAIN CONTENT */}
        {!studentLoading &&
          !loading &&
          !displayError &&
          student &&
          classData && (
            <>
              {/* CLASS INFORMATION */}
              <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#292469] via-[#40358B] to-[#7256B7] p-5 text-white shadow-md sm:p-7">
                <div className="pointer-events-none absolute -right-12 -top-16 h-48 w-48 rounded-full border-[24px] border-white/5" />

                <div className="relative z-10">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-white/10">
                      <GraduationCap size={23} />
                    </div>

                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-white/60">
                        YOUR EXAMINATION SCHEDULE
                      </p>

                      <h3 className="mt-1 text-base font-extrabold sm:text-lg">
                        {classData.programme.name}
                      </h3>
                    </div>
                  </div>

                  <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
                    <div className="rounded-xl border border-white/10 bg-white/10 p-3">
                      <p className="text-[9px] font-semibold uppercase tracking-wide text-white/60">
                        Year of Study
                      </p>

                      <p className="mt-1 text-sm font-bold">
                        Year {classData.yearOfStudy}
                      </p>
                    </div>

                    <div className="rounded-xl border border-white/10 bg-white/10 p-3">
                      <p className="text-[9px] font-semibold uppercase tracking-wide text-white/60">
                        Semester
                      </p>

                      <p className="mt-1 text-sm font-bold">
                        Semester {classData.semester}
                      </p>
                    </div>

                    <div className="col-span-2 rounded-xl border border-white/10 bg-white/10 p-3 sm:col-span-1">
                      <p className="text-[9px] font-semibold uppercase tracking-wide text-white/60">
                        Academic Year
                      </p>

                      <p className="mt-1 text-sm font-bold">
                        {classData.academicYear.name}
                      </p>
                    </div>
                  </div>
                </div>
              </section>

              {/* STATISTICS */}
              <section className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
                <div className="rounded-2xl border border-[#EDE9F4] bg-white p-4 shadow-sm">
                  <div className="flex items-center justify-between">
                    <p className="text-[10px] font-semibold text-slate-500 sm:text-xs">
                      Total Exams
                    </p>

                    <span className="rounded-lg bg-[#F1EAFE] p-2 text-[#7651B7]">
                      <CalendarDays size={16} />
                    </span>
                  </div>

                  <p className="mt-3 text-2xl font-extrabold text-[#292469]">
                    {exams.length}
                  </p>
                  <p className="mt-1 text-[10px] text-slate-400">
                    All scheduled entries
                  </p>
                </div>

                <div className="rounded-2xl border border-[#EDE9F4] bg-white p-4 shadow-sm">
                  <div className="flex items-center justify-between">
                    <p className="text-[10px] font-semibold text-slate-500 sm:text-xs">
                      Upcoming
                    </p>

                    <span className="rounded-lg bg-blue-50 p-2 text-blue-700">
                      <Clock3 size={16} />
                    </span>
                  </div>

                  <p className="mt-3 text-2xl font-extrabold text-[#292469]">
                    {upcomingCount}
                  </p>
                  <p className="mt-1 text-[10px] text-slate-400">
                    Exams ahead
                  </p>
                </div>

                <div className="rounded-2xl border border-[#EDE9F4] bg-white p-4 shadow-sm">
                  <div className="flex items-center justify-between">
                    <p className="text-[10px] font-semibold text-slate-500 sm:text-xs">
                      Ongoing
                    </p>

                    <span className="rounded-lg bg-green-50 p-2 text-green-700">
                      <BookOpen size={16} />
                    </span>
                  </div>

                  <p className="mt-3 text-2xl font-extrabold text-[#292469]">
                    {ongoingCount}
                  </p>
                  <p className="mt-1 text-[10px] text-slate-400">
                    Currently in progress
                  </p>
                </div>

                <div className="rounded-2xl border border-[#EDE9F4] bg-white p-4 shadow-sm">
                  <div className="flex items-center justify-between">
                    <p className="text-[10px] font-semibold text-slate-500 sm:text-xs">
                      Completed
                    </p>

                    <span className="rounded-lg bg-slate-100 p-2 text-slate-600">
                      <GraduationCap size={16} />
                    </span>
                  </div>

                  <p className="mt-3 text-2xl font-extrabold text-[#292469]">
                    {completedCount}
                  </p>
                  <p className="mt-1 text-[10px] text-slate-400">
                    Finished examinations
                  </p>
                </div>
              </section>

              {/* FILTERS */}
              <section className="rounded-2xl border border-[#EDE9F4] bg-white p-4 shadow-sm sm:p-5">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
                  <div className="relative flex-1">
                    <Search
                      size={17}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />

                    <input
                      type="search"
                      value={search}
                      onChange={(event) =>
                        setSearch(event.target.value)
                      }
                      placeholder="Search by unit, code or venue..."
                      className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-3 text-xs text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-[#8C79C8] focus:bg-white focus:ring-2 focus:ring-[#292469]/10"
                    />
                  </div>

                  <select
                    value={typeFilter}
                    onChange={(event) =>
                      setTypeFilter(event.target.value as TypeFilter)
                    }
                    className="h-11 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-600 outline-none focus:border-[#8C79C8] lg:w-52"
                  >
                    {TYPE_OPTIONS.map((option) => (
                      <option
                        key={option.value}
                        value={option.value}
                      >
                        {option.label}
                      </option>
                    ))}
                  </select>

                  <select
                    value={statusFilter}
                    onChange={(event) =>
                      setStatusFilter(
                        event.target.value as StatusFilter
                      )
                    }
                    className="h-11 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-600 outline-none focus:border-[#8C79C8] lg:w-40"
                  >
                    {STATUS_OPTIONS.map((option) => (
                      <option
                        key={option.value}
                        value={option.value}
                      >
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="mt-3 flex items-center justify-between">
                  <p className="text-[10px] text-slate-400">
                    Showing {filteredExams.length} of {exams.length} examinations
                  </p>

                  {(search || typeFilter !== "ALL" || statusFilter !== "ALL") && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearch("");
                        setTypeFilter("ALL");
                        setStatusFilter("ALL");
                      }}
                      className="text-[10px] font-bold text-[#7651B7] hover:text-[#292469]"
                    >
                      Clear filters
                    </button>
                  )}
                </div>
              </section>

              {/* EXAMINATION LIST */}
              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-extrabold text-[#292469] sm:text-base">
                      Examination Schedule
                    </h3>

                    <p className="mt-1 text-[10px] text-slate-400">
                      Your class examination entries
                    </p>
                  </div>
                </div>

                {exams.length === 0 ? (
                  <EmptyState
                    title="No examinations scheduled yet"
                    description="Your class representative has not published any examination entries. Check again later."
                  />
                ) : filteredExams.length === 0 ? (
                  <EmptyState
                    title="No matching examinations"
                    description="Try changing your search term or filters to find the examination you are looking for."
                  />
                ) : (
                  <div className="space-y-3">
                    {filteredExams.map((exam) => (
                      <article
                        key={exam.id}
                        className="overflow-hidden rounded-2xl border border-[#EDE9F4] bg-white shadow-sm transition hover:shadow-md"
                      >
                        <div className="flex flex-col gap-4 p-4 sm:p-5">
                          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span
                                  className={`rounded-full border px-2.5 py-1 text-[9px] font-bold uppercase tracking-wide ${examTypeClass(exam.examType)}`}
                                >
                                  {examTypeLabel(exam.examType)}
                                </span>

                                <span
                                  className={`rounded-full border px-2.5 py-1 text-[9px] font-bold uppercase tracking-wide ${statusClass(exam.computedStatus)}`}
                                >
                                  {statusLabel(exam.computedStatus)}
                                </span>
                              </div>

                              <h4 className="mt-3 text-base font-extrabold text-[#292469]">
                                {exam.unit.code}
                              </h4>

                              <p className="mt-1 text-xs text-slate-500">
                                {exam.unit.name}
                              </p>
                            </div>

                            <div className="shrink-0 rounded-xl bg-[#F9F8FC] px-3 py-2.5 sm:text-right">
                              <p className="text-[9px] font-semibold uppercase tracking-wide text-slate-400">
                                Examination date
                              </p>

                              <p className="mt-1 text-xs font-bold text-[#292469]">
                                {formatDate(exam.examDate)}
                              </p>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2 lg:grid-cols-3">
                            <div className="flex items-center gap-3">
                              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                                <Clock3 size={16} />
                              </span>

                              <div>
                                <p className="text-[9px] font-semibold uppercase tracking-wide text-slate-400">
                                  Examination time
                                </p>

                                <p className="mt-1 text-xs font-bold text-slate-700">
                                  {formatTime(exam.startTime)} – {formatTime(exam.endTime)}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-3">
                              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-purple-50 text-purple-700">
                                <MapPin size={16} />
                              </span>

                              <div>
                                <p className="text-[9px] font-semibold uppercase tracking-wide text-slate-400">
                                  Examination venue
                                </p>

                                <p className="mt-1 text-xs font-bold text-slate-700">
                                  {exam.venue}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-3">
                              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                                <BookOpen size={16} />
                              </span>

                              <div>
                                <p className="text-[9px] font-semibold uppercase tracking-wide text-slate-400">
                                  Unit
                                </p>

                                <p className="mt-1 text-xs font-bold text-slate-700">
                                  {exam.unit.code}
                                </p>
                              </div>
                            </div>
                          </div>

                          {exam.statusNote && (
                            <div className="rounded-xl border border-amber-100 bg-amber-50 px-3 py-2.5">
                              <p className="text-[9px] font-bold uppercase tracking-wide text-amber-700">
                                Examination notice
                              </p>

                              <p className="mt-1 text-xs leading-5 text-amber-800">
                                {exam.statusNote}
                              </p>
                            </div>
                          )}
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>

              {/* REMINDER */}
              <section className="flex gap-3 rounded-2xl border border-[#E7DAFC] bg-[#F7F3FE] p-4">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#7651B7]">
                  <AlertCircle size={18} />
                </div>

                <div>
                  <h4 className="text-xs font-bold text-[#292469]">
                    Examination reminder
                  </h4>

                  <p className="mt-1 text-[11px] leading-5 text-slate-600">
                    Always confirm your examination date, starting time and venue before attending. Check this page regularly for timetable updates and rescheduled examinations.
                  </p>
                </div>
              </section>
            </>
          )}
      </div>
    </DashboardShell>
  );
}
