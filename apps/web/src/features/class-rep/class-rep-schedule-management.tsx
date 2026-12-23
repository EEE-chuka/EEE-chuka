"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { apiClient } from "@/lib/api/client";
import { getClassUnits } from "@/features/units/api";
import type { Unit } from "@/features/units/api";

type Mode = "timetable" | "exams";

type EntryStatus = "SCHEDULED" | "CANCELLED" | "BOUNCED" | "RESCHEDULED";

type DisplayStatus =
  | "UPCOMING"
  | "ONGOING"
  | "COMPLETED"
  | "BOUNCED"
  | "CANCELLED"
  | "RESCHEDULED";

type DayOfWeek =
  | "MONDAY"
  | "TUESDAY"
  | "WEDNESDAY"
  | "THURSDAY"
  | "FRIDAY"
  | "SATURDAY"
  | "SUNDAY";

interface ScheduleEntry {
  id: string;
  classListId: string;
  unitId: string;
  dayOfWeek?: DayOfWeek;
  examDate?: string;
  startTime: string;
  endTime: string;
  venue: string | null;
  lecturer?: string | null;
  status: EntryStatus;
  statusNote: string | null;
  displayStatus: DisplayStatus;
  unit: {
    id: string;
    code: string;
    name: string;
  };
}

interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

interface FormValues {
  unitId: string;
  dayOfWeek: DayOfWeek;
  examDate: string;
  startTime: string;
  endTime: string;
  venue: string;
  lecturer: string;
  status: EntryStatus;
  statusNote: string;
}

const DAYS: DayOfWeek[] = [
  "MONDAY",
  "TUESDAY",
  "WEDNESDAY",
  "THURSDAY",
  "FRIDAY",
  "SATURDAY",
  "SUNDAY",
];

const EMPTY_FORM: FormValues = {
  unitId: "",
  dayOfWeek: "MONDAY",
  examDate: "",
  startTime: "08:00",
  endTime: "10:00",
  venue: "",
  lecturer: "",
  status: "SCHEDULED",
  statusNote: "",
};

const inputClass =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#29258F] focus:ring-2 focus:ring-[#29258F]/10";

