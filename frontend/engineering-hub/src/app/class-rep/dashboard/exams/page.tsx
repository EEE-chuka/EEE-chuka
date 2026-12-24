"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Edit3,
  FileText,
  GraduationCap,
  MapPin,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from "lucide-react";

import DashboardShell from "@/components/dashboard/dashboard-shell";
import { useClassRep } from "@/components/class-rep/class-rep-provider";

type ExamType = "CAT" | "END_SEMESTER" | "SUPPLEMENTARY";
type ExamStatus = "SCHEDULED" | "CANCELLED" | "BOUNCED" | "RESCHEDULED";

type Unit = {
  id: string;
  code: string;
  name: string;
  classListId?: string;
};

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

type FormValues = {
  unitId: string;
  examType: ExamType;
  examDate: string;
  startTime: string;
  endTime: string;
  venue: string;
  status: ExamStatus;
  statusNote: string;
};

const EMPTY_FORM: FormValues = {
  unitId: "",
  examType: "END_SEMESTER",
  examDate: "",
  startTime: "09:00",
  endTime: "11:00",
  venue: "",
  status: "SCHEDULED",
  statusNote: "",
};

const EXAM_TYPES: { value: ExamType; label: string }[] = [
  { value: "CAT", label: "CAT" },
  { value: "END_SEMESTER", label: "End semester" },
  { value: "SUPPLEMENTARY", label: "Supplementary" },
];

const STATUS_OPTIONS: { value: ExamStatus; label: string }[] = [
  { value: "SCHEDULED", label: "Scheduled" },
  { value: "RESCHEDULED", label: "Rescheduled" },
  { value: "CANCELLED", label: "Cancelled" },
  { value: "BOUNCED", label: "Bounced" },
];

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-KE", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}

function toDateInput(value: string) {
  const date = new Date(value);

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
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
  return EXAM_TYPES.find((item) => item.value === type)?.label ?? type;
}

function statusLabel(status: string) {
  return status.charAt(0) + status.slice(1).toLowerCase();
}

function statusClass(status: string) {
  switch (status) {
    case "ONGOING":
      return "border-green-100 bg-green-50 text-green-700";
    case "COMPLETED":
      return "border-slate-200 bg-slate-100 text-slate-600";
    case "CANCELLED":
      return "border-rose-100 bg-rose-50 text-rose-700";
    case "BOUNCED":
      return "border-orange-100 bg-orange-50 text-orange-700";
    case "RESCHEDULED":
      return "border-purple-100 bg-purple-50 text-purple-700";
    default:
      return "border-blue-100 bg-blue-50 text-blue-700";
  }
}

function getDisplayStatus(entry: ExamEntry) {
  if (entry.displayStatus) return entry.displayStatus;

  if (entry.status !== "SCHEDULED") {
    return entry.status;
  }

  const examDate = new Date(entry.examDate);
  const now = new Date();

  const [startHours, startMinutes] = entry.startTime.split(":").map(Number);
  const [endHours, endMinutes] = entry.endTime.split(":").map(Number);

  const start = new Date(examDate);
  start.setHours(startHours, startMinutes, 0, 0);

  const end = new Date(examDate);
  end.setHours(endHours, endMinutes, 0, 0);

  if (now < start) return "UPCOMING";
  if (now >= start && now <= end) return "ONGOING";
  return "COMPLETED";
}

