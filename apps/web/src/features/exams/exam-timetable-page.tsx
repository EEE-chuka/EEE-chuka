"use client";

import { useEffect, useMemo, useState } from "react";

import {
  getClassExamTimetable,
  getTodayExams,
} from "./api";

import type {
  ExamEntry,
  ExamTimetableView,
  TimetableDisplayStatus,
} from "./types";

interface ExamTimetablePageProps {
  classListId?: string;
}

export default function ExamTimetablePage({
  classListId,
}: ExamTimetablePageProps) {
  const [view, setView] =
    useState<ExamTimetableView>("today");

  const [exams, setExams] = useState<ExamEntry[]>([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadExams() {
      try {
        setLoading(true);
        setError(null);

        let data: ExamEntry[];

        if (view === "today") {
          data = await getTodayExams();
        } else {
          if (!classListId) {
            setExams([]);
            setError(
              "Your academic class could not be determined yet."
            );
            return;
          }

          data = await getClassExamTimetable(
            classListId
          );
        }

        setExams(data);
      } catch (err) {
        console.error(
          "Failed to load exam timetable:",
          err
        );

        setError(
          err instanceof Error
            ? err.message
            : "Failed to load your exam timetable."
        );

        setExams([]);
      } finally {
        setLoading(false);
      }
    }

    void loadExams();
  }, [view, classListId]);

  const sortedExams = useMemo(() => {
    return [...exams].sort((a, b) => {
      const dateComparison =
        new Date(a.examDate).getTime() -
        new Date(b.examDate).getTime();

      if (dateComparison !== 0) {
        return dateComparison;
      }

      return a.startTime.localeCompare(b.startTime);
    });
  }, [exams]);

  return (
    <main className="min-h-screen bg-[#F5F8FC]">
      {/* Hero */}
      <section className="bg-[#29258F] px-6 py-14 text-white md:py-16">
        <div className="mx-auto max-w-7xl">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#38BDF8]">
            Academics
          </p>

          <h1 className="mt-3 text-4xl font-bold tracking-tight md:text-5xl">
            Exam Timetable
          </h1>

          <p className="mt-4 max-w-2xl text-white/75">
            Keep track of your examinations, dates, times
            and venues.
          </p>
        </div>
      </section>

      <section className="px-6 py-10 md:py-14">
        <div className="mx-auto max-w-5xl">
          {/* View switcher */}
          <div className="mb-8 flex justify-center">
            <div className="inline-flex rounded-2xl border border-[#E3E8F2] bg-white p-1.5 shadow-sm">
              <button
                type="button"
                onClick={() => setView("today")}
                className={`rounded-xl px-6 py-3 text-sm font-semibold transition ${
                  view === "today"
                    ? "bg-[#29258F] text-white shadow-sm"
                    : "text-[#172033]/60 hover:bg-[#F5F8FC] hover:text-[#172033]"
                }`}
              >
                Today
              </button>

              <button
                type="button"
                onClick={() => setView("all")}
                className={`rounded-xl px-6 py-3 text-sm font-semibold transition ${
                  view === "all"
                    ? "bg-[#29258F] text-white shadow-sm"
                    : "text-[#172033]/60 hover:bg-[#F5F8FC] hover:text-[#172033]"
                }`}
              >
                All Exams
              </button>
            </div>
          </div>

          {loading && <LoadingState />}

          {!loading && error && (
            <ErrorState message={error} />
          )}

          {!loading &&
            !error &&
            sortedExams.length === 0 && (
              <EmptyState view={view} />
            )}

          {!loading &&
            !error &&
            sortedExams.length > 0 && (
              <div className="space-y-4">
                {sortedExams.map((exam) => (
                  <ExamCard
                    key={exam.id}
                    exam={exam}
                  />
                ))}
              </div>
            )}
        </div>
      </section>
    </main>
  );
}

