"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { getClassExamTimetable, getTodayExams } from "./api";
import { useAuth } from "@/features/auth/auth-context";
import type {
  ExamEntry,
  ExamEntryStatus,
  ExamTimetableView,
  ExamType,
} from "./types";

interface ExamTimetablePageProps {
  classListId?: string;
}

const EXAM_TYPES: { value: ExamType; label: string }[] = [
  { value: "CAT", label: "CAT" },
  { value: "END_SEMESTER", label: "End Semester" },
  { value: "SUPPLEMENTARY", label: "Supplementary" },
];

const EXAM_STATUSES: ExamEntryStatus[] = [
  "SCHEDULED",
  "CANCELLED",
  "BOUNCED",
  "RESCHEDULED",
];

export default function ExamTimetablePage({
  classListId,
}: ExamTimetablePageProps) {
  const { user } = useAuth();
  const isClassRep = user?.organizationRoles?.includes("CLASS_REP") ?? false;
  const [view, setView] = useState<ExamTimetableView>("today");
  const [exams, setExams] = useState<ExamEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [reloadKey, setReloadKey] = useState(0);

  const loadExams = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      let data: ExamEntry[];

      if (isClassRep) {
        if (!classListId) {
          throw new Error(
            "Your assigned academic class could not be determined.",
          );
        }

        // Class Rep sees examinations belonging to the entire class.
        data = await getClassExamTimetable(classListId);

        // Filter today's examinations locally.
        if (view === "today") {
          data = data.filter((exam) => exam.examDate === getLocalDateString());
        }
      } else if (view === "today") {
        // Preserve the existing student-specific Today view.
        data = await getTodayExams();
      } else {
        if (!classListId) {
          throw new Error("Your academic class could not be determined yet.");
        }

        data = await getClassExamTimetable(classListId);
      }

      setExams(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to load your exam timetable.",
      );

      setExams([]);
    } finally {
      setLoading(false);
    }
  }, [view, classListId, isClassRep]);

  useEffect(() => {
    void loadExams();
  }, [loadExams, reloadKey]);

  const sortedExams = useMemo(
    () =>
      [...exams].sort((a, b) => {
        const dateComparison = a.examDate.localeCompare(b.examDate);
        return dateComparison || a.startTime.localeCompare(b.startTime);
      }),
    [exams],
  );

  const filteredExams = useMemo(() => {
    const query = search.trim().toLowerCase();

    return sortedExams.filter((exam) => {
      const matchesSearch =
        !query ||
        exam.unit?.code?.toLowerCase().includes(query) ||
        exam.unit?.name?.toLowerCase().includes(query) ||
        exam.venue.toLowerCase().includes(query);

      const matchesType = typeFilter === "all" || exam.examType === typeFilter;

      const matchesStatus =
        statusFilter === "all" || exam.status === statusFilter;

      return matchesSearch && matchesType && matchesStatus;
    });
  }, [sortedExams, search, typeFilter, statusFilter]);

  const scheduledCount = exams.filter(
    (exam) => exam.status === "SCHEDULED",
  ).length;

  const cancelledCount = exams.filter(
    (exam) => exam.status === "CANCELLED",
  ).length;

  const upcomingCount = exams.filter(
    (exam) =>
      exam.examDate >= getLocalDateString() && exam.status !== "CANCELLED",
  ).length;

  function changeView(nextView: ExamTimetableView) {
    setView(nextView);
    setSearch("");
    setTypeFilter("all");
    setStatusFilter("all");
  }

  return (
    <main className="min-h-screen bg-[#F5F8FC]">
      <section className="bg-[#29258F] px-6 py-14 text-white md:py-16">
        <div className="mx-auto max-w-7xl">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#38BDF8]">
            Academics
          </p>

          <h1 className="mt-3 text-4xl font-bold tracking-tight md:text-5xl">
            Exam Timetable
          </h1>

          <p className="mt-4 max-w-2xl text-white/75">
            Keep track of your examinations, dates, times and venues.
          </p>
        </div>
      </section>

      <section className="px-4 py-8 sm:px-6 md:py-12">
        <div className="mx-auto max-w-6xl">
          <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
            <div className="inline-flex rounded-2xl border border-[#E3E8F2] bg-white p-1.5 shadow-sm">
              <button
                type="button"
                onClick={() => changeView("today")}
                aria-pressed={view === "today"}
                className={`rounded-xl px-5 py-3 text-sm font-semibold transition ${
                  view === "today"
                    ? "bg-[#29258F] text-white shadow-sm"
                    : "text-[#172033]/60 hover:bg-[#F5F8FC]"
                }`}
              >
                Today
              </button>

              <button
                type="button"
                onClick={() => changeView("all")}
                aria-pressed={view === "all"}
                className={`rounded-xl px-5 py-3 text-sm font-semibold transition ${
                  view === "all"
                    ? "bg-[#29258F] text-white shadow-sm"
                    : "text-[#172033]/60 hover:bg-[#F5F8FC]"
                }`}
              >
                All Exams
              </button>
            </div>

            <button
              type="button"
              onClick={() => setReloadKey((current) => current + 1)}
              disabled={loading}
              className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              {loading ? "Refreshing..." : "Refresh timetable"}
            </button>
          </div>

          <section className="mb-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <SummaryCard label="Examinations" value={exams.length} />
            <SummaryCard label="Scheduled" value={scheduledCount} />
            <SummaryCard label="Upcoming" value={upcomingCount} />
            <SummaryCard label="Cancelled" value={cancelledCount} />
          </section>

          <section className="mb-7 grid gap-4 rounded-2xl border border-[#E3E8F2] bg-white p-5 shadow-sm md:grid-cols-[1fr_200px_200px]">
            <div>
              <label
                htmlFor="exam-search"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                Search examinations
              </label>
              <input
                id="exam-search"
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search unit or venue..."
                className={fieldClass}
              />
            </div>

            <div>
              <label
                htmlFor="exam-type-filter"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                Examination type
              </label>
              <select
                id="exam-type-filter"
                value={typeFilter}
                onChange={(event) => setTypeFilter(event.target.value)}
                className={fieldClass}
              >
                <option value="all">All types</option>
                {EXAM_TYPES.map((type) => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="exam-status-filter"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                Status
              </label>
              <select
                id="exam-status-filter"
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                className={fieldClass}
              >
                <option value="all">All statuses</option>
                {EXAM_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {formatExamStatus(status)}
                  </option>
                ))}
              </select>
            </div>
          </section>

          {loading ? (
            <LoadingState />
          ) : error ? (
            <ErrorState
              message={error}
              onRetry={() => setReloadKey((v) => v + 1)}
            />
          ) : filteredExams.length === 0 ? (
            <EmptyState
              view={view}
              hasExams={exams.length > 0}
              onClear={() => {
                setSearch("");
                setTypeFilter("all");
                setStatusFilter("all");
              }}
            />
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-[#172033]">
                  {view === "today"
                    ? "Today's examinations"
                    : "All examinations"}
                </h2>
                <span className="text-sm text-slate-500">
                  {filteredExams.length} results
                </span>
              </div>

              {filteredExams.map((exam) => (
                <ExamCard key={exam.id} exam={exam} />
              ))}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}

const fieldClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-[#29258F] focus:ring-4 focus:ring-indigo-100";

function SummaryCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl border border-[#E3E8F2] bg-white p-5 shadow-sm">
      <p className="text-sm font-medium text-slate-500">{label}</p>
      <p className="mt-3 text-3xl font-bold text-[#29258F]">{value}</p>
    </div>
  );
}

function ExamCard({ exam }: { exam: ExamEntry }) {
  const styles = getExamStatusStyles(exam.status);

  return (
    <article
      className={`rounded-2xl border bg-white p-5 shadow-sm md:p-6 ${styles.border}`}
    >
      <div className="flex flex-col gap-5 md:flex-row md:items-center">
        <div className="w-full md:w-32 md:shrink-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#172033]/45">
            Exam date
          </p>
          <p className="mt-1 text-lg font-bold text-[#172033]">
            {formatExamDate(exam.examDate)}
          </p>
        </div>

        <div className="hidden h-16 w-px bg-[#E3E8F2] md:block" />

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-bold text-[#29258F]">
              {exam.unit.code}
            </span>
            <ExamTypeBadge type={exam.examType} />
            <ExamStatusBadge status={exam.status} />
          </div>

          <h2 className="mt-2 text-lg font-bold text-[#172033]">
            {exam.unit.name}
          </h2>

          <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-sm text-[#172033]/65">
            <span>
              {exam.startTime} – {exam.endTime}
            </span>
            <span>{exam.venue}</span>
          </div>

          {exam.statusNote && (
            <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
              {exam.statusNote}
            </p>
          )}
        </div>
      </div>
    </article>
  );
}

function ExamTypeBadge({ type }: { type: ExamType }) {
  const labels: Record<ExamType, string> = {
    CAT: "CAT",
    END_SEMESTER: "End Semester",
    SUPPLEMENTARY: "Supplementary",
  };

  return (
    <span className="rounded-full bg-sky-50 px-2.5 py-1 text-xs font-bold text-sky-700">
      {labels[type]}
    </span>
  );
}

function ExamStatusBadge({ status }: { status: ExamEntryStatus }) {
  const styles = getExamStatusStyles(status);

  return (
    <span
      className={`rounded-full px-2.5 py-1 text-xs font-bold ${styles.badge}`}
    >
      {formatExamStatus(status)}
    </span>
  );
}

function getExamStatusStyles(status: ExamEntryStatus) {
  switch (status) {
    case "SCHEDULED":
      return {
        badge: "bg-[#EEF0FF] text-[#29258F]",
        border: "border-[#E3E8F2]",
      };
    case "CANCELLED":
      return {
        badge: "bg-red-100 text-red-700",
        border: "border-red-200",
      };
    case "BOUNCED":
      return {
        badge: "bg-amber-100 text-amber-800",
        border: "border-amber-200",
      };
    case "RESCHEDULED":
      return {
        badge: "bg-violet-100 text-violet-700",
        border: "border-violet-200",
      };
  }
}

function formatExamStatus(status: ExamEntryStatus) {
  const labels: Record<ExamEntryStatus, string> = {
    SCHEDULED: "Scheduled",
    CANCELLED: "Cancelled",
    BOUNCED: "Bounced",
    RESCHEDULED: "Rescheduled",
  };

  return labels[status];
}

function formatExamDate(date: string) {
  return new Intl.DateTimeFormat("en-KE", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(date));
}

function getLocalDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function LoadingState() {
  return (
    <div className="space-y-4">
      {[1, 2, 3].map((item) => (
        <div key={item} className="h-32 animate-pulse rounded-2xl bg-white" />
      ))}
    </div>
  );
}

function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div className="rounded-2xl border border-red-200 bg-red-50 p-6">
      <h2 className="font-bold text-red-700">Unable to load exam timetable</h2>
      <p className="mt-2 text-sm text-red-600">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-4 rounded-lg bg-[#29258F] px-4 py-2 text-sm font-semibold text-white"
      >
        Try again
      </button>
    </div>
  );
}

function EmptyState({
  view,
  hasExams,
  onClear,
}: {
  view: ExamTimetableView;
  hasExams: boolean;
  onClear: () => void;
}) {
  return (
    <div className="rounded-3xl border border-[#E3E8F2] bg-white p-10 text-center shadow-sm">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EEF0FF] text-xl text-[#29258F]">
        —
      </div>
      <h2 className="mt-5 text-2xl font-bold text-[#172033]">
        {hasExams
          ? "No matching examinations"
          : view === "today"
            ? "No exams today"
            : "No exams scheduled"}
      </h2>
      <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-[#172033]/60">
        {hasExams
          ? "Try changing your search or filters."
          : view === "today"
            ? "You have no examinations scheduled for today."
            : "Your examination timetable will appear here once it has been published."}
      </p>
      {hasExams && (
        <button
          type="button"
          onClick={onClear}
          className="mt-4 text-sm font-semibold text-[#29258F] hover:underline"
        >
          Clear filters
        </button>
      )}
    </div>
  );
}
