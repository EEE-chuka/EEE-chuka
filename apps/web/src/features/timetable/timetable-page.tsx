"use client";

import { useEffect, useMemo, useState } from "react";

import { getClassTimetable, getTodayTimetable } from "./api";

import type {
  DayOfWeek,
  TimetableDisplayStatus,
  TimetableEntry,
  TimetableView,
} from "./types";

const DAYS: DayOfWeek[] = [
  "MONDAY",
  "TUESDAY",
  "WEDNESDAY",
  "THURSDAY",
  "FRIDAY",
  "SATURDAY",
  "SUNDAY",
];

const DAY_LABELS: Record<DayOfWeek, string> = {
  MONDAY: "Monday",
  TUESDAY: "Tuesday",
  WEDNESDAY: "Wednesday",
  THURSDAY: "Thursday",
  FRIDAY: "Friday",
  SATURDAY: "Saturday",
  SUNDAY: "Sunday",
};

interface TimetablePageProps {
  classListId?: string;
}

export default function TimetablePage({ classListId }: TimetablePageProps) {
  const [view, setView] = useState<TimetableView>("today");

  const [entries, setEntries] = useState<TimetableEntry[]>([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadTimetable() {
      try {
        setLoading(true);
        setError(null);

        let data: TimetableEntry[];

        if (classListId) {
          // Load the selected class timetable.
          const classEntries = await getClassTimetable(classListId);

          if (view === "today") {
            const dayNames: DayOfWeek[] = [
              "SUNDAY",
              "MONDAY",
              "TUESDAY",
              "WEDNESDAY",
              "THURSDAY",
              "FRIDAY",
              "SATURDAY",
            ];

            const today = dayNames[new Date().getDay()];

            data = classEntries.filter((entry) => entry.dayOfWeek === today);
          } else {
            data = classEntries;
          }
        } else if (view === "today") {
          // Fallback for a student whose class ID isn't available.
          data = await getTodayTimetable();
        } else {
          setEntries([]);
          setError("Your academic class could not be determined yet.");
          return;
        }

        setEntries(data);
      } catch (err) {
        console.error("Failed to load timetable:", err);

        setError(
          err instanceof Error ? err.message : "Failed to load your timetable.",
        );

        setEntries([]);
      } finally {
        setLoading(false);
      }
    }

    void loadTimetable();
  }, [view, classListId]);

  const groupedEntries = useMemo(() => {
    const grouped: Record<DayOfWeek, TimetableEntry[]> = {
      MONDAY: [],
      TUESDAY: [],
      WEDNESDAY: [],
      THURSDAY: [],
      FRIDAY: [],
      SATURDAY: [],
      SUNDAY: [],
    };

    for (const entry of entries) {
      grouped[entry.dayOfWeek].push(entry);
    }

    for (const day of DAYS) {
      grouped[day].sort((a, b) => a.startTime.localeCompare(b.startTime));
    }

    return grouped;
  }, [entries]);

  const visibleDays = DAYS.filter((day) => groupedEntries[day].length > 0);

  return (
    <main className="min-h-screen bg-[#F5F8FC]">
      {/* Hero */}
      <section className="bg-[#29258F] px-6 py-14 text-white md:py-16">
        <div className="mx-auto max-w-7xl">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#38BDF8]">
            Academics
          </p>

          <h1 className="mt-3 text-4xl font-bold tracking-tight md:text-5xl">
            Timetable
          </h1>

          <p className="mt-4 max-w-2xl text-white/75">
            Keep track of your classes, venues and lecturers throughout the
            week.
          </p>
        </div>
      </section>

      {/* Content */}
      <section className="px-6 py-10 md:py-14">
        <div className="mx-auto max-w-7xl">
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
                onClick={() => setView("week")}
                className={`rounded-xl px-6 py-3 text-sm font-semibold transition ${
                  view === "week"
                    ? "bg-[#29258F] text-white shadow-sm"
                    : "text-[#172033]/60 hover:bg-[#F5F8FC] hover:text-[#172033]"
                }`}
              >
                Week
              </button>
            </div>
          </div>

          {/* Loading */}
          {loading && <LoadingState />}

          {/* Error */}
          {!loading && error && <ErrorState message={error} />}

          {/* Empty */}
          {!loading && !error && entries.length === 0 && (
            <EmptyState view={view} />
          )}

          {/* Timetable */}
          {!loading && !error && entries.length > 0 && (
            <div className="space-y-8">
              {visibleDays.map((day) => (
                <DaySection key={day} day={day} entries={groupedEntries[day]} />
              ))}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}

function DaySection({
  day,
  entries,
}: {
  day: DayOfWeek;
  entries: TimetableEntry[];
}) {
  return (
    <section>
      <div className="mb-4 flex items-center gap-4">
        <h2 className="text-2xl font-bold text-[#172033]">{DAY_LABELS[day]}</h2>

        <div className="h-px flex-1 bg-[#E3E8F2]" />

        <span className="text-sm text-[#172033]/45">
          {entries.length} {entries.length === 1 ? "class" : "classes"}
        </span>
      </div>

      <div className="space-y-3">
        {entries.map((entry) => (
          <TimetableCard key={entry.id} entry={entry} />
        ))}
      </div>
    </section>
  );
}

function TimetableCard({ entry }: { entry: TimetableEntry }) {
  const status = getStatusStyles(entry.displayStatus);

  return (
    <article
      className={`rounded-2xl border bg-white p-5 shadow-sm transition md:p-6 ${status.border}`}
    >
      <div className="flex flex-col gap-5 md:flex-row md:items-center">
        {/* Time */}
        <div className="w-full md:w-32 md:shrink-0">
          <p className="text-lg font-bold text-[#172033]">{entry.startTime}</p>

          <p className="mt-1 text-sm text-[#172033]/45">{entry.endTime}</p>
        </div>

        <div className="hidden h-14 w-px bg-[#E3E8F2] md:block" />

        {/* Class information */}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-bold text-[#29258F]">
              {entry.unit.code}
            </span>

            <StatusBadge status={entry.displayStatus} />
          </div>

          <h3 className="mt-1 text-lg font-bold text-[#172033]">
            {entry.unit.name}
          </h3>

          {(entry.venue || entry.lecturer) && (
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-[#172033]/55">
              {entry.venue && <span>{entry.venue}</span>}

              {entry.lecturer && <span>{entry.lecturer}</span>}
            </div>
          )}

          {entry.statusNote && (
            <p className="mt-3 text-sm font-medium text-[#172033]/65">
              {entry.statusNote}
            </p>
          )}
        </div>
      </div>
    </article>
  );
}

function StatusBadge({ status }: { status: TimetableDisplayStatus }) {
  const styles = getStatusStyles(status);

  return (
    <span
      className={`rounded-full px-2.5 py-1 text-xs font-bold ${styles.badge}`}
    >
      {formatStatus(status)}
    </span>
  );
}

function getStatusStyles(status: TimetableDisplayStatus) {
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

function formatStatus(status: TimetableDisplayStatus) {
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

function LoadingState() {
  return (
    <div className="space-y-4">
      {[1, 2, 3].map((item) => (
        <div key={item} className="h-32 animate-pulse rounded-2xl bg-white" />
      ))}
    </div>
  );
}

function ErrorState({ message }: { message: string }) {
  return (
    <div className="rounded-2xl border border-red-200 bg-red-50 p-6">
      <h2 className="font-bold text-red-700">Unable to load timetable</h2>

      <p className="mt-2 text-sm text-red-600">{message}</p>
    </div>
  );
}

function EmptyState({ view }: { view: TimetableView }) {
  return (
    <div className="rounded-3xl border border-[#E3E8F2] bg-white p-10 text-center shadow-sm">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EEF0FF] text-xl text-[#29258F]">
        —
      </div>

      <h2 className="mt-5 text-2xl font-bold text-[#172033]">
        {view === "today" ? "No classes today" : "No timetable available"}
      </h2>

      <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-[#172033]/60">
        {view === "today"
          ? "You have no scheduled classes for today."
          : "Your weekly timetable will appear here once classes have been scheduled for your academic class."}
      </p>
    </div>
  );
}