function ExamCard({
  exam,
}: {
  exam: ExamEntry;
}) {
  const status = getStatusStyles(exam.status);

  return (
    <article
      className={`rounded-2xl border bg-white p-5 shadow-sm md:p-6 ${status.border}`}
    >
      <div className="flex flex-col gap-5 md:flex-row md:items-center">
        {/* Date */}
        <div className="w-full md:w-28 md:shrink-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#172033]/45">
            Exam date
          </p>

          <p className="mt-1 text-lg font-bold text-[#172033]">
            {formatExamDate(exam.examDate)}
          </p>
        </div>

        <div className="hidden h-16 w-px bg-[#E3E8F2] md:block" />

        {/* Exam details */}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-bold text-[#29258F]">
              {exam.unit.code}
            </span>

            <StatusBadge status={exam.status} />
          </div>

          <h2 className="mt-1 text-lg font-bold text-[#172033]">
            {exam.unit.name}
          </h2>

          <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-sm text-[#172033]/55">
            <span>
              {exam.startTime} – {exam.endTime}
            </span>

            <span>{exam.venue}</span>
          </div>

          {exam.statusNote && (
            <p className="mt-3 text-sm font-medium text-[#172033]/65">
              {exam.statusNote}
            </p>
          )}
        </div>
      </div>
    </article>
  );
}

function StatusBadge({
  status,
}: {
  status: TimetableDisplayStatus;
}) {
  const styles = getStatusStyles(status);

  return (
    <span
      className={`rounded-full px-2.5 py-1 text-xs font-bold ${styles.badge}`}
    >
      {formatStatus(status)}
    </span>
  );
}

function getStatusStyles(
  status: TimetableDisplayStatus
) {
  switch (status) {
    case "ONGOING":
      return {
        badge: "bg-[#DCFCE7] text-[#166534]",
        border: "border-[#BBF7D0]",
      };

    case "COMPLETED":
      return {
        badge: "bg-[#F1F5F9] text-[#64748B]",
        border: "border-[#E2E8F0]",
      };

    case "CANCELLED":
      return {
        badge: "bg-[#FEE2E2] text-[#B91C1C]",
        border: "border-[#FECACA]",
      };

    case "BOUNCED":
      return {
        badge: "bg-[#FEF3C7] text-[#92400E]",
        border: "border-[#FDE68A]",
      };

    case "RESCHEDULED":
      return {
        badge: "bg-[#EDE9FE] text-[#6D28D9]",
        border: "border-[#DDD6FE]",
      };

    case "UPCOMING":
    default:
      return {
        badge: "bg-[#EEF0FF] text-[#29258F]",
        border: "border-[#E3E8F2]",
      };
  }
}

function formatStatus(
  status: TimetableDisplayStatus
) {
  switch (status) {
    case "ONGOING":
      return "Ongoing";

    case "COMPLETED":
      return "Completed";

    case "CANCELLED":
      return "Cancelled";

    case "BOUNCED":
      return "Bounced";

    case "RESCHEDULED":
      return "Rescheduled";

    case "UPCOMING":
    default:
      return "Upcoming";
  }
}

function formatExamDate(date: string) {
  return new Intl.DateTimeFormat("en-KE", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(date));
}

function LoadingState() {
  return (
    <div className="space-y-4">
      {[1, 2, 3].map((item) => (
        <div
          key={item}
          className="h-32 animate-pulse rounded-2xl bg-white"
        />
      ))}
    </div>
  );
}

function ErrorState({
  message,
}: {
  message: string;
}) {
  return (
    <div className="rounded-2xl border border-red-200 bg-red-50 p-6">
      <h2 className="font-bold text-red-700">
        Unable to load exam timetable
      </h2>

      <p className="mt-2 text-sm text-red-600">
        {message}
      </p>
    </div>
  );
}

function EmptyState({
  view,
}: {
  view: ExamTimetableView;
}) {
  return (
    <div className="rounded-3xl border border-[#E3E8F2] bg-white p-10 text-center shadow-sm">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EEF0FF] text-xl text-[#29258F]">
        —
      </div>

      <h2 className="mt-5 text-2xl font-bold text-[#172033]">
        {view === "today"
          ? "No exams today"
          : "No exams scheduled"}
      </h2>

      <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-[#172033]/60">
        {view === "today"
          ? "You have no examinations scheduled for today."
          : "Your examination timetable will appear here once it has been published."}
      </p>
    </div>
  );
}