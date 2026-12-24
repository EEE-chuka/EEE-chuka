
"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  AlertCircle,
  CalendarDays,
  Clock3,
  MapPin,
  BookOpen,
  GraduationCap,
  Search,
  RefreshCw,
  UserRound,
} from "lucide-react";

import DashboardShell from "@/components/dashboard/dashboard-shell";
import { useStudent } from "@/components/student/student-provider";

type DayOfWeek =
  | "MONDAY"
  | "TUESDAY"
  | "WEDNESDAY"
  | "THURSDAY"
  | "FRIDAY"
  | "SATURDAY"
  | "SUNDAY";

type DisplayStatus =
  | "SCHEDULED"
  | "CANCELLED"
  | "BOUNCED"
  | "RESCHEDULED"
  | "UPCOMING"
  | "ONGOING"
  | "COMPLETED";

type TimetableEntry = {
  id: string;
  classListId: string;
  unitId: string;
  dayOfWeek: DayOfWeek;
  startTime: string;
  endTime: string;
  venue: string | null;
  lecturer: string | null;
  status: string;
  statusNote: string | null;
  displayStatus: DisplayStatus;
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

const DAYS: {
  value: DayOfWeek;
  label: string;
  short: string;
}[] = [
    { value: "MONDAY", label: "Monday", short: "Mon" },
    { value: "TUESDAY", label: "Tuesday", short: "Tue" },
    { value: "WEDNESDAY", label: "Wednesday", short: "Wed" },
    { value: "THURSDAY", label: "Thursday", short: "Thu" },
    { value: "FRIDAY", label: "Friday", short: "Fri" },
    { value: "SATURDAY", label: "Saturday", short: "Sat" },
    { value: "SUNDAY", label: "Sunday", short: "Sun" },
  ];

function getTodayDay(): DayOfWeek {
  const days: DayOfWeek[] = [
    "SUNDAY",
    "MONDAY",
    "TUESDAY",
    "WEDNESDAY",
    "THURSDAY",
    "FRIDAY",
    "SATURDAY",
  ];

  return days[new Date().getDay()];
}

function formatTime(time: string) {
  const [hours, minutes] = time.split(":").map(Number);

  const date = new Date(2000, 0, 1, hours, minutes);

  return date.toLocaleTimeString("en-KE", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

function getStatusStyles(status: string) {
  switch (status) {
    case "ONGOING":
      return "bg-green-50 text-green-700 border-green-100";

    case "COMPLETED":
      return "bg-slate-100 text-slate-600 border-slate-200";

    case "CANCELLED":
      return "bg-rose-50 text-rose-700 border-rose-100";

    case "BOUNCED":
      return "bg-orange-50 text-orange-700 border-orange-100";

    case "RESCHEDULED":
      return "bg-purple-50 text-purple-700 border-purple-100";

    default:
      return "bg-blue-50 text-blue-700 border-blue-100";
  }
}

function getStatusLabel(status: string) {
  return status
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function getEntryStatus(entry: TimetableEntry) {
  return (
    entry.displayStatus ||
    entry.status ||
    "SCHEDULED"
  ).toUpperCase();
}

function TimetableSkeleton() {
  return (
    <div className="space-y-5" role="status" aria-busy="true">
      <div className="rounded-2xl bg-[#292469] p-6">
        <div className="h-3 w-32 animate-pulse rounded bg-white/20" />
        <div className="mt-4 h-7 w-56 animate-pulse rounded bg-white/20" />
        <div className="mt-3 h-3 w-40 animate-pulse rounded bg-white/10" />
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[1, 2, 3, 4].map((item) => (
          <div
            key={item}
            className="rounded-2xl border border-slate-100 bg-white p-4"
          >
            <div className="h-3 w-20 animate-pulse rounded bg-slate-200" />
            <div className="mt-4 h-7 w-12 animate-pulse rounded bg-slate-200" />
          </div>
        ))}
      </div>

      <div className="rounded-2xl bg-white p-5">
        <div className="h-5 w-40 animate-pulse rounded bg-slate-200" />
        {[1, 2, 3].map((item) => (
          <div
            key={item}
            className="mt-5 h-16 animate-pulse rounded-xl bg-slate-100"
          />
        ))}
      </div>

      <span className="sr-only">Loading timetable...</span>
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
        <CalendarDays size={25} />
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

export default function StudentTimetablePage() {
  const {
    student,
    classData,
    isLoading: studentLoading,
    error: studentError,
    refreshStudent,
  } = useStudent();

  const [entries, setEntries] = useState<TimetableEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedDay, setSelectedDay] =
    useState<DayOfWeek>("MONDAY");

  const [search, setSearch] = useState("");
  const [currentDate, setCurrentDate] = useState<Date | null>(null);

  useEffect(() => {
    // Initialize browser-dependent values after hydration.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCurrentDate(new Date());


    setSelectedDay(getTodayDay());
  }, []);

  const loadTimetable = useCallback(
    async (signal?: AbortSignal) => {
      if (!classData?.id) {
        return;
      }

      try {
        setLoading(true);
        setError("");

        const classId = encodeURIComponent(classData.id);

        const response = await fetch(
          `/api/timetable/class/${classId}`,
          {
            method: "GET",
            cache: "no-store",
            signal,
          }
        );

        const result: ApiResponse<TimetableEntry[]> =
          await response.json();

        if (signal?.aborted) return;

        if (response.status === 401) {
          throw new Error(
            "Your session has expired. Please sign in again."
          );
        }

        if (response.status === 403) {
          throw new Error(
            "You are not authorized to access this timetable."
          );
        }

        if (!response.ok || !result.success) {
          throw new Error(
            result.message ||
            "Unable to load your class timetable."
          );
        }

        setEntries(
          Array.isArray(result.data) ? result.data : []
        );
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load your timetable."
        );
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [classData]
  );

  useEffect(() => {
    if (studentLoading) return;

    if (studentError) return;

    if (!classData?.id) return;

    const controller = new AbortController();

    // The loader updates React state after its asynchronous requests settle.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadTimetable(controller.signal);

    return () => controller.abort();
  }, [
    studentLoading,
    studentError,
    classData?.id,
    loadTimetable,
  ]);

  const filteredEntries = useMemo(() => {
    const query = search.trim().toLowerCase();

    return entries
      .filter(
        (entry) =>
          entry.dayOfWeek.toUpperCase() === selectedDay
      )
      .filter((entry) => {
        if (!query) return true;

        return (
          entry.unit.code.toLowerCase().includes(query) ||
          entry.unit.name.toLowerCase().includes(query) ||
          (entry.lecturer ?? "").toLowerCase().includes(query) ||
          (entry.venue ?? "").toLowerCase().includes(query)
        );
      })
      .sort((a, b) =>
        a.startTime.localeCompare(b.startTime)
      );
  }, [entries, selectedDay, search]);

  const statistics = useMemo(() => {
    const scheduled = entries.filter((entry) => {
      const status = getEntryStatus(entry);

      return (
        status !== "CANCELLED" &&
        status !== "BOUNCED"
      );
    }).length;

    const cancelled = entries.filter((entry) => {
      const status = getEntryStatus(entry);

      return (
        status === "CANCELLED" ||
        status === "BOUNCED"
      );
    }).length;

    const today = currentDate
      ? entries.filter(
        (entry) =>
          entry.dayOfWeek === getTodayDay() &&
          getEntryStatus(entry) !== "CANCELLED" &&
          getEntryStatus(entry) !== "BOUNCED"
      ).length
      : 0;

    return {
      total: entries.length,
      scheduled,
      cancelled,
      today,
    };
  }, [entries, currentDate]);

  const todayLabel = currentDate
    ? currentDate.toLocaleDateString("en-KE", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    })
    : "Loading date...";

  const displayError = studentError || error;

  return (
    <DashboardShell
      role="STUDENT"
      title="My Timetable"
      description="Your weekly class schedule"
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
              My Class Timetable
            </h2>

            <p className="mt-1 text-xs text-slate-500 sm:text-sm">
              Your weekly lectures, practicals and academic sessions.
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
              onClick={() => void loadTimetable()}
              disabled={loading || studentLoading || !classData?.id}
              aria-label="Refresh timetable"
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
        {(studentLoading ||
          (Boolean(classData?.id) && loading && !displayError)) && (
          <TimetableSkeleton />
        )}

        {/* NO CLASS */}
        {!studentLoading && !studentError && student && !classData?.id && (
          <EmptyState
            title="No class assigned"
            description="Your student account is not currently linked to a class. Contact your department or class representative to have your class assignment updated."
          />
        )}

        {/* ERROR */}
        {!studentLoading && displayError && (
          <section className="rounded-2xl border border-red-100 bg-white p-6 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
              <AlertCircle size={22} />
            </div>

            <h3 className="mt-3 text-sm font-bold text-slate-800">
              Unable to load your timetable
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
                  void loadTimetable();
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
                        YOUR CLASS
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
                {[
                  {
                    label: "Total Entries",
                    value: statistics.total,
                    icon: <CalendarDays size={16} />,
                    color: "bg-[#F1EAFE] text-[#7651B7]",
                  },
                  {
                    label: "Scheduled",
                    value: statistics.scheduled,
                    icon: <BookOpen size={16} />,
                    color: "bg-blue-50 text-blue-700",
                  },
                  {
                    label: "Today's Classes",
                    value: statistics.today,
                    icon: <Clock3 size={16} />,
                    color: "bg-green-50 text-green-700",
                  },
                  {
                    label: "Cancelled",
                    value: statistics.cancelled,
                    icon: <AlertCircle size={16} />,
                    color: "bg-rose-50 text-rose-700",
                  },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="rounded-2xl border border-[#EDE9F4] bg-white p-4 shadow-sm"
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-[10px] font-semibold text-slate-500 sm:text-xs">
                        {item.label}
                      </p>

                      <span className={`rounded-lg p-2 ${item.color}`}>
                        {item.icon}
                      </span>
                    </div>

                    <p className="mt-3 text-2xl font-extrabold text-[#292469]">
                      {item.value}
                    </p>
                  </div>
                ))}
              </section>

              {/* WEEKLY TIMETABLE */}
              <section className="overflow-hidden rounded-2xl border border-[#EDE9F4] bg-white shadow-sm">
                <div className="border-b border-slate-100 px-4 py-4 sm:px-6">
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div>
                      <h3 className="text-sm font-bold text-[#292469]">
                        Weekly Schedule
                      </h3>

                      <p className="mt-1 text-[10px] text-slate-400">
                        Select a day to view your scheduled classes.
                      </p>
                    </div>

                    <div className="relative w-full sm:max-w-xs">
                      <Search
                        size={16}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                      />

                      <input
                        type="search"
                        value={search}
                        onChange={(event) =>
                          setSearch(event.target.value)
                        }
                        placeholder="Search unit, lecturer or venue..."
                        className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-xs outline-none transition focus:border-[#8171C5] focus:bg-white focus:ring-2 focus:ring-[#8171C5]/10"
                      />
                    </div>
                  </div>

                  {/* DAY SELECTOR */}
                  <div className="mt-5 flex gap-2 overflow-x-auto pb-1">
                    {DAYS.map((day) => {
                      const active = selectedDay === day.value;

                      const count = entries.filter(
                        (entry) =>
                          entry.dayOfWeek === day.value
                      ).length;

                      return (
                        <button
                          key={day.value}
                          type="button"
                          onClick={() => setSelectedDay(day.value)}
                          className={`min-w-[65px] rounded-xl border px-3 py-2.5 text-center transition ${active
                            ? "border-[#292469] bg-[#292469] text-white shadow-sm"
                            : "border-slate-200 bg-white text-slate-600 hover:border-[#B9A8E5] hover:bg-[#F8F6FC]"
                            }`}
                        >
                          <span className="block text-[10px] font-bold">
                            {day.short}
                          </span>

                          <span
                            className={`mt-1 block text-[9px] ${active
                              ? "text-white/70"
                              : "text-slate-400"
                              }`}
                          >
                            {count} {count === 1 ? "class" : "classes"}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* SELECTED DAY */}
                <div className="flex items-center justify-between border-b border-slate-100 bg-[#FCFBFE] px-4 py-3 sm:px-6">
                  <div>
                    <p className="text-xs font-extrabold text-[#292469]">
                      {DAYS.find(
                        (day) => day.value === selectedDay
                      )?.label}
                    </p>

                    <p className="mt-1 text-[9px] text-slate-400">
                      {filteredEntries.length} matching timetable entries
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedDay(getTodayDay())}
                    className="text-[10px] font-bold text-[#9274D5] hover:underline"
                  >
                    Go to today
                  </button>
                </div>

                {/* CLASS ENTRIES */}
                {filteredEntries.length === 0 ? (
                  <div className="p-4 sm:p-6">
                    <EmptyState
                      title={
                        search
                          ? "No matching classes"
                          : "No classes scheduled"
                      }
                      description={
                        search
                          ? "Try another search term."
                          : `There are currently no classes scheduled for ${DAYS.find(
                            (day) => day.value === selectedDay
                          )?.label
                          }.`
                      }
                    />
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {filteredEntries.map((entry, index) => {
                      const status = getEntryStatus(entry);

                      return (
                        <article
                          key={entry.id}
                          className="flex gap-3 px-4 py-4 transition hover:bg-[#FCFBFE] sm:gap-5 sm:px-6 sm:py-5"
                        >
                          {/* TIME */}
                          <div className="w-[82px] shrink-0 border-r border-slate-100 pr-3 sm:w-28">
                            <p className="text-[11px] font-extrabold text-[#292469] sm:text-sm">
                              {formatTime(entry.startTime)}
                            </p>

                            <p className="mt-1 text-[9px] text-slate-400 sm:text-[10px]">
                              {formatTime(entry.endTime)}
                            </p>
                          </div>

                          {/* DETAILS */}
                          <div className="flex min-w-0 flex-1 items-start gap-3">
                            <div className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F1EAFE] text-xs font-bold text-[#7651B7] sm:flex">
                              {String(index + 1).padStart(2, "0")}
                            </div>

                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <h4 className="text-xs font-extrabold text-[#292469] sm:text-sm">
                                  {entry.unit.code}
                                </h4>

                                <span
                                  className={`rounded-full border px-2 py-0.5 text-[9px] font-bold ${getStatusStyles(status)}`}
                                >
                                  {getStatusLabel(status)}
                                </span>
                              </div>

                              <p className="mt-1 text-[11px] text-slate-600 sm:text-xs">
                                {entry.unit.name}
                              </p>

                              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2">
                                <div className="flex items-center gap-1.5 text-[10px] text-slate-500">
                                  <MapPin
                                    size={12}
                                    className="shrink-0 text-[#9274D5]"
                                  />
                                  {entry.venue || "Venue not specified"}
                                </div>

                                <div className="flex items-center gap-1.5 text-[10px] text-slate-500">
                                  <UserRound
                                    size={12}
                                    className="shrink-0 text-[#9274D5]"
                                  />
                                  {entry.lecturer || "Lecturer not specified"}
                                </div>
                              </div>

                              {entry.statusNote && (
                                <div className="mt-3 rounded-lg border border-amber-100 bg-amber-50 px-3 py-2">
                                  <p className="text-[10px] leading-5 text-amber-800">
                                    {entry.statusNote}
                                  </p>
                                </div>
                              )}
                            </div>
                          </div>
                        </article>
                      );
                    })}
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
                    Timetable reminder
                  </h4>

                  <p className="mt-1 text-[11px] leading-5 text-slate-600">
                    Check your timetable regularly for changes.
                    Cancelled or rescheduled classes may be updated
                    by your class representative.
                  </p>
                </div>
              </section>
            </>
          )}
      </div>
    </DashboardShell>
  );
}
