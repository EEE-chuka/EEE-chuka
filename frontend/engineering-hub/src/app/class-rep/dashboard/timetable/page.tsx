

"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type FormEvent,
} from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Edit3,
  GraduationCap,
  MapPin,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  UserRound,
  X,
} from "lucide-react";

import DashboardShell from "@/components/dashboard/dashboard-shell";
import { useClassRep } from "@/components/class-rep/class-rep-provider";

// ============================================================
// TYPES
// ============================================================

type DayOfWeek =
  | "MONDAY"
  | "TUESDAY"
  | "WEDNESDAY"
  | "THURSDAY"
  | "FRIDAY"
  | "SATURDAY"
  | "SUNDAY";

type EntryStatus =
  | "SCHEDULED"
  | "CANCELLED"
  | "BOUNCED"
  | "RESCHEDULED";

type DisplayStatus =
  | EntryStatus
  | "UPCOMING"
  | "ONGOING"
  | "COMPLETED";

type Unit = {
  id: string;
  code: string;
  name: string;
  classListId: string;
};

type TimetableEntry = {
  id: string;
  classListId: string;
  unitId: string;
  dayOfWeek: DayOfWeek;
  startTime: string;
  endTime: string;
  venue: string | null;
  lecturer: string | null;
  status: EntryStatus;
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

type TimetableFormValues = {
  unitId: string;
  dayOfWeek: DayOfWeek;
  startTime: string;
  endTime: string;
  venue: string;
  lecturer: string;
  status: EntryStatus;
  statusNote: string;
};

const DAYS: { value: DayOfWeek; label: string; short: string }[] = [
  { value: "MONDAY", label: "Monday", short: "Mon" },
  { value: "TUESDAY", label: "Tuesday", short: "Tue" },
  { value: "WEDNESDAY", label: "Wednesday", short: "Wed" },
  { value: "THURSDAY", label: "Thursday", short: "Thu" },
  { value: "FRIDAY", label: "Friday", short: "Fri" },
  { value: "SATURDAY", label: "Saturday", short: "Sat" },
  { value: "SUNDAY", label: "Sunday", short: "Sun" },
];

const EMPTY_FORM: TimetableFormValues = {
  unitId: "",
  dayOfWeek: "MONDAY",
  startTime: "08:00",
  endTime: "10:00",
  venue: "",
  lecturer: "",
  status: "SCHEDULED",
  statusNote: "",
};

// ============================================================
// HELPERS
// ============================================================

function getTodayDay(): DayOfWeek {
  const today = new Date().getDay();

  const days: Record<number, DayOfWeek> = {
    0: "SUNDAY",
    1: "MONDAY",
    2: "TUESDAY",
    3: "WEDNESDAY",
    4: "THURSDAY",
    5: "FRIDAY",
    6: "SATURDAY",
  };

  return days[today];
}

// The day is read from the browser without updating React state in an effect.
// A deterministic server snapshot prevents hydration mismatches.
function subscribeToDayChanges(): () => void {
  return () => undefined;
}

function getServerDay(): DayOfWeek {
  return "MONDAY";
}

function formatTime(time: string): string {
  const [hours, minutes] = time.split(":").map(Number);

  const date = new Date();
  date.setHours(hours, minutes, 0, 0);

  return date.toLocaleTimeString("en-KE", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

function getStatusStyles(status: DisplayStatus): string {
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

// ============================================================
// SKELETON
// ============================================================

function TimetablePageSkeleton() {
  return (
    <div
      className="mx-auto max-w-[1400px] space-y-5"
      role="status"
      aria-label="Loading timetable"
      aria-busy="true"
    >
      <div className="space-y-3">
        <div className="h-3 w-44 animate-pulse rounded bg-slate-200" />
        <div className="h-7 w-64 max-w-full animate-pulse rounded bg-slate-200" />
        <div className="h-4 w-80 max-w-full animate-pulse rounded bg-slate-100" />
      </div>

      <div className="rounded-2xl bg-[#292469] p-4 sm:p-5">
        <div className="h-3 w-32 animate-pulse rounded bg-white/20" />
        <div className="mt-3 h-5 w-64 max-w-full animate-pulse rounded bg-white/20" />
        <div className="mt-3 h-3 w-40 animate-pulse rounded bg-white/10" />
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[1, 2, 3, 4].map((item) => (
          <div
            key={item}
            className="rounded-2xl border border-[#EDE9F4] bg-white p-4"
          >
            <div className="h-3 w-24 animate-pulse rounded bg-slate-100" />
            <div className="mt-4 h-7 w-12 animate-pulse rounded bg-slate-200" />
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-[#EDE9F4] bg-white p-5">
        <div className="h-5 w-40 animate-pulse rounded bg-slate-200" />

        <div className="mt-5 flex gap-2 overflow-hidden">
          {[1, 2, 3, 4, 5, 6].map((item) => (
            <div
              key={item}
              className="h-10 min-w-16 animate-pulse rounded-xl bg-slate-100"
            />
          ))}
        </div>

        {[1, 2, 3].map((item) => (
          <div
            key={item}
            className="mt-5 flex items-center gap-4 border-t border-slate-100 pt-5"
          >
            <div className="h-12 w-16 animate-pulse rounded-xl bg-slate-100" />
            <div className="flex-1 space-y-2">
              <div className="h-4 w-40 animate-pulse rounded bg-slate-200" />
              <div className="h-3 w-56 max-w-full animate-pulse rounded bg-slate-100" />
            </div>
          </div>
        ))}
      </div>

      <span className="sr-only">Loading timetable...</span>
    </div>
  );
}

// ============================================================
// TIMETABLE FORM MODAL
// ============================================================

function TimetableFormModal({
  mode,
  units,
  initialValues,
  submitting,
  error,
  onClose,
  onSubmit,
}: {
  mode: "create" | "edit";
  units: Unit[];
  initialValues: TimetableFormValues;
  submitting: boolean;
  error: string;
  onClose: () => void;
  onSubmit: (values: TimetableFormValues) => void;
}) {
  const [values, setValues] = useState<TimetableFormValues>(initialValues);

  function updateField<K extends keyof TimetableFormValues>(
    field: K,
    value: TimetableFormValues[K]
  ) {
    setValues((current) => ({
      ...current,
      [field]: value,
    }));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit(values);
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-3 backdrop-blur-sm sm:p-5">
      <section className="my-auto w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-6">
          <div>
            <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-[#9274D5]">
              CLASS TIMETABLE
            </p>

            <h3 className="mt-1 text-base font-extrabold text-[#292469]">
              {mode === "create"
                ? "Add timetable entry"
                : "Edit timetable entry"}
            </h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close modal"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
          >
            <X size={19} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-5 sm:p-6">
          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-100 bg-rose-50 p-3 text-xs text-rose-700">
              <AlertCircle size={16} className="mt-0.5 shrink-0" />
              <p>{error}</p>
            </div>
          )}

          <div>
            <label
              htmlFor="unitId"
              className="mb-2 block text-xs font-bold text-slate-700"
            >
              Unit
            </label>

            <select
              id="unitId"
              value={values.unitId}
              onChange={(event) =>
                updateField("unitId", event.target.value)
              }
              required
              className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-[#8171C5] focus:ring-4 focus:ring-[#8171C5]/10"
            >
              <option value="">Select a unit</option>

              {units.map((unit) => (
                <option key={unit.id} value={unit.id}>
                  {unit.code} - {unit.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="dayOfWeek"
              className="mb-2 block text-xs font-bold text-slate-700"
            >
              Day of week
            </label>

            <select
              id="dayOfWeek"
              value={values.dayOfWeek}
              onChange={(event) =>
                updateField(
                  "dayOfWeek",
                  event.target.value as DayOfWeek
                )
              }
              required
              className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-[#8171C5] focus:ring-4 focus:ring-[#8171C5]/10"
            >
              {DAYS.map((day) => (
                <option key={day.value} value={day.value}>
                  {day.label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="startTime"
                className="mb-2 block text-xs font-bold text-slate-700"
              >
                Start time
              </label>

              <input
                id="startTime"
                type="time"
                value={values.startTime}
                onChange={(event) =>
                  updateField("startTime", event.target.value)
                }
                required
                className="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm text-slate-700 outline-none focus:border-[#8171C5] focus:ring-4 focus:ring-[#8171C5]/10"
              />
            </div>

            <div>
              <label
                htmlFor="endTime"
                className="mb-2 block text-xs font-bold text-slate-700"
              >
                End time
              </label>

              <input
                id="endTime"
                type="time"
                value={values.endTime}
                onChange={(event) =>
                  updateField("endTime", event.target.value)
                }
                required
                className="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm text-slate-700 outline-none focus:border-[#8171C5] focus:ring-4 focus:ring-[#8171C5]/10"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="venue"
              className="mb-2 block text-xs font-bold text-slate-700"
            >
              Venue
            </label>

            <div className="relative">
              <MapPin
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                id="venue"
                type="text"
                value={values.venue}
                onChange={(event) =>
                  updateField("venue", event.target.value)
                }
                placeholder="e.g. Engineering Lab 1"
                className="h-11 w-full rounded-xl border border-slate-200 pl-9 pr-3 text-sm text-slate-700 outline-none focus:border-[#8171C5] focus:ring-4 focus:ring-[#8171C5]/10"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="lecturer"
              className="mb-2 block text-xs font-bold text-slate-700"
            >
              Lecturer
            </label>

            <div className="relative">
              <UserRound
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                id="lecturer"
                type="text"
                value={values.lecturer}
                onChange={(event) =>
                  updateField("lecturer", event.target.value)
                }
                placeholder="Lecturer's name"
                className="h-11 w-full rounded-xl border border-slate-200 pl-9 pr-3 text-sm text-slate-700 outline-none focus:border-[#8171C5] focus:ring-4 focus:ring-[#8171C5]/10"
              />
            </div>
          </div>

          {mode === "edit" && (
            <>
              <div>
                <label
                  htmlFor="status"
                  className="mb-2 block text-xs font-bold text-slate-700"
                >
                  Entry status
                </label>

                <select
                  id="status"
                  value={values.status}
                  onChange={(event) =>
                    updateField(
                      "status",
                      event.target.value as EntryStatus
                    )
                  }
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-[#8171C5] focus:ring-4 focus:ring-[#8171C5]/10"
                >
                  <option value="SCHEDULED">Scheduled</option>
                  <option value="CANCELLED">Cancelled</option>
                  <option value="BOUNCED">Bounced</option>
                  <option value="RESCHEDULED">Rescheduled</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="statusNote"
                  className="mb-2 block text-xs font-bold text-slate-700"
                >
                  Status note
                </label>

                <textarea
                  id="statusNote"
                  value={values.statusNote}
                  onChange={(event) =>
                    updateField("statusNote", event.target.value)
                  }
                  rows={3}
                  placeholder="Optional explanation for this status..."
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-[#8171C5] focus:ring-4 focus:ring-[#8171C5]/10"
                />
              </div>
            </>
          )}

          <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="h-11 rounded-xl border border-slate-200 px-5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={submitting || units.length === 0}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#292469] px-5 text-sm font-bold text-white transition hover:bg-[#38318A] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting && (
                <RefreshCw size={15} className="animate-spin" />
              )}

              {submitting
                ? "Saving..."
                : mode === "create"
                  ? "Add entry"
                  : "Save changes"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

// ============================================================
// DELETE CONFIRMATION MODAL
// ============================================================

function DeleteConfirmationModal({
  entry,
  deleting,
  error,
  onClose,
  onConfirm,
}: {
  entry: TimetableEntry;
  deleting: boolean;
  error: string;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-sm">
      <section className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="border-b border-slate-100 p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
              <Trash2 size={20} />
            </div>

            <div>
              <h3 className="text-sm font-extrabold text-[#292469]">
                Delete timetable entry?
              </h3>

              <p className="mt-1 text-xs text-slate-400">
                This action cannot be undone.
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-3 p-5">
          <div className="rounded-xl bg-slate-50 p-3">
            <p className="text-xs font-bold text-slate-800">
              {entry.unit.code} - {entry.unit.name}
            </p>

            <p className="mt-1 text-[10px] text-slate-500">
              {entry.dayOfWeek} · {formatTime(entry.startTime)} –{" "}
              {formatTime(entry.endTime)}
            </p>
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-100 bg-rose-50 p-3 text-xs text-rose-700">
              <AlertCircle size={15} className="mt-0.5 shrink-0" />
              <p>{error}</p>
            </div>
          )}
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-slate-100 p-5 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            disabled={deleting}
            className="h-11 rounded-xl border border-slate-200 px-5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={onConfirm}
            disabled={deleting}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-rose-600 px-5 text-sm font-bold text-white transition hover:bg-rose-700 disabled:opacity-60"
          >
            {deleting && (
              <RefreshCw size={15} className="animate-spin" />
            )}

            {deleting ? "Deleting..." : "Delete entry"}
          </button>
        </div>
      </section>
    </div>
  );
}

// ============================================================
// MAIN PAGE
// ============================================================

export default function ClassRepTimetablePage() {
  const router = useRouter();

  const {
    classData,
    isLoading: classLoading,
    error: classError,
  } = useClassRep();

  const [units, setUnits] = useState<Unit[]>([]);
  const [entries, setEntries] = useState<TimetableEntry[]>([]);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [selectedDayOverride, setSelectedDayOverride] =
    useState<DayOfWeek | null>(null);

  const currentDay = useSyncExternalStore(
    subscribeToDayChanges,
    getTodayDay,
    getServerDay
  );

  const selectedDay = selectedDayOverride ?? currentDay;
  const setSelectedDay = setSelectedDayOverride;

  const [search, setSearch] = useState("");

  const [formMode, setFormMode] =
    useState<"create" | "edit" | null>(null);

  const [selectedEntry, setSelectedEntry] =
    useState<TimetableEntry | null>(null);

  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  const [deleteTarget, setDeleteTarget] =
    useState<TimetableEntry | null>(null);

  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  // ----------------------------------------------------------
  // LOAD UNITS AND TIMETABLE
  // ----------------------------------------------------------

  const loadTimetable = useCallback(
    async (signal?: AbortSignal, showLoading = true) => {
      if (!classData?.id) return;

      try {
        const classId = encodeURIComponent(classData.id);

        const [unitsResponse, timetableResponse] =
          await Promise.all([
            fetch(`/api/units/class/${classId}`, {
              method: "GET",
              cache: "no-store",
              signal,
            }),

            fetch(`/api/timetable/class/${classId}`, {
              method: "GET",
              cache: "no-store",
              signal,
            }),
          ]);

        const [unitsResult, timetableResult] =
          await Promise.all([
            unitsResponse.json() as Promise<
              ApiResponse<Unit[]>
            >,

            timetableResponse.json() as Promise<
              ApiResponse<TimetableEntry[]>
            >,
          ]);

        if (signal?.aborted) return;

        if (
          unitsResponse.status === 401 ||
          timetableResponse.status === 401
        ) {
          router.replace("/login");
          return;
        }

        if (
          unitsResponse.status === 403 ||
          timetableResponse.status === 403
        ) {
          throw new Error(
            "You do not have permission to access this timetable or its class units."
          );
        }

        if (!unitsResponse.ok || !unitsResult.success) {
          throw new Error(
            unitsResult.message || "Unable to load class units."
          );
        }

        if (
          !timetableResponse.ok ||
          !timetableResult.success
        ) {
          throw new Error(
            timetableResult.message ||
            "Unable to load the class timetable."
          );
        }

        setLoadError("");

        setUnits(
          Array.isArray(unitsResult.data)
            ? unitsResult.data
            : []
        );

        setEntries(
          Array.isArray(timetableResult.data)
            ? timetableResult.data
            : []
        );
      } catch (error) {
        if (
          error instanceof Error &&
          error.name === "AbortError"
        ) {
          return;
        }

        setLoadError(
          error instanceof Error
            ? error.message
            : "Unable to load the timetable."
        );
      } finally {
        if (!signal?.aborted && showLoading) {
          setLoading(false);
        }
      }
    },
    [classData, router]
  );

  useEffect(() => {
    if (classLoading) return;

    if (classError) return;

    if (!classData) return;

    const controller = new AbortController();

    // The loader updates React state after its asynchronous requests settle.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadTimetable(controller.signal);

    return () => controller.abort();
  }, [
    classLoading,
    classError,
    classData,
    loadTimetable,
  ]);

  // ----------------------------------------------------------
  // FILTER ENTRIES
  // ----------------------------------------------------------

  const filteredEntries = useMemo(() => {
    const query = search.trim().toLowerCase();

    return entries
      .filter((entry) => entry.dayOfWeek === selectedDay)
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

  // ----------------------------------------------------------
  // STATISTICS
  // ----------------------------------------------------------

  const statistics = useMemo(() => {
    const scheduled = entries.filter(
      (entry) => entry.status === "SCHEDULED"
    ).length;

    const cancelled = entries.filter(
      (entry) => entry.status === "CANCELLED"
    ).length;

    const rescheduled = entries.filter(
      (entry) => entry.status === "RESCHEDULED"
    ).length;

    return {
      total: entries.length,
      scheduled,
      cancelled,
      rescheduled,
    };
  }, [entries]);

  const selectedDayLabel =
    DAYS.find((day) => day.value === selectedDay)?.label ??
    "Selected day";

  // ----------------------------------------------------------
  // FORM ACTIONS
  // ----------------------------------------------------------

  function openCreateForm() {
    setSelectedEntry(null);
    setFormError("");
    setFormMode("create");
  }

  function openEditForm(entry: TimetableEntry) {
    setSelectedEntry(entry);
    setFormError("");
    setFormMode("edit");
  }

  function closeForm() {
    if (formSubmitting) return;

    setFormMode(null);
    setSelectedEntry(null);
    setFormError("");
  }

  async function handleSaveEntry(
    values: TimetableFormValues
  ) {
    if (!classData?.id) {
      setFormError(
        "Your class information is unavailable. Refresh and try again."
      );
      return;
    }

    const editingEntry =
      formMode === "edit" ? selectedEntry : null;

    if (formMode === "edit" && !editingEntry) return;

    try {
      setFormSubmitting(true);
      setFormError("");

      let url: string;
      let method: "POST" | "PATCH";
      let body: Record<string, unknown>;

      if (editingEntry) {
        url = `/api/timetable/${encodeURIComponent(
          editingEntry.id
        )}`;

        method = "PATCH";

        body = {
          unitId: values.unitId,
          dayOfWeek: values.dayOfWeek,
          startTime: values.startTime,
          endTime: values.endTime,
          venue: values.venue,
          lecturer: values.lecturer,
          status: values.status,
          statusNote: values.statusNote,
        };
      } else {
        url = "/api/timetable";
        method = "POST";

        body = {
          classListId: classData.id,
          unitId: values.unitId,
          dayOfWeek: values.dayOfWeek,
          startTime: values.startTime,
          endTime: values.endTime,
          ...(values.venue
            ? { venue: values.venue }
            : {}),
          ...(values.lecturer
            ? { lecturer: values.lecturer }
            : {}),
        };
      }

      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });

      const result: ApiResponse<TimetableEntry> =
        await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to save timetable entry."
        );
      }

      setFormMode(null);
      setSelectedEntry(null);

      setSelectedDay(values.dayOfWeek);

      await loadTimetable(undefined, false);

      setSuccessMessage(
        editingEntry
          ? "Timetable entry updated successfully."
          : "Timetable entry created successfully."
      );
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : "Unable to save timetable entry."
      );
    } finally {
      setFormSubmitting(false);
    }
  }

  // ----------------------------------------------------------
  // DELETE ACTION
  // ----------------------------------------------------------

  async function handleDeleteEntry() {
    if (!deleteTarget) return;

    try {
      setDeleting(true);
      setDeleteError("");

      const response = await fetch(
        `/api/timetable/${encodeURIComponent(deleteTarget.id)}`,
        {
          method: "DELETE",
        }
      );

      const result: ApiResponse<null> =
        await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to delete timetable entry."
        );
      }

      setDeleteTarget(null);

      await loadTimetable(undefined, false);

      setSuccessMessage("Timetable entry deleted successfully.");
    } catch (error) {
      setDeleteError(
        error instanceof Error
          ? error.message
          : "Unable to delete timetable entry."
      );
    } finally {
      setDeleting(false);
    }
  }

  // ----------------------------------------------------------
  // RENDER
  // ----------------------------------------------------------

  return (
    <DashboardShell
      role="CLASS_REP"
      title="Timetable Management"
      description="Manage your class weekly timetable"
      userName="Class Representative"
    >
      {classLoading || (loading && !classError) ? (
        <TimetablePageSkeleton />
      ) : (
        <div className="mx-auto max-w-[1400px] space-y-5">

          {/* PAGE HEADING */}
          <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-[#9274D5]">
                <span>CLASS REPRESENTATIVE PORTAL</span>
                <ChevronRight size={12} />
                <span>ACADEMICS</span>
              </div>

              <h2 className="mt-2 text-xl font-extrabold tracking-tight text-[#292469] sm:text-2xl">
                Timetable Management
              </h2>

              <p className="mt-1 max-w-2xl text-xs leading-5 text-slate-500 sm:text-sm">
                Organize lectures, practical sessions and weekly
                academic activities for your class.
              </p>
            </div>

            <button
              type="button"
              onClick={openCreateForm}
              disabled={!classData || units.length === 0}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#292469] px-4 text-sm font-bold text-white shadow-sm transition hover:bg-[#38318A] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Plus size={17} />
              Add timetable entry
            </button>
          </section>

          {/* ERROR */}
          {(loadError || classError) && (
            <section className="flex flex-col gap-3 rounded-2xl border border-rose-100 bg-rose-50 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <AlertCircle
                  size={19}
                  className="mt-0.5 shrink-0 text-rose-600"
                />

                <div>
                  <p className="text-xs font-bold text-rose-800">
                    Unable to load timetable
                  </p>

                  <p className="mt-1 text-xs text-rose-700">
                    {loadError || classError}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (classError) {
                    router.refresh();
                  } else {
                    void loadTimetable();
                  }
                }}
                className="inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-lg border border-rose-200 bg-white px-3 text-xs font-bold text-rose-700 transition hover:bg-rose-100"
              >
                <RefreshCw size={14} />
                Retry
              </button>
            </section>
          )}

          {/* SUCCESS MESSAGE */}
          {successMessage && (
            <section className="flex items-center justify-between gap-3 rounded-xl border border-green-100 bg-green-50 px-4 py-3">
              <div className="flex items-center gap-2">
                <CheckCircle2
                  size={17}
                  className="shrink-0 text-green-600"
                />

                <p className="text-xs font-semibold text-green-700">
                  {successMessage}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSuccessMessage("")}
                aria-label="Dismiss success message"
                className="text-green-600 transition hover:text-green-800"
              >
                <X size={16} />
              </button>
            </section>
          )}

          {/* CLASS INFORMATION */}
          {classData && (
            <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#292469] via-[#40358B] to-[#7256B7] p-4 text-white shadow-md sm:p-5">
              <div className="pointer-events-none absolute -right-8 -top-12 h-36 w-36 rounded-full border-[18px] border-white/5" />

              <div className="relative flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div className="min-w-0">
                  <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-white/60">
                    CLASS ACADEMIC RECORD
                  </p>

                  <h3 className="mt-1.5 truncate text-base font-bold sm:text-lg">
                    {classData.programme?.name ?? "Your programme"}
                  </h3>

                  <p className="mt-1 text-[10px] text-white/65">
                    {classData.academicYear?.name ??
                      "Academic year not specified"}
                  </p>
                </div>

                <div className="flex gap-2">
                  <div className="min-w-20 rounded-xl border border-white/10 bg-white/10 px-3 py-2 text-center">
                    <p className="text-[8px] font-semibold uppercase text-white/60">
                      Year
                    </p>

                    <p className="mt-0.5 text-sm font-bold">
                      {classData.yearOfStudy}
                    </p>
                  </div>

                  <div className="min-w-20 rounded-xl border border-white/10 bg-white/10 px-3 py-2 text-center">
                    <p className="text-[8px] font-semibold uppercase text-white/60">
                      Semester
                    </p>

                    <p className="mt-0.5 text-sm font-bold">
                      {classData.semester}
                    </p>
                  </div>

                  <div className="min-w-20 rounded-xl border border-white/10 bg-white/10 px-3 py-2 text-center">
                    <p className="text-[8px] font-semibold uppercase text-white/60">
                      Units
                    </p>

                    <p className="mt-0.5 text-sm font-bold">
                      {units.length}
                    </p>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* STATISTICS */}
          <section>
            <div className="mb-3">
              <h3 className="text-sm font-bold text-[#292469]">
                Timetable Overview
              </h3>

              <p className="mt-0.5 text-[10px] text-slate-400">
                Summary of your class schedule
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-2xl border border-[#EDE9F4] bg-white p-3 shadow-[0_3px_12px_rgba(41,36,105,0.03)] sm:p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[9px] font-bold uppercase tracking-wide text-slate-500 sm:text-[10px]">
                    Total entries
                  </p>

                  <CalendarDays
                    size={17}
                    className="text-[#9274D5]"
                  />
                </div>

                <p className="mt-3 text-2xl font-extrabold text-[#292469] sm:text-3xl">
                  {statistics.total}
                </p>

                <p className="mt-1 text-[9px] text-slate-400">
                  Weekly classes
                </p>
              </div>

              <div className="rounded-2xl border border-[#EDE9F4] bg-white p-3 shadow-[0_3px_12px_rgba(41,36,105,0.03)] sm:p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[9px] font-bold uppercase tracking-wide text-slate-500 sm:text-[10px]">
                    Scheduled
                  </p>

                  <CheckCircle2
                    size={17}
                    className="text-green-600"
                  />
                </div>

                <p className="mt-3 text-2xl font-extrabold text-[#292469] sm:text-3xl">
                  {statistics.scheduled}
                </p>

                <p className="mt-1 text-[9px] text-slate-400">
                  Active entries
                </p>
              </div>

              <div className="rounded-2xl border border-[#EDE9F4] bg-white p-3 shadow-[0_3px_12px_rgba(41,36,105,0.03)] sm:p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[9px] font-bold uppercase tracking-wide text-slate-500 sm:text-[10px]">
                    Cancelled
                  </p>

                  <X size={17} className="text-rose-600" />
                </div>

                <p className="mt-3 text-2xl font-extrabold text-[#292469] sm:text-3xl">
                  {statistics.cancelled}
                </p>

                <p className="mt-1 text-[9px] text-slate-400">
                  Cancelled classes
                </p>
              </div>

              <div className="rounded-2xl border border-[#EDE9F4] bg-white p-3 shadow-[0_3px_12px_rgba(41,36,105,0.03)] sm:p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[9px] font-bold uppercase tracking-wide text-slate-500 sm:text-[10px]">
                    Rescheduled
                  </p>

                  <Clock3
                    size={17}
                    className="text-purple-600"
                  />
                </div>

                <p className="mt-3 text-2xl font-extrabold text-[#292469] sm:text-3xl">
                  {statistics.rescheduled}
                </p>

                <p className="mt-1 text-[9px] text-slate-400">
                  Changed entries
                </p>
              </div>
            </div>
          </section>

          {/* WEEKLY TIMETABLE */}
          <section className="overflow-hidden rounded-2xl border border-[#EDE9F4] bg-white shadow-[0_3px_12px_rgba(41,36,105,0.04)]">

            {/* SECTION HEADER */}
            <div className="flex flex-col justify-between gap-4 border-b border-slate-100 px-4 py-4 sm:flex-row sm:items-center sm:px-6">
              <div>
                <div className="flex items-center gap-2">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F0EAFE] text-[#7956BA]">
                    <CalendarDays size={18} />
                  </div>

                  <div>
                    <h3 className="text-sm font-bold text-[#292469]">
                      Weekly Schedule
                    </h3>

                    <p className="mt-0.5 text-[10px] text-slate-400">
                      Select a day to view scheduled classes
                    </p>
                  </div>
                </div>
              </div>

              <div className="relative w-full sm:max-w-xs">
                <Search
                  size={16}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search unit, lecturer or venue..."
                  className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-xs text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-[#8171C5] focus:ring-4 focus:ring-[#8171C5]/10"
                />
              </div>
            </div>

            {/* DAY SELECTOR */}
            <div className="border-b border-slate-100 bg-[#FCFBFE] px-3 py-3 sm:px-5">
              <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
                {DAYS.map((day) => {
                  const active = selectedDay === day.value;

                  const count = entries.filter(
                    (entry) => entry.dayOfWeek === day.value
                  ).length;

                  return (
                    <button
                      key={day.value}
                      type="button"
                      onClick={() => setSelectedDay(day.value)}
                      className={`flex min-w-0 flex-col items-center justify-center rounded-xl border px-2 py-2.5 transition ${active
                        ? "border-[#292469] bg-[#292469] text-white shadow-sm"
                        : "border-[#EDE9F4] bg-white text-slate-600 hover:border-[#B7A9DC] hover:bg-[#F8F6FC]"
                        }`}
                    >
                      <span className="text-[10px] font-bold sm:hidden">
                        {day.short}
                      </span>

                      <span className="hidden text-[10px] font-bold sm:block">
                        {day.label}
                      </span>

                      <span
                        className={`mt-1 text-[9px] ${active ? "text-white/65" : "text-slate-400"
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
            <div className="flex items-center justify-between gap-3 px-4 py-4 sm:px-6">
              <div>
                <p className="text-sm font-extrabold text-[#292469]">
                  {selectedDayLabel}
                </p>

                <p className="mt-0.5 text-[10px] text-slate-400">
                  {filteredEntries.length} scheduled{" "}
                  {filteredEntries.length === 1 ? "entry" : "entries"}
                </p>
              </div>

              <button
                type="button"
                onClick={() => void loadTimetable()}
                className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 px-3 text-[10px] font-bold text-slate-600 transition hover:bg-slate-50"
              >
                <RefreshCw size={13} />
                Refresh
              </button>
            </div>

            {/* ENTRIES */}
            {filteredEntries.length === 0 ? (
              <div className="px-4 py-12 text-center sm:px-6">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F0EAFE] text-[#7956BA]">
                  <CalendarDays size={22} />
                </div>

                <h4 className="mt-3 text-sm font-bold text-slate-700">
                  No timetable entries
                </h4>

                <p className="mx-auto mt-1 max-w-sm text-xs leading-5 text-slate-400">
                  There are no timetable entries for {selectedDayLabel.toLowerCase()}.
                  Add an entry or select another day.
                </p>

                {units.length > 0 && (
                  <button
                    type="button"
                    onClick={openCreateForm}
                    className="mt-4 inline-flex h-10 items-center gap-2 rounded-xl bg-[#292469] px-4 text-xs font-bold text-white transition hover:bg-[#38318A]"
                  >
                    <Plus size={15} />
                    Add entry
                  </button>
                )}
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {filteredEntries.map((entry) => (
                  <div
                    key={entry.id}
                    className="flex flex-col gap-3 px-4 py-4 transition hover:bg-[#FCFBFE] sm:flex-row sm:items-center sm:gap-5 sm:px-6"
                  >
                    <div className="flex shrink-0 items-center gap-3 sm:w-28 sm:border-r sm:border-slate-100 sm:pr-4">
                      <div className="flex h-11 w-16 flex-col items-center justify-center rounded-xl bg-[#F5F2FA]">
                        <span className="text-[10px] font-extrabold text-[#292469]">
                          {formatTime(entry.startTime)}
                        </span>

                        <span className="mt-0.5 text-[9px] text-slate-400">
                          {formatTime(entry.endTime)}
                        </span>
                      </div>

                      <div className="sm:hidden">
                        <span className="text-[9px] font-semibold text-slate-400">
                          {entry.dayOfWeek}
                        </span>
                      </div>
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <BookOpen
                          size={15}
                          className="shrink-0 text-[#9274D5]"
                        />

                        <h4 className="text-xs font-extrabold text-slate-800 sm:text-sm">
                          {entry.unit.code} - {entry.unit.name}
                        </h4>
                      </div>

                      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-[10px] text-slate-400">
                        {entry.venue && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin size={12} />
                            {entry.venue}
                          </span>
                        )}

                        {entry.lecturer && (
                          <span className="inline-flex items-center gap-1">
                            <UserRound size={12} />
                            {entry.lecturer}
                          </span>
                        )}
                      </div>

                      {entry.statusNote && (
                        <p className="mt-2 text-[10px] text-slate-500">
                          Note: {entry.statusNote}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-3 sm:justify-end">
                      <span
                        className={`rounded-full border px-2.5 py-1 text-[9px] font-bold ${getStatusStyles(
                          entry.displayStatus
                        )}`}
                      >
                        {entry.displayStatus}
                      </span>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditForm(entry)}
                          aria-label="Edit timetable entry"
                          className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition hover:bg-[#F0EAFE] hover:text-[#7956BA]"
                        >
                          <Edit3 size={16} />
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setDeleteTarget(entry);
                            setDeleteError("");
                          }}
                          aria-label="Delete timetable entry"
                          className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* UNITS QUICK SUMMARY */}
          <section className="overflow-hidden rounded-2xl border border-[#EDE9F4] bg-white shadow-[0_3px_12px_rgba(41,36,105,0.04)]">
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-4 sm:px-6">
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F0EAFE] text-[#7956BA]">
                  <GraduationCap size={18} />
                </div>

                <div>
                  <h3 className="text-sm font-bold text-[#292469]">
                    Class Units
                  </h3>

                  <p className="mt-0.5 text-[10px] text-slate-400">
                    Units available for timetable scheduling
                  </p>
                </div>
              </div>

              <span className="rounded-full bg-[#F0EAFE] px-3 py-1 text-[10px] font-bold text-[#7956BA]">
                {units.length} units
              </span>
            </div>

            {units.length === 0 ? (
              <div className="px-4 py-8 text-center">
                <p className="text-xs font-semibold text-slate-600">
                  No units found for this class.
                </p>

                <p className="mt-1 text-[10px] text-slate-400">
                  Add or assign units before creating timetable entries.
                </p>
              </div>
            ) : (
              <div className="grid gap-2 p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-3">
                {units.map((unit) => (
                  <div
                    key={unit.id}
                    className="flex min-w-0 items-start gap-3 rounded-xl border border-slate-100 bg-[#FCFBFE] p-3"
                  >
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#F0EAFE] text-[#7956BA]">
                      <BookOpen size={15} />
                    </div>

                    <div className="min-w-0">
                      <p className="truncate text-[10px] font-extrabold text-[#292469]">
                        {unit.code}
                      </p>

                      <p className="mt-1 line-clamp-2 text-[10px] leading-4 text-slate-500">
                        {unit.name}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* FORM MODAL */}
      {formMode && (
        <TimetableFormModal
          mode={formMode}
          units={units}
          initialValues={
            selectedEntry
              ? {
                unitId: selectedEntry.unitId,
                dayOfWeek: selectedEntry.dayOfWeek,
                startTime: selectedEntry.startTime,
                endTime: selectedEntry.endTime,
                venue: selectedEntry.venue ?? "",
                lecturer: selectedEntry.lecturer ?? "",
                status: selectedEntry.status,
                statusNote: selectedEntry.statusNote ?? "",
              }
              : EMPTY_FORM
          }
          submitting={formSubmitting}
          error={formError}
          onClose={closeForm}
          onSubmit={handleSaveEntry}
        />
      )}

      {/* DELETE MODAL */}
      {deleteTarget && (
        <DeleteConfirmationModal
          entry={deleteTarget}
          deleting={deleting}
          error={deleteError}
          onClose={() => {
            if (!deleting) {
              setDeleteTarget(null);
              setDeleteError("");
            }
          }}
          onConfirm={() => void handleDeleteEntry()}
        />
      )}
    </DashboardShell>
  );
}
