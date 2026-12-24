
"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Edit3,
  GraduationCap,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from "lucide-react";

import DashboardShell from "@/components/dashboard/dashboard-shell";
import { useClassRep } from "@/components/class-rep/class-rep-provider";

/* =========================================================
   TYPES
========================================================= */

type Unit = {
  id: string;
  code: string;
  name: string;
  classListId: string;
  createdAt?: string;
  updatedAt?: string;
};

type ApiResponse<T> = {
  success: boolean;
  message?: string;
  data: T;
};

type UnitFormValues = {
  code: string;
  name: string;
};

/* =========================================================
   SKELETON LOADER
========================================================= */

function UnitsPageSkeleton() {
  return (
    <div
      className="mx-auto max-w-[1400px] space-y-5"
      role="status"
      aria-label="Loading class units"
      aria-busy="true"
    >
      <div className="space-y-3">
        <div className="h-3 w-40 animate-pulse rounded bg-slate-200" />
        <div className="h-7 w-64 max-w-full animate-pulse rounded bg-slate-200" />
        <div className="h-4 w-80 max-w-full animate-pulse rounded bg-slate-100" />
      </div>

      <div className="rounded-2xl bg-[#292469] p-4">
        <div className="h-3 w-32 animate-pulse rounded bg-white/20" />
        <div className="mt-3 h-5 w-64 max-w-full animate-pulse rounded bg-white/20" />
        <div className="mt-2 h-3 w-48 animate-pulse rounded bg-white/10" />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {[1, 2, 3].map((item) => (
          <div
            key={item}
            className="rounded-2xl border border-[#EDE9F4] bg-white p-4"
          >
            <div className="h-3 w-28 animate-pulse rounded bg-slate-100" />
            <div className="mt-3 h-7 w-16 animate-pulse rounded bg-slate-200" />
            <div className="mt-2 h-3 w-32 animate-pulse rounded bg-slate-100" />
          </div>
        ))}
      </div>

      <div className="overflow-hidden rounded-2xl border border-[#EDE9F4] bg-white">
        <div className="border-b border-slate-100 p-5">
          <div className="h-5 w-40 animate-pulse rounded bg-slate-200" />
          <div className="mt-3 h-10 w-full animate-pulse rounded-xl bg-slate-100" />
        </div>

        {[1, 2, 3, 4].map((item) => (
          <div
            key={item}
            className="flex items-center gap-4 border-b border-slate-100 px-5 py-5 last:border-0"
          >
            <div className="h-11 w-11 animate-pulse rounded-xl bg-slate-100" />
            <div className="flex-1 space-y-2">
              <div className="h-4 w-32 animate-pulse rounded bg-slate-200" />
              <div className="h-3 w-52 max-w-full animate-pulse rounded bg-slate-100" />
            </div>
            <div className="h-8 w-20 animate-pulse rounded-lg bg-slate-100" />
          </div>
        ))}
      </div>

      <span className="sr-only">Loading units...</span>
    </div>
  );
}

/* =========================================================
   ADD / EDIT UNIT MODAL
========================================================= */

