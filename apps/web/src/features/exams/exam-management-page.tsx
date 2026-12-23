
"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/features/auth/auth-context";
import { getMyClass } from "@/features/class-rep/api";
import { getClassUnits, type Unit } from "@/features/units/api";
import {
  createExamEntry,
  deleteExamEntry,
  getClassExamTimetable,
  updateExamEntry,
} from "./api";
import type {
  CreateExamEntryInput,
  ExamEntry,
  ExamEntryStatus,
  ExamType,
} from "./types";

interface ExamForm {
  unitId: string;
  examType: ExamType;
  examDate: string;
  startTime: string;
  endTime: string;
  venue: string;
  status: ExamEntryStatus;
  statusNote: string;
}

const EMPTY_FORM: ExamForm = {
  unitId: "",
  examType: "CAT",
  examDate: "",
  startTime: "",
  endTime: "",
  venue: "",
  status: "SCHEDULED",
  statusNote: "",
};

const EXAM_TYPES: { value: ExamType; label: string }[] = [
  { value: "CAT", label: "CAT" },
  { value: "END_SEMESTER", label: "End Semester" },
  { value: "SUPPLEMENTARY", label: "Supplementary" },
];

const EXAM_STATUSES: { value: ExamEntryStatus; label: string }[] = [
  { value: "SCHEDULED", label: "Scheduled" },
  { value: "CANCELLED", label: "Cancelled" },
  { value: "BOUNCED", label: "Bounced" },
  { value: "RESCHEDULED", label: "Rescheduled" },
];