function ExamFormModal({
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
  initialValues: FormValues;
  submitting: boolean;
  error: string;
  onClose: () => void;
  onSubmit: (values: FormValues) => void;
}) {
  // The parent keys this modal by the selected exam, so initial values are
  // applied once when the modal opens or the selected exam changes.
  const [values, setValues] = useState<FormValues>(() => initialValues);

  function update<K extends keyof FormValues>(
    key: K,
    value: FormValues[K]
  ) {
    setValues((current) => ({
      ...current,
      [key]: value,
    }));
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (values.startTime >= values.endTime) return;

    onSubmit(values);
  }

  const fieldClass =
    "mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-[#8C79C8] focus:ring-2 focus:ring-[#292469]/10";

  const labelClass = "text-xs font-bold text-slate-600";

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-3 backdrop-blur-sm">
      <section className="my-auto w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-start justify-between border-b border-slate-100 p-5 sm:p-6">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#9274D5]">
              EXAMINATION SCHEDULING
            </p>

            <h3 className="mt-1 text-lg font-extrabold text-[#292469]">
              {mode === "create" ? "Add examination" : "Edit examination"}
            </h3>

            <p className="mt-1 text-xs text-slate-500">
              Enter the examination details for your class.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close"
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5 sm:p-6">
          {error && (
            <div className="flex gap-2 rounded-xl border border-rose-100 bg-rose-50 p-3 text-xs text-rose-700">
              <AlertCircle size={16} className="shrink-0" />
              {error}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <label className={labelClass}>
              Unit
              <select
                required
                value={values.unitId}
                onChange={(event) => update("unitId", event.target.value)}
                className={fieldClass}
              >
                <option value="">Select unit</option>

                {units.map((unit) => (
                  <option key={unit.id} value={unit.id}>
                    {unit.code} — {unit.name}
                  </option>
                ))}
              </select>
            </label>

            <label className={labelClass}>
              Examination type
              <select
                required
                value={values.examType}
                onChange={(event) =>
                  update("examType", event.target.value as ExamType)
                }
                className={fieldClass}
              >
                {EXAM_TYPES.map((type) => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </select>
            </label>

            <label className={labelClass}>
              Examination date
              <input
                required
                type="date"
                value={values.examDate}
                onChange={(event) => update("examDate", event.target.value)}
                className={fieldClass}
              />
            </label>

            <label className={labelClass}>
              Venue
              <input
                required
                maxLength={200}
                value={values.venue}
                onChange={(event) => update("venue", event.target.value)}
                placeholder="e.g. Engineering Examination Hall"
                className={fieldClass}
              />
            </label>

            <label className={labelClass}>
              Start time
              <input
                required
                type="time"
                value={values.startTime}
                onChange={(event) => update("startTime", event.target.value)}
                className={fieldClass}
              />
            </label>

            <label className={labelClass}>
              End time
              <input
                required
                type="time"
                value={values.endTime}
                onChange={(event) => update("endTime", event.target.value)}
                className={fieldClass}
              />
            </label>

            {mode === "edit" && (
              <>
                <label className={labelClass}>
                  Status
                  <select
                    value={values.status}
                    onChange={(event) =>
                      update("status", event.target.value as ExamStatus)
                    }
                    className={fieldClass}
                  >
                    {STATUS_OPTIONS.map((status) => (
                      <option key={status.value} value={status.value}>
                        {status.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className={labelClass}>
                  Status note (optional)
                  <input
                    maxLength={500}
                    value={values.statusNote}
                    onChange={(event) =>
                      update("statusNote", event.target.value)
                    }
                    placeholder="Explain a cancellation or reschedule"
                    className={fieldClass}
                  />
                </label>
              </>
            )}
          </div>

          {values.startTime >= values.endTime && (
            <p className="text-xs text-rose-600">
              End time must be later than start time.
            </p>
          )}

          <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="h-10 rounded-xl border border-slate-200 px-4 text-xs font-bold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={
                submitting ||
                !units.length ||
                values.startTime >= values.endTime
              }
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#292469] px-5 text-xs font-bold text-white hover:bg-[#38318A] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? (
                <RefreshCw size={14} className="animate-spin" />
              ) : (
                <CheckCircle2 size={14} />
              )}

              {submitting
                ? "Saving..."
                : mode === "create"
                  ? "Create examination"
                  : "Save changes"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

export default function ClassRepExamsPage() {
  const router = useRouter();

  const {
    classData,
    isLoading: classLoading,
    error: classError,
  } = useClassRep();

  const [units, setUnits] = useState<Unit[]>([]);
  const [entries, setEntries] = useState<ExamEntry[]>([]);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<"ALL" | ExamType>("ALL");

  const [formMode, setFormMode] = useState<"create" | "edit" | null>(null);
  const [selectedEntry, setSelectedEntry] = useState<ExamEntry | null>(null);
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<ExamEntry | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const loadData = useCallback(
    async (signal?: AbortSignal, showLoading = true) => {
      if (!classData?.id) return;

      try {
        if (showLoading) setLoading(true);

        setLoadError("");

        const classId = encodeURIComponent(classData.id);

        const [unitsResponse, examsResponse] = await Promise.all([
          fetch(`/api/units/class/${classId}`, {
            cache: "no-store",
            signal,
          }),
          fetch(`/api/timetable/exams/class/${classId}`, {
            cache: "no-store",
            signal,
          }),
        ]);

        const [unitsResult, examsResult] = await Promise.all([
          unitsResponse.json() as Promise<ApiResponse<Unit[]>>,
          examsResponse.json() as Promise<ApiResponse<ExamEntry[]>>,
        ]);

        if (signal?.aborted) return;

        if (
          unitsResponse.status === 401 ||
          examsResponse.status === 401
        ) {
          router.replace("/login");
          return;
        }

        if (
          unitsResponse.status === 403 ||
          examsResponse.status === 403
        ) {
          throw new Error(
            "You do not have permission to access the class units or examination timetable."
          );
        }

        if (!unitsResponse.ok || !unitsResult.success) {
          throw new Error(
            unitsResult.message || "Unable to load class units."
          );
        }

        if (!examsResponse.ok || !examsResult.success) {
          throw new Error(
            examsResult.message || "Unable to load the exam timetable."
          );
        }

        setUnits(Array.isArray(unitsResult.data) ? unitsResult.data : []);
        setEntries(Array.isArray(examsResult.data) ? examsResult.data : []);
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return;

        setLoadError(
          error instanceof Error
            ? error.message
            : "Unable to load the exam timetable."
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
    if (classLoading || classError || !classData?.id) return;

    const controller = new AbortController();

    // The loader updates React state after its asynchronous requests settle.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadData(controller.signal);

    return () => controller.abort();
  }, [classLoading, classError, classData, loadData]);

  const displayLoadError = classError || loadError;
  const isPageLoading =
    classLoading || (loading && Boolean(classData?.id) && !classError);

  const filteredEntries = useMemo(() => {
    const query = search.trim().toLowerCase();

    return [...entries]
      .filter(
        (entry) =>
          typeFilter === "ALL" || entry.examType === typeFilter
      )
      .filter((entry) => {
        if (!query) return true;

        const searchable = [
          entry.unit?.code ?? "",
          entry.unit?.name ?? "",
          entry.venue,
          examTypeLabel(entry.examType),
        ];

        return searchable.some((value) =>
          value.toLowerCase().includes(query)
        );
      })
      .sort(
        (a, b) =>
          new Date(a.examDate).getTime() -
          new Date(b.examDate).getTime() ||
          a.startTime.localeCompare(b.startTime)
      );
  }, [entries, search, typeFilter]);

  const stats = useMemo(
    () => ({
      total: entries.length,
      cats: entries.filter((entry) => entry.examType === "CAT").length,
      endSemester: entries.filter(
        (entry) => entry.examType === "END_SEMESTER"
      ).length,
      supplementary: entries.filter(
        (entry) => entry.examType === "SUPPLEMENTARY"
      ).length,
    }),
    [entries]
  );

  function openCreate() {
    setSelectedEntry(null);
    setFormError("");
    setFormMode("create");
  }

  function openEdit(entry: ExamEntry) {
    setSelectedEntry(entry);
    setFormError("");
    setFormMode("edit");
  }

  function closeForm() {
    if (submitting) return;

    setFormMode(null);
    setSelectedEntry(null);
    setFormError("");
  }

  async function saveEntry(values: FormValues) {
    if (!classData?.id) {
      setFormError("Your class information is unavailable. Refresh and try again.");
      return;
    }

    if (formMode === "edit" && !selectedEntry) return;

    try {
      setSubmitting(true);
      setFormError("");

      const editing = formMode === "edit" ? selectedEntry : null;

      const url = editing
        ? `/api/timetable/exams/${encodeURIComponent(editing.id)}`
        : "/api/timetable/exams";

      const method = editing ? "PATCH" : "POST";

      const body = {
        ...(editing ? {} : { classListId: classData.id }),
        unitId: values.unitId,
        examType: values.examType,
        examDate: new Date(
          `${values.examDate}T00:00:00.000Z`
        ).toISOString(),
        startTime: values.startTime,
        endTime: values.endTime,
        venue: values.venue.trim(),
        ...(editing
          ? {
            status: values.status,
            statusNote: values.statusNote.trim(),
          }
          : {}),
      };

      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });

      const result = (await response.json()) as ApiResponse<ExamEntry>;

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to save the examination."
        );
      }

      setFormMode(null);
      setSelectedEntry(null);

      await loadData(undefined, false);

      setSuccess(
        editing
          ? "Examination updated successfully."
          : "Examination added successfully."
      );
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : "Unable to save the examination."
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function deleteEntry() {
    if (!deleteTarget) return;

    try {
      setDeleting(true);
      setDeleteError("");

      const response = await fetch(
        `/api/timetable/exams/${encodeURIComponent(deleteTarget.id)}`,
        { method: "DELETE" }
      );

      const result = (await response.json()) as ApiResponse<null>;

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to delete the examination."
        );
      }

      setDeleteTarget(null);

      await loadData(undefined, false);

      setSuccess("Examination deleted successfully.");
    } catch (error) {
      setDeleteError(
        error instanceof Error
          ? error.message
          : "Unable to delete the examination."
      );
    } finally {
      setDeleting(false);
    }
  }

  const initialValues: FormValues = selectedEntry
    ? {
      unitId: selectedEntry.unitId,
      examType: selectedEntry.examType,
      examDate: toDateInput(selectedEntry.examDate),
      startTime: selectedEntry.startTime,
      endTime: selectedEntry.endTime,
      venue: selectedEntry.venue,
      status: selectedEntry.status,
      statusNote: selectedEntry.statusNote ?? "",
    }
    : EMPTY_FORM;

  return (
    <DashboardShell
      role="CLASS_REP"
      title="Exam Timetable"
      description="Schedule and manage examinations for your class"
      userName="Class Representative"
    >
      {isPageLoading ? (
        <div
          className="mx-auto max-w-[1400px] space-y-5"
          aria-busy="true"
        >
          <div className="h-8 w-64 animate-pulse rounded bg-slate-200" />
          <div className="h-28 animate-pulse rounded-2xl bg-[#292469]/10" />

          <div className="grid gap-3 sm:grid-cols-4">
            {[1, 2, 3, 4].map((number) => (
              <div
                key={number}
                className="h-24 animate-pulse rounded-2xl bg-slate-100"
              />
            ))}
          </div>

          <div className="h-64 animate-pulse rounded-2xl bg-slate-100" />
        </div>
      ) : (
        <div className="mx-auto max-w-[1400px] space-y-5">
          <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#9274D5]">
                CLASS REPRESENTATIVE PORTAL / ACADEMICS
              </p>

              <h2 className="mt-2 text-xl font-extrabold tracking-tight text-[#292469] sm:text-2xl">
                Exam timetable
              </h2>

              <p className="mt-1 max-w-2xl text-xs leading-5 text-slate-500 sm:text-sm">
                Create, update and manage CAT, end-semester and supplementary
                examinations for your class.
              </p>
            </div>

            <button
              type="button"
              onClick={openCreate}
              disabled={!classData || units.length === 0}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#292469] px-4 text-sm font-bold text-white shadow-sm transition hover:bg-[#38318A] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Plus size={17} />
              Add examination
            </button>
          </section>

          {displayLoadError && (
            <section className="flex flex-col gap-3 rounded-2xl border border-rose-100 bg-rose-50 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <AlertCircle
                  size={19}
                  className="mt-0.5 shrink-0 text-rose-600"
                />

                <div>
                  <p className="text-xs font-bold text-rose-800">
                    Unable to load exam timetable
                  </p>

                  <p className="mt-1 text-xs text-rose-700">
                    {displayLoadError}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => void loadData()}
                className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-rose-200 bg-white px-3 text-xs font-bold text-rose-700 hover:bg-rose-100"
              >
                <RefreshCw size={14} />
                Retry
              </button>
            </section>
          )}

          {success && (
            <section className="flex items-center justify-between gap-3 rounded-xl border border-green-100 bg-green-50 px-4 py-3">
              <div className="flex items-center gap-2">
                <CheckCircle2 size={17} className="text-green-600" />
                <p className="text-xs font-semibold text-green-700">
                  {success}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSuccess("")}
                aria-label="Dismiss message"
                className="text-green-600"
              >
                <X size={16} />
              </button>
            </section>
          )}

          {classData && (
            <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#292469] via-[#40358B] to-[#7256B7] p-4 text-white shadow-md sm:p-5">
              <div className="pointer-events-none absolute -right-8 -top-12 h-36 w-36 rounded-full border-[18px] border-white/5" />

              <div className="relative">
                <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-white/60">
                  CLASS ACADEMIC RECORD
                </p>

                <h3 className="mt-1.5 text-base font-bold sm:text-lg">
                  {classData.programme?.name ?? "Your programme"}
                </h3>

                <p className="mt-1 text-[10px] text-white/70">
                  {classData.programme?.code ?? ""} · Year{" "}
                  {classData.yearOfStudy} · Semester {classData.semester}
                </p>

                <p className="mt-2 text-[10px] text-white/60">
                  {classData.academicYear?.name ?? "Academic year"}
                </p>
              </div>
            </section>
          )}

          <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              {
                label: "Total examinations",
                value: stats.total,
                icon: CalendarDays,
              },
              {
                label: "CATs",
                value: stats.cats,
                icon: FileText,
              },
              {
                label: "End semester",
                value: stats.endSemester,
                icon: GraduationCap,
              },
              {
                label: "Supplementary",
                value: stats.supplementary,
                icon: RefreshCw,
              },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-2xl border border-[#EDE9F4] bg-white p-4 shadow-sm"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[10px] font-semibold text-slate-500">
                    {item.label}
                  </p>

                  <item.icon size={16} className="text-[#9274D5]" />
                </div>

                <p className="mt-3 text-2xl font-extrabold text-[#292469]">
                  {item.value}
                </p>
              </div>
            ))}
          </section>

          <section className="overflow-hidden rounded-2xl border border-[#EDE9F4] bg-white shadow-sm">
            <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:p-5">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <h3 className="text-sm font-extrabold text-[#292469]">
                    Scheduled examinations
                  </h3>

                  <p className="mt-1 text-[10px] text-slate-400">
                    {filteredEntries.length} of {entries.length} examinations
                  </p>
                </div>

                <div className="flex flex-col gap-2 sm:flex-row">
                  <div className="relative">
                    <Search
                      size={15}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />

                    <input
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      placeholder="Search unit or venue"
                      className="h-10 w-full rounded-xl border border-slate-200 pl-9 pr-3 text-xs outline-none focus:border-[#8C79C8] sm:w-56"
                    />
                  </div>

                  <select
                    value={typeFilter}
                    onChange={(event) =>
                      setTypeFilter(event.target.value as "ALL" | ExamType)
                    }
                    className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 outline-none focus:border-[#8C79C8]"
                  >
                    <option value="ALL">All exam types</option>

                    {EXAM_TYPES.map((type) => (
                      <option key={type.value} value={type.value}>
                        {type.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {units.length === 0 && !loadError && (
              <div className="p-8 text-center">
                <p className="text-sm font-bold text-[#292469]">
                  No class units found
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  Add or assign units before scheduling examinations.
                </p>
              </div>
            )}

            {units.length > 0 && filteredEntries.length === 0 && (
              <div className="p-10 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F0EAFE] text-[#7956BA]">
                  <CalendarDays size={22} />
                </div>

                <p className="mt-3 text-sm font-bold text-[#292469]">
                  No examinations found
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  Add an examination or adjust your search filters.
                </p>

                <button
                  type="button"
                  onClick={openCreate}
                  className="mt-4 inline-flex h-9 items-center gap-2 rounded-lg bg-[#292469] px-3 text-xs font-bold text-white"
                >
                  <Plus size={14} />
                  Add examination
                </button>
              </div>
            )}

            {filteredEntries.length > 0 && (
              <div className="divide-y divide-slate-100">
                {filteredEntries.map((entry) => {
                  const displayStatus = getDisplayStatus(entry);

                  return (
                    <article
                      key={entry.id}
                      className="flex flex-col gap-4 p-4 transition hover:bg-[#FCFBFE] sm:flex-row sm:items-center sm:justify-between sm:p-5"
                    >
                      <div className="flex min-w-0 gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#F0EAFE] text-[#7956BA]">
                          <FileText size={19} />
                        </div>

                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h4 className="text-sm font-extrabold text-[#292469]">
                              {entry.unit?.code ?? "Unknown unit"}
                            </h4>

                            <span className="rounded-full bg-[#F0EAFE] px-2.5 py-1 text-[9px] font-bold text-[#7956BA]">
                              {examTypeLabel(entry.examType)}
                            </span>

                            <span
                              className={`rounded-full border px-2.5 py-1 text-[9px] font-bold ${statusClass(displayStatus)}`}
                            >
                              {statusLabel(displayStatus)}
                            </span>
                          </div>

                          <p className="mt-1 truncate text-xs text-slate-500">
                            {entry.unit?.name ?? ""}
                          </p>

                          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-slate-500">
                            <span className="inline-flex items-center gap-1">
                              <CalendarDays size={12} />
                              {formatDate(entry.examDate)}
                            </span>

                            <span className="inline-flex items-center gap-1">
                              <Clock3 size={12} />
                              {formatTime(entry.startTime)} –{" "}
                              {formatTime(entry.endTime)}
                            </span>

                            <span className="inline-flex items-center gap-1">
                              <MapPin size={12} />
                              {entry.venue}
                            </span>
                          </div>

                          {entry.statusNote && (
                            <p className="mt-2 text-[10px] text-purple-700">
                              Note: {entry.statusNote}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2 sm:pl-3">
                        <button
                          type="button"
                          onClick={() => openEdit(entry)}
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-[10px] font-bold text-slate-600 hover:border-[#B7A9DC] hover:bg-[#F8F6FC] hover:text-[#292469]"
                        >
                          <Edit3 size={13} />
                          Edit
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setDeleteTarget(entry);
                            setDeleteError("");
                          }}
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-rose-100 px-3 text-[10px] font-bold text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 size={13} />
                          Delete
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {formMode && (
        <ExamFormModal
          key={selectedEntry?.id ?? "create"}
          mode={formMode}
          units={units}
          initialValues={initialValues}
          submitting={submitting}
          error={formError}
          onClose={closeForm}
          onSubmit={(values) => void saveEntry(values)}
        />
      )}

      {deleteTarget && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-sm">
          <section className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
              <Trash2 size={20} />
            </div>

            <h3 className="mt-3 text-sm font-extrabold text-[#292469]">
              Delete examination?
            </h3>

            <p className="mt-1 text-xs leading-5 text-slate-500">
              This will permanently remove the{" "}
              {examTypeLabel(deleteTarget.examType).toLowerCase()} for{" "}
              {deleteTarget.unit?.code ?? "this unit"} from your class timetable.
            </p>

            {deleteError && (
              <p className="mt-3 rounded-lg bg-rose-50 p-3 text-xs text-rose-700">
                {deleteError}
              </p>
            )}

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="h-9 rounded-lg border border-slate-200 px-3 text-xs font-bold text-slate-600"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={deleting}
                onClick={() => void deleteEntry()}
                className="inline-flex h-9 items-center gap-2 rounded-lg bg-rose-600 px-3 text-xs font-bold text-white disabled:opacity-50"
              >
                {deleting && (
                  <RefreshCw size={13} className="animate-spin" />
                )}

                {deleting ? "Deleting..." : "Delete examination"}
              </button>
            </div>
          </section>
        </div>
      )}
    </DashboardShell>
  );
}