function UnitFormModal({
  mode,
  initialValues,
  submitting,
  error,
  onClose,
  onSubmit,
}: {
  mode: "create" | "edit";
  initialValues: UnitFormValues;
  submitting: boolean;
  error: string;
  onClose: () => void;
  onSubmit: (values: UnitFormValues) => void;
}) {
  const [code, setCode] = useState(initialValues.code);
  const [name, setName] = useState(initialValues.name);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    onSubmit({
      code: code.trim().toUpperCase(),
      name: name.trim(),
    });
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-slate-950/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !submitting) {
          onClose();
        }
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="unit-form-title"
        className="w-full max-w-lg rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-2xl sm:p-7"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#9274D5]">
              UNIT MANAGEMENT
            </p>

            <h3
              id="unit-form-title"
              className="mt-2 text-xl font-extrabold text-[#292469]"
            >
              {mode === "create" ? "Add a new unit" : "Edit unit details"}
            </h3>

            <p className="mt-1 text-sm text-slate-500">
              {mode === "create"
                ? "Add a unit to your class academic records."
                : "Update the unit code or its official name."}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close form"
            className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div>
            <label
              htmlFor="unit-code"
              className="mb-2 block text-xs font-bold text-slate-700"
            >
              Unit code
            </label>

            <input
              id="unit-code"
              value={code}
              onChange={(event) => setCode(event.target.value.toUpperCase())}
              required
              maxLength={30}
              placeholder="e.g. EEE 210"
              autoComplete="off"
              className="h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold uppercase text-slate-800 outline-none transition placeholder:normal-case placeholder:font-normal placeholder:text-slate-400 focus:border-[#8171C5] focus:ring-4 focus:ring-[#8171C5]/10"
            />

            <p className="mt-1.5 text-[11px] text-slate-400">
              The code must be unique within your class.
            </p>
          </div>

          <div>
            <label
              htmlFor="unit-name"
              className="mb-2 block text-xs font-bold text-slate-700"
            >
              Unit name
            </label>

            <input
              id="unit-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
              minLength={2}
              maxLength={150}
              placeholder="e.g. Electrical Machines I"
              autoComplete="off"
              className="h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-[#8171C5] focus:ring-4 focus:ring-[#8171C5]/10"
            />
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-100 bg-rose-50 px-3 py-3 text-xs leading-5 text-rose-700">
              <AlertCircle size={16} className="mt-0.5 shrink-0" />
              <p>{error}</p>
            </div>
          )}

          <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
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
              disabled={submitting || !code.trim() || name.trim().length < 2}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#292469] px-5 text-sm font-bold text-white transition hover:bg-[#38318A] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting && <Loader2 size={16} className="animate-spin" />}

              {submitting
                ? "Saving..."
                : mode === "create"
                  ? "Add unit"
                  : "Save changes"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

/* =========================================================
   DELETE UNIT MODAL
========================================================= */

function DeleteUnitModal({
  unit,
  deleting,
  error,
  onClose,
  onConfirm,
}: {
  unit: Unit;
  deleting: boolean;
  error: string;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center bg-slate-950/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4">
      <section
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="delete-unit-title"
        className="w-full max-w-md rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-2xl sm:p-7"
      >
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
          <Trash2 size={21} />
        </div>

        <h3
          id="delete-unit-title"
          className="mt-4 text-lg font-extrabold text-[#292469]"
        >
          Delete this unit?
        </h3>

        <p className="mt-2 text-sm leading-6 text-slate-500">
          You are about to delete{" "}
          <strong className="text-slate-700">{unit.code}</strong> — {unit.name}.
          This action cannot be undone.
        </p>

        <p className="mt-2 text-xs leading-5 text-slate-400">
          Units connected to enrollments, resources, timetable entries or exams
          cannot be deleted.
        </p>

        {error && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-rose-100 bg-rose-50 px-3 py-3 text-xs leading-5 text-rose-700">
            <AlertCircle size={16} className="mt-0.5 shrink-0" />
            <p>{error}</p>
          </div>
        )}

        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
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
            {deleting && <Loader2 size={16} className="animate-spin" />}
            {deleting ? "Deleting..." : "Delete unit"}
          </button>
        </div>
      </section>
    </div>
  );
}

/* =========================================================
   MAIN PAGE
========================================================= */