export default function ClassRepScheduleManagement({
  classListId,
  mode,
}: {
  classListId: string;
  mode: Mode;
}) {
  const [entries, setEntries] = useState<ScheduleEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<FormValues>(EMPTY_FORM);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [units, setUnits] = useState<Unit[]>([]);
  const [unitsLoading, setUnitsLoading] = useState(true);
  const [unitsError, setUnitsError] = useState<string | null>(null);
  const isExam = mode === "exams";
  const basePath = isExam ? "/timetable/exams" : "/timetable";

  const loadEntries = useCallback(async () => {
    if (!classListId) {
      setEntries([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const endpoint = isExam
        ? `${basePath}/class/${encodeURIComponent(classListId)}`
        : `${basePath}/class/${encodeURIComponent(classListId)}`;

      const response = await apiClient<ApiResponse<ScheduleEntry[]>>(endpoint);

      setEntries(response.data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load the schedule.",
      );
    } finally {
      setLoading(false);
    }
  }, [basePath, classListId, isExam]);

  const loadUnits = useCallback(async () => {
    if (!classListId) {
      setUnits([]);
      setUnitsLoading(false);
      return;
    }

    try {
      setUnitsLoading(true);
      setUnitsError(null);

      const classUnits = await getClassUnits(classListId);
      setUnits(classUnits);
    } catch (err) {
      setUnitsError(
        err instanceof Error
          ? err.message
          : "Unable to load units for this class.",
      );
      setUnits([]);
    } finally {
      setUnitsLoading(false);
    }
  }, [classListId]);

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      void loadUnits();
    }, 0);

    return () => clearTimeout(timeoutId);
  }, [loadUnits]);

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      void loadEntries();
    }, 0);

    return () => {
      clearTimeout(timeoutId);
    };
  }, [loadEntries]);

  function startCreate() {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      examDate: isExam ? new Date().toISOString().slice(0, 10) : "",
    });
    setShowForm(true);
    setError(null);
    setMessage(null);
  }

  function startEdit(entry: ScheduleEntry) {
    setEditingId(entry.id);
    setForm({
      unitId: entry.unitId,
      dayOfWeek: entry.dayOfWeek ?? "MONDAY",
      examDate: entry.examDate
        ? new Date(entry.examDate).toISOString().slice(0, 10)
        : "",
      startTime: entry.startTime,
      endTime: entry.endTime,
      venue: entry.venue ?? "",
      lecturer: entry.lecturer ?? "",
      status: entry.status,
      statusNote: entry.statusNote ?? "",
    });
    setShowForm(true);
    setError(null);
    setMessage(null);
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setForm(EMPTY_FORM);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!classListId) {
      setError("Select a class before managing its schedule.");
      return;
    }

    if (!form.unitId.trim()) {
      setError("Select a unit before saving.");
      return;
    }

    if (!units.some((unit) => unit.id === form.unitId)) {
      setError("Select a valid unit belonging to this class.");
      return;
    }

    if (form.startTime >= form.endTime) {
      setError("The end time must be later than the start time.");
      return;
    }

    if (isExam && !form.examDate) {
      setError("Select the examination date.");
      return;
    }

    const commonFields = {
      unitId: form.unitId.trim(),
      startTime: form.startTime,
      endTime: form.endTime,
      venue: form.venue.trim(),
    };

    const payload = isExam
      ? {
          ...commonFields,
          examDate: `${form.examDate}T00:00:00.000Z`,
        }
      : {
          ...commonFields,
          dayOfWeek: form.dayOfWeek,
          lecturer: form.lecturer.trim(),
        };

    try {
      setSaving(true);
      setError(null);
      setMessage(null);

      if (editingId) {
        await apiClient<ApiResponse<ScheduleEntry>>(
          `${basePath}/${encodeURIComponent(editingId)}`,
          {
            method: "PATCH",
            body: JSON.stringify({
              ...payload,
              status: form.status,
              statusNote: form.statusNote.trim(),
            }),
          },
        );

        setMessage(
          isExam
            ? "Exam updated successfully."
            : "Timetable entry updated successfully.",
        );
      } else {
        await apiClient<ApiResponse<ScheduleEntry>>(basePath, {
          method: "POST",
          body: JSON.stringify({
            ...payload,
            classListId,
          }),
        });

        setMessage(
          isExam
            ? "Exam scheduled successfully."
            : "Timetable entry created successfully.",
        );
      }

      closeForm();
      await loadEntries();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to save the entry.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(entry: ScheduleEntry) {
    const label = isExam ? "this exam" : "this timetable entry";

    if (!window.confirm(`Are you sure you want to delete ${label}?`)) {
      return;
    }

    try {
      setDeletingId(entry.id);
      setError(null);
      setMessage(null);

      await apiClient<ApiResponse<unknown>>(
        `${basePath}/${encodeURIComponent(entry.id)}`,
        { method: "DELETE" },
      );

      setMessage(isExam ? "Exam deleted." : "Timetable entry deleted.");
      await loadEntries();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to delete the entry.",
      );
    } finally {
      setDeletingId(null);
    }
  }

  const sortedEntries = [...entries].sort((a, b) => {
    if (isExam) {
      const dateComparison = (a.examDate ?? "").localeCompare(b.examDate ?? "");

      if (dateComparison !== 0) return dateComparison;
    } else {
      const dayComparison =
        DAYS.indexOf(a.dayOfWeek ?? "MONDAY") -
        DAYS.indexOf(b.dayOfWeek ?? "MONDAY");

      if (dayComparison !== 0) return dayComparison;
    }

    return a.startTime.localeCompare(b.startTime);
  });

  return (
    <section className="mt-8 space-y-6">
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-[#172033]">
            {isExam
              ? "Exam Timetable Management"
              : "Class Timetable Management"}
          </h2>
          <p className="mt-1 text-sm leading-6 text-slate-500">
            {isExam
              ? "Schedule examinations, update dates and venues, and manage exam status."
              : "Create class sessions, update their details, and manage class status."}
          </p>
          <p className="mt-2 text-xs text-slate-400">
            {entries.length} {isExam ? "exam entries" : "timetable entries"}
          </p>
        </div>

        <button
          type="button"
          onClick={startCreate}
          disabled={!classListId}
          className="rounded-lg bg-[#29258F] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#201d72] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isExam ? "Schedule Exam" : "Add Class Session"}
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError(null)}
            aria-label="Dismiss error"
            className="font-bold"
          >
            ×
          </button>
        </div>
      )}

      {message && (
        <div
          role="status"
          className="flex items-start justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700"
        >
          <span>{message}</span>
          <button
            type="button"
            onClick={() => setMessage(null)}
            aria-label="Dismiss message"
            className="font-bold"
          >
            ×
          </button>
        </div>
      )}

      {showForm && (
        <form
          onSubmit={(event) => void handleSubmit(event)}
          className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <div className="flex items-center justify-between gap-4">
            <h3 className="text-lg font-bold text-[#172033]">
              {editingId
                ? `Edit ${isExam ? "Exam" : "Class Session"}`
                : isExam
                  ? "Schedule an Exam"
                  : "Create a Class Session"}
            </h3>
            <button
              type="button"
              onClick={closeForm}
              className="text-sm font-semibold text-slate-500 hover:text-slate-800"
            >
              Close
            </button>
          </div>

          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm leading-5 text-amber-900">
            Enter the ID of a unit belonging to this class. The backend
            validates the unit against the class. A unit-selection dropdown
            requires a confirmed units-list endpoint.
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="space-y-1.5 text-sm font-medium text-slate-700">
              <span className="block">Unit</span>

              <select
                required
                value={form.unitId}
                onChange={(event) =>
                  setForm({ ...form, unitId: event.target.value })
                }
                disabled={unitsLoading || units.length === 0}
                className={inputClass}
              >
                <option value="">
                  {unitsLoading
                    ? "Loading class units..."
                    : units.length === 0
                      ? "No units available"
                      : "Select a unit"}
                </option>

                {units.map((unit) => (
                  <option key={unit.id} value={unit.id}>
                    {unit.code} — {unit.name}
                  </option>
                ))}
              </select>

              {unitsError ? (
                <span className="block text-xs font-normal text-red-600">
                  {unitsError}
                </span>
              ) : units.length === 0 && !unitsLoading ? (
                <span className="block text-xs font-normal text-amber-700">
                  Add units to this class before creating timetable entries.
                </span>
              ) : (
                <span className="block text-xs font-normal text-slate-500">
                  Choose a unit assigned to this class.
                </span>
              )}
            </label>

            {isExam ? (
              <label className="space-y-1.5 text-sm font-medium text-slate-700">
                Exam date
                <input
                  required
                  type="date"
                  value={form.examDate}
                  onChange={(event) =>
                    setForm({ ...form, examDate: event.target.value })
                  }
                  className={inputClass}
                />
              </label>
            ) : (
              <label className="space-y-1.5 text-sm font-medium text-slate-700">
                Day of week
                <select
                  value={form.dayOfWeek}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      dayOfWeek: event.target.value as DayOfWeek,
                    })
                  }
                  className={inputClass}
                >
                  {DAYS.map((day) => (
                    <option key={day} value={day}>
                      {day.charAt(0) + day.slice(1).toLowerCase()}
                    </option>
                  ))}
                </select>
              </label>
            )}

            <label className="space-y-1.5 text-sm font-medium text-slate-700">
              Start time
              <input
                required
                type="time"
                value={form.startTime}
                onChange={(event) =>
                  setForm({ ...form, startTime: event.target.value })
                }
                className={inputClass}
              />
            </label>

            <label className="space-y-1.5 text-sm font-medium text-slate-700">
              End time
              <input
                required
                type="time"
                value={form.endTime}
                onChange={(event) =>
                  setForm({ ...form, endTime: event.target.value })
                }
                className={inputClass}
              />
            </label>

            <label className="space-y-1.5 text-sm font-medium text-slate-700">
              Venue
              <input
                required={isExam}
                value={form.venue}
                onChange={(event) =>
                  setForm({ ...form, venue: event.target.value })
                }
                placeholder="e.g. Engineering Lab 1"
                className={inputClass}
              />
            </label>

            {!isExam && (
              <label className="space-y-1.5 text-sm font-medium text-slate-700">
                Lecturer
                <input
                  value={form.lecturer}
                  onChange={(event) =>
                    setForm({ ...form, lecturer: event.target.value })
                  }
                  placeholder="Lecturer name (optional)"
                  className={inputClass}
                />
              </label>
            )}
          </div>

          {editingId && (
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="space-y-1.5 text-sm font-medium text-slate-700">
                Status
                <select
                  value={form.status}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      status: event.target.value as EntryStatus,
                    })
                  }
                  className={inputClass}
                >
                  <option value="SCHEDULED">Scheduled</option>
                  <option value="CANCELLED">Cancelled</option>
                  <option value="BOUNCED">Bounced</option>
                  <option value="RESCHEDULED">Rescheduled</option>
                </select>
              </label>

              <label className="space-y-1.5 text-sm font-medium text-slate-700">
                Status note
                <input
                  value={form.statusNote}
                  onChange={(event) =>
                    setForm({ ...form, statusNote: event.target.value })
                  }
                  placeholder="Reason or update (optional)"
                  className={inputClass}
                />
              </label>
            </div>
          )}

          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={saving || unitsLoading || units.length === 0}
              className="rounded-lg bg-[#29258F] px-5 py-3 text-sm font-semibold text-white hover:bg-[#201d72] disabled:opacity-60"
            >
              {saving
                ? "Saving..."
                : editingId
                  ? "Save Changes"
                  : isExam
                    ? "Create Exam"
                    : "Create Session"}
            </button>
            <button
              type="button"
              onClick={closeForm}
              className="rounded-lg border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Loading {isExam ? "exams" : "timetable"}...
          </div>
        ) : sortedEntries.length === 0 ? (
          <div className="p-10 text-center">
            <h3 className="font-semibold text-slate-700">
              No {isExam ? "exams" : "class sessions"} scheduled
            </h3>
            <p className="mt-2 text-sm text-slate-500">
              Create the first entry for this class using the button above.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {sortedEntries.map((entry) => (
              <article
                key={entry.id}
                className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="font-bold text-[#172033]">
                    {entry.unit.code} — {entry.unit.name}
                  </p>
                  <p className="mt-1 text-sm text-slate-600">
                    {isExam
                      ? entry.examDate
                        ? new Date(entry.examDate).toLocaleDateString()
                        : "Date not available"
                      : entry.dayOfWeek}
                    {" · "}
                    {entry.startTime}–{entry.endTime}
                  </p>
                  <p className="mt-1 text-sm text-slate-500">
                    Venue: {entry.venue || "Not specified"}
                    {!isExam && entry.lecturer
                      ? ` · Lecturer: ${entry.lecturer}`
                      : ""}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-[#29258F]">
                      {entry.displayStatus}
                    </span>
                    {entry.statusNote && (
                      <span className="text-xs text-slate-500">
                        {entry.statusNote}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 gap-2">
                  <button
                    type="button"
                    onClick={() => startEdit(entry)}
                    className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(entry)}
                    disabled={deletingId === entry.id}
                    className="rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                  >
                    {deletingId === entry.id ? "Deleting..." : "Delete"}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
