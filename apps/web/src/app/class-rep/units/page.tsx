"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/features/auth/auth-context";
import { getMyClass } from "@/features/class-rep/api";
import {
  createUnit,
  deleteUnit,
  getClassUnits,
  updateUnit,
} from "@/features/units/api";
import type { Unit } from "@/features/units/api";

interface UnitForm {
  code: string;
  name: string;
}

const EMPTY_FORM: UnitForm = {
  code: "",
  name: "",
};

export default function ClassRepUnitsPage() {
  const router = useRouter();
  const { user, loading: authLoading, isAuthenticated } = useAuth();

  const [classListId, setClassListId] = useState("");
  const [units, setUnits] = useState<Unit[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<UnitForm>(EMPTY_FORM);

  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const hasAccess =
    user?.organizationRoles?.includes("CLASS_REP") ||
    user?.platformRole === "SUPER_ADMIN";

  const loadUnits = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      let assignedClassId = classListId;

      if (!assignedClassId) {
        const assignedClass = await getMyClass();

        if (!assignedClass) {
          router.replace("/academics/class-register");
          return;
        }

        assignedClassId = assignedClass.id;
        setClassListId(assignedClassId);
      }

      const classUnits = await getClassUnits(assignedClassId);
      setUnits(classUnits);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load units for your class.",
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

    const timeoutId = setTimeout(() => {
      void loadUnits();
    }, 0);

    return () => clearTimeout(timeoutId);
  }, [
    authLoading,
    isAuthenticated,
    user,
    hasAccess,
    loadUnits,
    router,
    reloadKey,
  ]);

  function startCreate() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setShowForm(true);
    setError(null);
    setMessage(null);
  }

  function startEdit(unit: Unit) {
    setEditingId(unit.id);
    setForm({
      code: unit.code,
      name: unit.name,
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

    const code = form.code.trim().toUpperCase();
    const name = form.name.trim();

    if (!code || !name) {
      setError("Enter both the unit code and unit name.");
      return;
    }

    if (!classListId) {
      setError("Your assigned class has not loaded yet.");
      return;
    }

    try {
      setSaving(true);
      setError(null);
      setMessage(null);

      if (editingId) {
        await updateUnit(classListId, editingId, { code, name });
        setMessage(`${code} was updated successfully.`);
      } else {
        const assignedClass = await getMyClass();

        if (
          !assignedClass?.programmeId ||
          !assignedClass.yearOfStudy ||
          !assignedClass.semester
        ) {
          setError(
            "Your assigned class is missing its programme, year of study, or semester.",
          );
          return;
        }

        await createUnit(classListId, {
          code,
          name,
          programmeId: assignedClass.programmeId,
          yearOfStudy: assignedClass.yearOfStudy,
          semester: assignedClass.semester,
        });
        setMessage(`${code} was added successfully.`);
      }

      closeForm();
      await loadUnits();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save the unit.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(unit: Unit) {
    const confirmed = window.confirm(
      `Delete ${unit.code} — ${unit.name}? This action cannot be undone.`,
    );

    if (!confirmed) return;

    try {
      setDeletingId(unit.id);
      setError(null);
      setMessage(null);

      await deleteUnit(classListId, unit.id);

      setUnits((currentUnits) =>
        currentUnits.filter((item) => item.id !== unit.id),
      );

      setMessage(`${unit.code} was deleted successfully.`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to delete this unit.",
      );
    } finally {
      setDeletingId(null);
    }
  }

  const filteredUnits = units.filter((unit) => {
    const query = search.trim().toLowerCase();

    return (
      unit.code.toLowerCase().includes(query) ||
      unit.name.toLowerCase().includes(query)
    );
  });

  if (authLoading || loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <div className="text-center">
          <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-indigo-100 border-t-[#29258F]" />
          <p className="mt-4 text-sm text-slate-500">
            Loading your class units...
          </p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !hasAccess) {
    return null;
  }

  return (
    <main className="space-y-7">
      <section className="overflow-hidden rounded-2xl bg-gradient-to-br from-[#29258F] via-[#4544B6] to-[#6C7EEA] p-6 text-white shadow-sm sm:p-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-200">
              Class management
            </p>

            <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
              Units Management
            </h1>

            <p className="mt-3 max-w-2xl text-sm leading-6 text-indigo-100">
              Organize your class units in one place. These units are used when
              creating class timetables and exam schedules.
            </p>
          </div>

          <button
            type="button"
            onClick={startCreate}
            className="shrink-0 rounded-xl bg-white px-5 py-3 text-sm font-bold text-[#29258F] shadow-sm transition hover:bg-indigo-50"
          >
            + Add unit
          </button>
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className="flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          <p>{error}</p>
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
          <p>{message}</p>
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

      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-medium text-slate-500">Total units</p>
          <p className="mt-3 text-3xl font-bold text-[#29258F]">
            {units.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Units registered for your class
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-medium text-slate-500">Search results</p>
          <p className="mt-3 text-3xl font-bold text-[#0EA5A8]">
            {filteredUnits.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">Matching units</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-medium text-slate-500">
            Timetable connection
          </p>
          <p className="mt-3 text-lg font-bold text-slate-800">
            Unit selection
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Available units can be selected when scheduling classes and exams.
          </p>
        </div>
      </section>

      {showForm && (
        <section className="rounded-2xl border border-indigo-100 bg-white p-6 shadow-sm sm:p-7">
          <div className="mb-6 flex items-start justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-[#172033]">
                {editingId ? "Edit unit" : "Add a new unit"}
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Enter the official unit code and unit name.
              </p>
            </div>

            <button
              type="button"
              onClick={closeForm}
              className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-500 hover:bg-slate-100 hover:text-slate-800"
            >
              Close
            </button>
          </div>

          <form onSubmit={(event) => void handleSubmit(event)}>
            <div className="grid gap-5 sm:grid-cols-2">
              <label className="block text-sm font-semibold text-slate-700">
                Unit code
                <input
                  required
                  minLength={1}
                  maxLength={30}
                  value={form.code}
                  onChange={(event) =>
                    setForm({ ...form, code: event.target.value })
                  }
                  placeholder="e.g. EEE 301"
                  className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 font-normal outline-none transition placeholder:text-slate-400 focus:border-[#29258F] focus:ring-4 focus:ring-indigo-100"
                />
                <span className="mt-1.5 block text-xs font-normal text-slate-500">
                  The code will be converted to uppercase.
                </span>
              </label>

              <label className="block text-sm font-semibold text-slate-700">
                Unit name
                <input
                  required
                  minLength={2}
                  maxLength={150}
                  value={form.name}
                  onChange={(event) =>
                    setForm({ ...form, name: event.target.value })
                  }
                  placeholder="e.g. Power Systems"
                  className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 font-normal outline-none transition placeholder:text-slate-400 focus:border-[#29258F] focus:ring-4 focus:ring-indigo-100"
                />
              </label>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-[#29258F] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#201d72] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? "Saving..." : editingId ? "Save changes" : "Add unit"}
              </button>

              <button
                type="button"
                onClick={closeForm}
                disabled={saving}
                className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-60"
              >
                Cancel
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div>
            <h2 className="text-lg font-bold text-[#172033]">
              Your class units
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Manage the units available for scheduling.
            </p>
          </div>

          <label className="block w-full sm:max-w-xs">
            <span className="sr-only">Search units</span>
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by code or name..."
              className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none transition focus:border-[#29258F] focus:ring-4 focus:ring-indigo-100"
            />
          </label>
        </div>

        {units.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-2xl text-[#29258F]">
              +
            </div>
            <h3 className="mt-4 font-bold text-slate-800">
              No units registered yet
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
              Add the units belonging to your class. Once registered, you can
              select them when creating class sessions and exam schedules.
            </p>
            <button
              type="button"
              onClick={startCreate}
              className="mt-5 rounded-xl bg-[#29258F] px-5 py-3 text-sm font-bold text-white hover:bg-[#201d72]"
            >
              Add your first unit
            </button>
          </div>
        ) : filteredUnits.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <h3 className="font-semibold text-slate-800">No matching units</h3>
            <p className="mt-2 text-sm text-slate-500">
              Try another unit code or name.
            </p>
          </div>
        ) : (
          <>
            <div className="divide-y divide-slate-100 md:hidden">
              {filteredUnits.map((unit) => (
                <article key={unit.id} className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <span className="inline-flex rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-bold text-[#29258F]">
                        {unit.code}
                      </span>
                      <h3 className="mt-3 font-semibold leading-6 text-slate-800">
                        {unit.name}
                      </h3>
                    </div>
                  </div>

                  <div className="mt-4 flex gap-2">
                    <button
                      type="button"
                      onClick={() => startEdit(unit)}
                      className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(unit)}
                      disabled={deletingId === unit.id}
                      className="rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                    >
                      {deletingId === unit.id ? "Deleting..." : "Delete"}
                    </button>
                  </div>
                </article>
              ))}
            </div>

            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-6 py-4 font-semibold">Unit code</th>
                    <th className="px-6 py-4 font-semibold">Unit name</th>
                    <th className="px-6 py-4 text-right font-semibold">
                      Actions
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {filteredUnits.map((unit) => (
                    <tr
                      key={unit.id}
                      className="transition hover:bg-slate-50/70"
                    >
                      <td className="whitespace-nowrap px-6 py-4">
                        <span className="inline-flex rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-bold text-[#29258F]">
                          {unit.code}
                        </span>
                      </td>

                      <td className="px-6 py-4 font-medium text-slate-800">
                        {unit.name}
                      </td>

                      <td className="px-6 py-4">
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => startEdit(unit)}
                            className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                          >
                            Edit
                          </button>

                          <button
                            type="button"
                            onClick={() => void handleDelete(unit)}
                            disabled={deletingId === unit.id}
                            className="rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                          >
                            {deletingId === unit.id ? "Deleting..." : "Delete"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        <div className="flex flex-col gap-3 border-t border-slate-100 bg-slate-50/70 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p className="text-xs leading-5 text-slate-500">
            Changes are saved through the Engineering Hub API.
          </p>

          <button
            type="button"
            onClick={() => setReloadKey((current) => current + 1)}
            className="self-start rounded-lg px-3 py-2 text-xs font-bold text-[#29258F] hover:bg-indigo-50 sm:self-auto"
          >
            Refresh units
          </button>
        </div>
      </section>
    </main>
  );
}