export default function ClassRepUnitsPage() {
  const router = useRouter();

  const {
    classData,
    isLoading: classLoading,
    error: classError,
  } = useClassRep();

  const [units, setUnits] = useState<Unit[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [search, setSearch] = useState("");

  const [formMode, setFormMode] = useState<"create" | "edit" | null>(null);
  const [selectedUnit, setSelectedUnit] = useState<Unit | null>(null);
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  const [successMessage, setSuccessMessage] = useState("");

  const [deleteTarget, setDeleteTarget] = useState<Unit | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  /* =========================================================
     LOAD CLASS UNITS
  ========================================================= */

  const loadUnits = useCallback(
    async (signal?: AbortSignal, showLoading = true) => {
      if (!classData?.id) return;

      try {
        if (showLoading) setLoading(true);

        setLoadError("");

        const unitsResponse = await fetch(
          `/api/units/class/${encodeURIComponent(classData.id)}`,
          {
            method: "GET",
            cache: "no-store",
            signal,
          }
        );

        const unitsResult: ApiResponse<Unit[]> =
          await unitsResponse.json();

        if (signal?.aborted) return;

        if (unitsResponse.status === 401) {
          router.replace("/login");
          return;
        }

        if (unitsResponse.status === 403) {
          throw new Error(
            unitsResult.message ||
            "You do not have permission to view your class units."
          );
        }

        if (!unitsResponse.ok || !unitsResult.success) {
          throw new Error(
            unitsResult.message || "Unable to load class units."
          );
        }

        setUnits(Array.isArray(unitsResult.data) ? unitsResult.data : []);
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return;

        setLoadError(
          error instanceof Error
            ? error.message
            : "Unable to load class units."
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

    // The loader owns asynchronous loading and error state updates.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadUnits(controller.signal);

    return () => controller.abort();
  }, [classLoading, classError, classData, loadUnits]);

  /* =========================================================
     FILTER UNITS
  ========================================================= */

  const filteredUnits = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return units;

    return units.filter(
      (unit) =>
        unit.code.toLowerCase().includes(query) ||
        unit.name.toLowerCase().includes(query)
    );
  }, [units, search]);

  /* =========================================================
     FORM ACTIONS
  ========================================================= */

  const openCreateForm = () => {
    setSelectedUnit(null);
    setFormError("");
    setFormMode("create");
  };

  const openEditForm = (unit: Unit) => {
    setSelectedUnit(unit);
    setFormError("");
    setFormMode("edit");
  };

  const closeForm = () => {
    if (formSubmitting) return;

    setFormMode(null);
    setSelectedUnit(null);
    setFormError("");
  };

  /* =========================================================
     CREATE / UPDATE UNIT
  ========================================================= */

  async function handleSaveUnit(values: UnitFormValues) {
    if (!classData?.id) {
      setFormError(
        "Your class information is unavailable. Refresh and try again."
      );
      return;
    }

    try {
      setFormSubmitting(true);
      setFormError("");

      const editingUnit = formMode === "edit" ? selectedUnit : null;

      const url = editingUnit
        ? `/api/units/class/${encodeURIComponent(classData.id)}/${encodeURIComponent(editingUnit.id)}`
        : `/api/units/class/${encodeURIComponent(classData.id)}`;

      const response = await fetch(url, {
        method: editingUnit ? "PATCH" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(values),
      });

      const result: ApiResponse<Unit> = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to save this unit.");
      }

      setFormMode(null);
      setSelectedUnit(null);

      await loadUnits(undefined, false);

      setSuccessMessage(
        editingUnit
          ? "Unit details updated successfully."
          : "Unit added successfully."
      );
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : "Unable to save this unit."
      );
    } finally {
      setFormSubmitting(false);
    }
  }

  /* =========================================================
     DELETE UNIT
  ========================================================= */

  async function handleDeleteUnit() {
    if (!classData?.id || !deleteTarget) return;

    try {
      setDeleting(true);
      setDeleteError("");

      const response = await fetch(
        `/api/units/class/${encodeURIComponent(classData.id)}/${encodeURIComponent(deleteTarget.id)}`,
        {
          method: "DELETE",
        }
      );

      const result: ApiResponse<null> = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to delete this unit.");
      }

      setDeleteTarget(null);

      await loadUnits(undefined, false);

      setSuccessMessage("Unit deleted successfully.");
    } catch (error) {
      setDeleteError(
        error instanceof Error
          ? error.message
          : "Unable to delete this unit."
      );
    } finally {
      setDeleting(false);
    }
  }

  /* =========================================================
     DISPLAY DATA
  ========================================================= */

  const programmeName = classData?.programme?.name ?? "Your programme";
  const displayError = classError || loadError;
  const isPageLoading = classLoading || (Boolean(classData?.id) && loading);

  const classLabel = classData
    ? `Year ${classData.yearOfStudy} · Semester ${classData.semester}`
    : "Class academic records";

  /* =========================================================
     RENDER
  ========================================================= */

  return (
    <DashboardShell
      role="CLASS_REP"
      title="Units Management"
      description="Manage the academic units for your class"
      userName="Class Representative"
    >
      {isPageLoading ? (
        <UnitsPageSkeleton />
      ) : (
        <div className="mx-auto max-w-[1400px] space-y-5">

          {/* PAGE HEADER */}
          <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-[#9274D5]">
                <span>CLASS REPRESENTATIVE PORTAL</span>
                <ChevronRight size={12} />
                <span>ACADEMICS</span>
              </div>

              <h2 className="mt-2 text-xl font-extrabold tracking-tight text-[#292469] sm:text-2xl">
                Units Management
              </h2>

              <p className="mt-1 max-w-2xl text-xs leading-5 text-slate-500 sm:text-sm">
                Add, update and maintain the academic units assigned to your
                class.
              </p>
            </div>

            <button
              type="button"
              onClick={openCreateForm}
              disabled={!classData}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#292469] px-4 text-sm font-bold text-white shadow-sm transition hover:bg-[#38318A] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Plus size={17} />
              Add unit
            </button>
          </section>

          {/* LOAD ERROR */}
          {displayError && (
            <section className="flex flex-col gap-3 rounded-2xl border border-rose-100 bg-rose-50 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <AlertCircle
                  size={19}
                  className="mt-0.5 shrink-0 text-rose-600"
                />

                <div>
                  <p className="text-sm font-bold text-rose-800">
                    Unable to load units
                  </p>

                  <p className="mt-1 text-xs leading-5 text-rose-700">
                    {displayError}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (classError) {
                    router.refresh();
                  } else {
                    void loadUnits();
                  }
                }}
                className="inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-lg border border-rose-200 bg-white px-3 text-xs font-bold text-rose-700 hover:bg-rose-100"
              >
                <RefreshCw size={14} />
                Retry
              </button>
            </section>
          )}

          {!displayError && classData && (
            <>
              {/* =================================================
                  COMPACT CLASS INFORMATION BANNER
              ================================================= */}

              <section className="relative overflow-hidden rounded-xl bg-[#292469] px-4 py-3 text-white shadow-sm sm:px-5 sm:py-4">
                <div className="pointer-events-none absolute -right-5 -top-10 h-28 w-28 rounded-full border-[18px] border-white/[0.06]" />

                <div className="pointer-events-none absolute -bottom-12 right-24 h-24 w-24 rounded-full border-[14px] border-white/[0.05]" />

                <div className="relative flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-white/60">
                      CURRENT CLASS
                    </p>

                    <h3 className="mt-1 truncate text-base font-extrabold sm:text-lg">
                      {programmeName}
                    </h3>

                    <p className="mt-1 text-[11px] text-white/75 sm:text-xs">
                      {classLabel}
                      {classData.academicYear?.name
                        ? ` · ${classData.academicYear.name}`
                        : ""}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2 rounded-lg border border-white/15 bg-white/10 px-2.5 py-2 sm:px-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/15">
                      <GraduationCap size={17} />
                    </div>

                    <div>
                      <p className="text-[8px] font-semibold uppercase tracking-wider text-white/60">
                        CLASS STATUS
                      </p>

                      <p className="mt-0.5 text-[10px] font-bold sm:text-xs">
                        {classData.status.replaceAll("_", " ")}
                      </p>
                    </div>
                  </div>
                </div>
              </section>

              {/* SUCCESS MESSAGE */}
              {successMessage && (
                <div className="flex items-center gap-2 rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-700">
                  <CheckCircle2 size={16} />
                  <span>{successMessage}</span>

                  <button
                    type="button"
                    onClick={() => setSuccessMessage("")}
                    className="ml-auto rounded-md p-1 text-emerald-600 hover:bg-emerald-100"
                    aria-label="Dismiss success message"
                  >
                    <X size={14} />
                  </button>
                </div>
              )}

              {/* =================================================
                  STATISTICS
              ================================================= */}

              <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">

                {/* TOTAL UNITS */}
                <div className="rounded-xl border border-[#EDE9F4] bg-white p-4 shadow-sm sm:p-5">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-slate-500">
                      Total units
                    </p>

                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F0EAFE] text-[#7253B5]">
                      <BookOpen size={18} />
                    </span>
                  </div>

                  <p className="mt-3 text-2xl font-extrabold tracking-tight text-[#292469]">
                    {units.length}
                  </p>

                  <p className="mt-1 text-[11px] text-slate-400">
                    Registered for this class
                  </p>
                </div>

                {/* SEARCH RESULTS */}
                <div className="rounded-xl border border-[#EDE9F4] bg-white p-4 shadow-sm sm:p-5">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-slate-500">
                      Search results
                    </p>

                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                      <Search size={18} />
                    </span>
                  </div>

                  <p className="mt-3 text-2xl font-extrabold tracking-tight text-[#292469]">
                    {filteredUnits.length}
                  </p>

                  <p className="mt-1 text-[11px] text-slate-400">
                    Units matching your search
                  </p>
                </div>

                {/* PROGRAMME */}
                <div className="rounded-xl border border-[#EDE9F4] bg-white p-4 shadow-sm sm:p-5">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-slate-500">
                      Programme
                    </p>

                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                      <GraduationCap size={18} />
                    </span>
                  </div>

                  <p
                    className="mt-3 truncate text-lg font-extrabold text-[#292469]"
                    title={classData.programme?.code ?? programmeName}
                  >
                    {classData.programme?.code ?? "—"}
                  </p>

                  <p className="mt-1 truncate text-[11px] text-slate-400">
                    {programmeName}
                  </p>
                </div>
              </section>

              {/* =================================================
                  CLASS UNITS TABLE
              ================================================= */}

              <section className="overflow-hidden rounded-2xl border border-[#EDE9F4] bg-white shadow-sm">
                <div className="border-b border-slate-100 p-4 sm:p-5">
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div>
                      <h3 className="text-sm font-extrabold text-[#292469] sm:text-base">
                        Class units
                      </h3>

                      <p className="mt-1 text-[11px] text-slate-400 sm:text-xs">
                        The units available in your class academic records.
                      </p>
                    </div>

                    <div className="relative w-full sm:max-w-xs">
                      <Search
                        size={16}
                        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                      />

                      <input
                        type="search"
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Search by unit code or name..."
                        aria-label="Search units"
                        className="h-10 w-full rounded-xl border border-slate-200 bg-[#FCFBFE] pl-9 pr-3 text-xs text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-[#8171C5] focus:ring-4 focus:ring-[#8171C5]/10"
                      />
                    </div>
                  </div>
                </div>

                {/* EMPTY STATE */}
                {units.length === 0 ? (
                  <div className="px-5 py-14 text-center">
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F2EEFA] text-[#7253B5]">
                      <BookOpen size={25} />
                    </div>

                    <h4 className="mt-4 text-sm font-bold text-[#292469]">
                      No units added yet
                    </h4>

                    <p className="mx-auto mt-2 max-w-sm text-xs leading-5 text-slate-500">
                      Start by adding the academic units that belong to your
                      class.
                    </p>

                    <button
                      type="button"
                      onClick={openCreateForm}
                      className="mt-5 inline-flex h-10 items-center gap-2 rounded-xl bg-[#292469] px-4 text-xs font-bold text-white transition hover:bg-[#38318A]"
                    >
                      <Plus size={15} />
                      Add your first unit
                    </button>
                  </div>
                ) : filteredUnits.length === 0 ? (
                  <div className="px-5 py-14 text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
                      <Search size={21} />
                    </div>

                    <h4 className="mt-4 text-sm font-bold text-slate-700">
                      No matching units
                    </h4>

                    <p className="mt-1 text-xs text-slate-500">
                      Try a different unit code or name.
                    </p>

                    <button
                      type="button"
                      onClick={() => setSearch("")}
                      className="mt-4 text-xs font-bold text-[#6F58B5] hover:underline"
                    >
                      Clear search
                    </button>
                  </div>
                ) : (
                  <>
                    {/* TABLE HEADER */}
                    <div className="hidden grid-cols-[minmax(0,1fr)_minmax(0,2fr)_130px] gap-4 bg-[#FCFBFE] px-5 py-3 text-[10px] font-bold uppercase tracking-wider text-slate-400 sm:grid sm:px-6">
                      <span>Unit code</span>
                      <span>Unit name</span>
                      <span className="text-right">Actions</span>
                    </div>

                    {/* UNIT ROWS */}
                    <div className="divide-y divide-slate-100">
                      {filteredUnits.map((unit, index) => (
                        <article
                          key={unit.id}
                          className="flex flex-col gap-3 px-4 py-4 transition hover:bg-[#FCFBFE] sm:grid sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_130px] sm:items-center sm:gap-4 sm:px-6"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F0EAFE] text-xs font-extrabold text-[#7253B5]">
                              {String(index + 1).padStart(2, "0")}
                            </div>

                            <div className="min-w-0 sm:hidden">
                              <p className="truncate text-xs font-extrabold text-[#292469]">
                                {unit.code}
                              </p>

                              <p className="mt-1 truncate text-[11px] text-slate-500">
                                {unit.name}
                              </p>
                            </div>

                            <p className="hidden truncate text-sm font-extrabold text-[#292469] sm:block">
                              {unit.code}
                            </p>
                          </div>

                          <div className="hidden min-w-0 sm:block">
                            <p className="truncate text-sm font-semibold text-slate-700">
                              {unit.name}
                            </p>

                            <p className="mt-1 text-[10px] text-slate-400">
                              Academic unit
                            </p>
                          </div>

                          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3 sm:border-0 sm:pt-0">
                            <button
                              type="button"
                              onClick={() => openEditForm(unit)}
                              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-[#E8E2F3] px-3 text-[11px] font-bold text-[#5D4A9B] transition hover:bg-[#F3EFFB]"
                            >
                              <Edit3 size={13} />
                              Edit
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setDeleteTarget(unit);
                                setDeleteError("");
                              }}
                              aria-label={`Delete ${unit.code}`}
                              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-rose-100 text-rose-600 transition hover:bg-rose-50"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </article>
                      ))}
                    </div>
                  </>
                )}

                {/* TABLE FOOTER */}
                {units.length > 0 && (
                  <div className="flex flex-col gap-1 border-t border-slate-100 bg-[#FCFBFE] px-4 py-3 text-[10px] text-slate-400 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                    <span>
                      Showing {filteredUnits.length} of {units.length} units
                    </span>

                    <span>Sorted alphabetically by unit code</span>
                  </div>
                )}
              </section>
            </>
          )}
        </div>
      )}

      {/* ADD / EDIT MODAL */}
      {formMode && (
        <UnitFormModal
          key={`${formMode}-${selectedUnit?.id ?? "new"}`}
          mode={formMode}
          initialValues={{
            code: selectedUnit?.code ?? "",
            name: selectedUnit?.name ?? "",
          }}
          submitting={formSubmitting}
          error={formError}
          onClose={closeForm}
          onSubmit={handleSaveUnit}
        />
      )}

      {/* DELETE MODAL */}
      {deleteTarget && (
        <DeleteUnitModal
          unit={deleteTarget}
          deleting={deleting}
          error={deleteError}
          onClose={() => {
            if (!deleting) {
              setDeleteTarget(null);
              setDeleteError("");
            }
          }}
          onConfirm={() => void handleDeleteUnit()}
        />
      )}
    </DashboardShell>
  );
}