export default function ExamManagementPage() {
  const router = useRouter();
  const { user, loading: authLoading, isAuthenticated } = useAuth();

  const hasAccess =
    user?.organizationRoles?.includes("CLASS_REP") ||
    user?.platformRole === "SUPER_ADMIN";

  const [classListId, setClassListId] = useState("");
  const [units, setUnits] = useState<Unit[]>([]);
  const [exams, setExams] = useState<ExamEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<ExamForm>(EMPTY_FORM);

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [reloadKey, setReloadKey] = useState(0);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      let assignedClassId = classListId;

      if (!assignedClassId) {
        const assignedClass = await getMyClass();

        if (!assignedClass?.id) {
          router.replace("/academics/class-register");
          return;
        }

        assignedClassId = assignedClass.id;
        setClassListId(assignedClassId);
      }

      const [classUnits, classExams] = await Promise.all([
        getClassUnits(assignedClassId),
        getClassExamTimetable(assignedClassId),
      ]);

      setUnits(classUnits);
      setExams(classExams);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load your class examination data.",
      );
    } finally {
      setLoading(false);
    }
  }, [classListId, router]);

  useEffect(() => {
    if (authLoading) return;

    if (!isAuthenticated || !user) {
      router.replace("/auth/student/login");
      return;
    }

    if (!hasAccess) {
      router.replace("/academics");
      return;
    }

    void loadData();
  }, [
    authLoading,
    isAuthenticated,
    user,
    hasAccess,
    loadData,
    reloadKey,
    router,
  ]);

  const today = new Date().toISOString().slice(0, 10);

  const upcomingCount = exams.filter(
    (exam) =>
      exam.examDate >= today &&
      exam.status !== "CANCELLED",
  ).length;

  const scheduledCount = exams.filter(
    (exam) => exam.status === "SCHEDULED",
  ).length;

  const cancelledCount = exams.filter(
    (exam) => exam.status === "CANCELLED",
  ).length;

  const filteredExams = useMemo(() => {
    const query = search.trim().toLowerCase();

    return [...exams]
      .filter((exam) => {
        const matchesSearch =
          !query ||
          exam.unit?.code?.toLowerCase().includes(query) ||
          exam.unit?.name?.toLowerCase().includes(query) ||
          exam.venue.toLowerCase().includes(query);

        const matchesType =
          typeFilter === "all" || exam.examType === typeFilter;

        const matchesStatus =
          statusFilter === "all" || exam.status === statusFilter;

        return matchesSearch && matchesType && matchesStatus;
      })
      .sort((a, b) => {
        const dateComparison = a.examDate.localeCompare(b.examDate);
        return dateComparison || a.startTime.localeCompare(b.startTime);
      });
  }, [exams, search, typeFilter, statusFilter]);

  function startCreate() {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      unitId: units[0]?.id ?? "",
    });
    setError("");
    setMessage("");
    setShowForm(true);
  }

  function startEdit(exam: ExamEntry) {
    setEditingId(exam.id);
    setForm({
      unitId: exam.unitId,
      examType: exam.examType ?? "CAT",
      examDate: exam.examDate.slice(0, 10),
      startTime: exam.startTime,
      endTime: exam.endTime,
      venue: exam.venue,
      status: exam.status,
      statusNote: exam.statusNote ?? "",
    });
    setError("");
    setMessage("");
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setForm(EMPTY_FORM);
  }

  function updateForm<K extends keyof ExamForm>(key: K, value: ExamForm[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!classListId) {
      setError("Your assigned class has not loaded.");
      return;
    }

    if (!form.unitId || !form.examDate || !form.startTime ||
        !form.endTime || !form.venue.trim()) {
      setError("Complete all required examination details.");
      return;
    }

    if (form.endTime <= form.startTime) {
      setError("The examination end time must be later than its start time.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setMessage("");

      if (editingId) {
        await updateExamEntry(editingId, {
          unitId: form.unitId,
          examType: form.examType,
          examDate: form.examDate,
          startTime: form.startTime,
          endTime: form.endTime,
          venue: form.venue.trim(),
          status: form.status,
          statusNote: form.statusNote.trim() || undefined,
        });

        setMessage("Examination updated successfully.");
      } else {
        const input: CreateExamEntryInput = {
          classListId,
          unitId: form.unitId,
          examType: form.examType,
          examDate: form.examDate,
          startTime: form.startTime,
          endTime: form.endTime,
          venue: form.venue.trim(),
        };

        await createExamEntry(input);
        setMessage("Examination scheduled successfully.");
      }

      closeForm();
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to save the examination.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(exam: ExamEntry) {
    const confirmed = window.confirm(
      `Delete the ${exam.unit?.code ?? "unit"} examination scheduled for ${formatDate(exam.examDate)}? This cannot be undone.`,
    );

    if (!confirmed) return;

    try {
      setDeletingId(exam.id);
      setError("");
      setMessage("");

      await deleteExamEntry(exam.id);
      setExams((current) => current.filter((item) => item.id !== exam.id));
      setMessage("Examination deleted successfully.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to delete the examination.",
      );
    } finally {
      setDeletingId(null);
    }
  }

  if (authLoading || loading) {
    return (
      <div className="flex min-h-[45vh] items-center justify-center">
        <div className="text-center">
          <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-indigo-100 border-t-[#29258F]" />
          <p className="mt-4 text-sm text-slate-500">
            Loading examination management...
          </p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !hasAccess) return null;

  return (
    <main className="space-y-7">
      <section className="rounded-2xl bg-gradient-to-br from-[#29258F] via-[#4544B6] to-[#6C7EEA] p-6 text-white shadow-sm sm:p-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-200">
              Class management
            </p>
            <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
              Exam Management
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-indigo-100">
              Schedule, update and manage examinations for your assigned class.
            </p>
          </div>

          <button
            type="button"
            onClick={startCreate}
            disabled={units.length === 0}
            className="rounded-xl bg-white px-5 py-3 text-sm font-bold text-[#29258F] shadow-sm transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            + Schedule examination
          </button>
        </div>
      </section>

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {message && (
        <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {message}
        </div>
      )}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard label="Total examinations" value={exams.length} detail="All examinations in your class" />
        <SummaryCard label="Scheduled" value={scheduledCount} detail="Currently scheduled" />
        <SummaryCard label="Upcoming" value={upcomingCount} detail="Today and future examinations" />
        <SummaryCard label="Cancelled" value={cancelledCount} detail="Cancelled examinations" />
      </section>

      {showForm && (
        <section className="rounded-2xl border border-indigo-100 bg-white p-6 shadow-sm sm:p-7">
          <div className="mb-6 flex items-start justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-[#172033]">
                {editingId ? "Edit examination" : "Schedule an examination"}
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Enter the examination details below.
              </p>
            </div>
            <button type="button" onClick={closeForm} className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-500 hover:bg-slate-100">
              Close
            </button>
          </div>

          <form onSubmit={(event) => void handleSubmit(event)} className="space-y-5">
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              <FormField label="Unit">
                <select required value={form.unitId} onChange={(e) => updateForm("unitId", e.target.value)} className={fieldClass}>
                  <option value="">Select a unit</option>
                  {units.map((unit) => (
                    <option key={unit.id} value={unit.id}>
                      {unit.code} — {unit.name}
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField label="Examination type">
                <select required value={form.examType} onChange={(e) => updateForm("examType", e.target.value as ExamType)} className={fieldClass}>
                  {EXAM_TYPES.map((type) => (
                    <option key={type.value} value={type.value}>{type.label}</option>
                  ))}
                </select>
              </FormField>

              <FormField label="Examination date">
                <input required type="date" value={form.examDate} onChange={(e) => updateForm("examDate", e.target.value)} className={fieldClass} />
              </FormField>

              <FormField label="Start time">
                <input required type="time" value={form.startTime} onChange={(e) => updateForm("startTime", e.target.value)} className={fieldClass} />
              </FormField>

              <FormField label="End time">
                <input required type="time" value={form.endTime} onChange={(e) => updateForm("endTime", e.target.value)} className={fieldClass} />
              </FormField>

              <FormField label="Venue">
                <input required maxLength={120} value={form.venue} onChange={(e) => updateForm("venue", e.target.value)} placeholder="e.g. Engineering Hall 1" className={fieldClass} />
              </FormField>

              {editingId && (
                <>
                  <FormField label="Examination status">
                    <select value={form.status} onChange={(e) => updateForm("status", e.target.value as ExamEntryStatus)} className={fieldClass}>
                      {EXAM_STATUSES.map((status) => (
                        <option key={status.value} value={status.value}>{status.label}</option>
                      ))}
                    </select>
                  </FormField>

                  <div className="sm:col-span-2">
                    <FormField label="Status note (optional)">
                      <input maxLength={500} value={form.statusNote} onChange={(e) => updateForm("statusNote", e.target.value)} placeholder="Explain a cancellation, reschedule or other update..." className={fieldClass} />
                    </FormField>
                  </div>
                </>
              )}
            </div>

            <div className="flex flex-wrap gap-3 border-t border-slate-100 pt-5">
              <button type="submit" disabled={saving} className="rounded-xl bg-[#29258F] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#201d72] disabled:opacity-60">
                {saving ? "Saving..." : editingId ? "Save changes" : "Schedule examination"}
              </button>
              <button type="button" onClick={closeForm} disabled={saving} className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-60">
                Cancel
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="grid gap-4 border-b border-slate-100 p-5 md:grid-cols-[1fr_190px_190px] md:p-6">
          <div>
            <h2 className="text-lg font-bold text-[#172033]">Class examinations</h2>
            <p className="mt-1 text-sm text-slate-500">
              Search, filter and manage your class examination timetable.
            </p>
            <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search unit, code or venue..." className={`${fieldClass} mt-3`} />
          </div>

          <FormField label="Exam type">
            <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className={fieldClass}>
              <option value="all">All types</option>
              {EXAM_TYPES.map((type) => <option key={type.value} value={type.value}>{type.label}</option>)}
            </select>
          </FormField>

          <FormField label="Status">
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className={fieldClass}>
              <option value="all">All statuses</option>
              {EXAM_STATUSES.map((status) => <option key={status.value} value={status.value}>{status.label}</option>)}
            </select>
          </FormField>
        </div>

        {units.length === 0 ? (
          <div className="p-10 text-center">
            <h3 className="font-bold text-slate-800">No class units available</h3>
            <p className="mt-2 text-sm text-slate-500">
              Add your class units before scheduling examinations.
            </p>
            <button type="button" onClick={() => router.push("/class-rep/units")} className="mt-4 rounded-xl bg-[#29258F] px-5 py-2.5 text-sm font-bold text-white">
              Manage units
            </button>
          </div>
        ) : filteredExams.length === 0 ? (
          <div className="p-10 text-center">
            <h3 className="font-bold text-slate-800">
              {exams.length === 0 ? "No examinations scheduled yet" : "No matching examinations"}
            </h3>
            <p className="mt-2 text-sm text-slate-500">
              {exams.length === 0 ? "Schedule your first examination to populate the class timetable." : "Try changing your search or filters."}
            </p>
            {exams.length === 0 && (
              <button type="button" onClick={startCreate} className="mt-4 rounded-xl bg-[#29258F] px-5 py-2.5 text-sm font-bold text-white">
                Schedule examination
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredExams.map((exam) => (
              <article key={exam.id} className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-bold text-[#29258F]">
                      {exam.unit?.code ?? "Unit"}
                    </span>
                    <ExamTypeBadge type={exam.examType} />
                    <StatusBadge status={exam.status} />
                  </div>
                  <h3 className="mt-3 font-bold text-slate-900">{exam.unit?.name ?? "Examination"}</h3>
                  <p className="mt-1 text-sm text-slate-500">
                    {formatDate(exam.examDate)} · {exam.startTime}–{exam.endTime} · {exam.venue}
                  </p>
                  {exam.statusNote && <p className="mt-2 text-sm text-slate-600">{exam.statusNote}</p>}
                </div>

                <div className="flex shrink-0 gap-2">
                  <button type="button" onClick={() => startEdit(exam)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                    Edit
                  </button>
                  <button type="button" onClick={() => void handleDelete(exam)} disabled={deletingId === exam.id} className="rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50">
                    {deletingId === exam.id ? "Deleting..." : "Delete"}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}

        <div className="flex flex-col gap-3 border-t border-slate-100 bg-slate-50/70 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p className="text-xs text-slate-500">
            {filteredExams.length} of {exams.length} examinations
          </p>
          <button type="button" onClick={() => setReloadKey((value) => value + 1)} className="self-start rounded-lg px-3 py-2 text-xs font-bold text-[#29258F] hover:bg-indigo-50 sm:self-auto">
            Refresh examinations
          </button>
        </div>
      </section>
    </main>
  );
}

const fieldClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-[#29258F] focus:ring-4 focus:ring-indigo-100";

function FormField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block text-sm font-semibold text-slate-700">
      {label}
      <div className="mt-2">{children}</div>
    </label>
  );
}

function SummaryCard({ label, value, detail }: { label: string; value: number; detail: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-sm font-medium text-slate-500">{label}</p>
      <p className="mt-3 text-3xl font-bold text-[#29258F]">{value}</p>
      <p className="mt-1 text-xs text-slate-500">{detail}</p>
    </div>
  );
}

function ExamTypeBadge({ type }: { type?: ExamType }) {
  const labels: Record<ExamType, string> = {
    CAT: "CAT",
    END_SEMESTER: "End Semester",
    SUPPLEMENTARY: "Supplementary",
  };

  return (
    <span className="rounded-full bg-sky-50 px-2.5 py-1 text-xs font-bold text-sky-700">
      {type ? labels[type] : "Exam type pending"}
    </span>
  );
}

function StatusBadge({ status }: { status: ExamEntryStatus }) {
  const styles: Record<ExamEntryStatus, string> = {
    SCHEDULED: "bg-emerald-50 text-emerald-700",
    CANCELLED: "bg-red-50 text-red-700",
    BOUNCED: "bg-amber-50 text-amber-700",
    RESCHEDULED: "bg-violet-50 text-violet-700",
  };

  const label = status.charAt(0) + status.slice(1).toLowerCase();

  return <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${styles[status]}`}>{label}</span>;
}

function formatDate(date: string) {
  return new Intl.DateTimeFormat("en-KE", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(date));
}
