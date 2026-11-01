"use client";

import { useCallback, useEffect, useState } from "react";
import { getMyUnits, getClassUnits } from "@/features/units/api";
import { getMyClass } from "@/features/class-rep/api";
import type { Unit } from "@/features/units/api";
import { useAuth } from "@/features/auth/auth-context";

export default function StudentUnitsPage() {
  const { user, loading: authLoading } = useAuth();

  const classListId = user?.studentProfile?.eligibleStudent?.classList?.id;
  const [units, setUnits] = useState<Unit[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [yearFilter, setYearFilter] = useState("all");
  const [semesterFilter, setSemesterFilter] = useState("all");

  const isClassRep = user?.organizationRoles?.includes("CLASS_REP") ?? false;

  const loadUnits = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      if (isClassRep) {
        const assignedClass = await getMyClass();

        if (!assignedClass?.id) {
          throw new Error("Your assigned academic class could not be found.");
        }

        const classUnits = await getClassUnits(assignedClass.id);
        setUnits(classUnits);
      } else {
        const myUnits = await getMyUnits();
        setUnits(myUnits);
      }
    } catch (err) {
      console.error("Student units: failed to load units:", err);

      setError(
        err instanceof Error ? err.message : "Unable to load academic units.",
      );
    } finally {
      setLoading(false);
    }
  }, [isClassRep]);

  useEffect(() => {
    if (authLoading) return;

    const frame = requestAnimationFrame(() => {
      void loadUnits();
    });

    return () => cancelAnimationFrame(frame);
  }, [authLoading, loadUnits]);

  const filteredUnits = units.filter((unit) => {
    const query = search.trim().toLowerCase();

    const matchesSearch =
      !query ||
      unit.code.toLowerCase().includes(query) ||
      unit.name.toLowerCase().includes(query);

    const matchesYear =
      yearFilter === "all" || unit.yearOfStudy === Number(yearFilter);

    const matchesSemester =
      semesterFilter === "all" || unit.semester === Number(semesterFilter);

    return matchesSearch && matchesYear && matchesSemester;
  });

  const years = [...new Set(units.map((unit) => unit.yearOfStudy))].sort(
    (a, b) => a - b,
  );

  const semesters = [
    ...new Set(
      units
        .filter(
          (unit) =>
            yearFilter === "all" || unit.yearOfStudy === Number(yearFilter),
        )
        .map((unit) => unit.semester),
    ),
  ].sort((a, b) => a - b);

  return (
    <main className="min-h-screen bg-[#F5F8FC] px-4 py-8 text-[#172033] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-[#29258F] via-[#514BC1] to-[#6C7EEA] p-6 text-white shadow-lg sm:p-9">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-blue-100">
            Academics
          </p>

          <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
            My Academic Units
          </h1>

          <p className="mt-3 max-w-2xl text-sm leading-6 text-blue-50 sm:text-base">
            Explore the units available for your class, organized by year of
            study and semester.
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <div className="rounded-xl border border-white/20 bg-white/10 px-4 py-3">
              <p className="text-sm text-blue-100">Available units</p>
              <p className="mt-1 text-2xl font-bold">{units.length}</p>
            </div>

            <div className="rounded-xl border border-white/20 bg-white/10 px-4 py-3">
              <p className="text-sm text-blue-100">Years covered</p>
              <p className="mt-1 text-2xl font-bold">{years.length}</p>
            </div>
          </div>
        </section>

        <section className="mt-7 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
          <div className="grid gap-4 md:grid-cols-[1fr_180px_180px]">
            <div>
              <label
                htmlFor="unit-search"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                Search units
              </label>
              <input
                id="unit-search"
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search by unit code or name..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-[#6C7EEA] focus:ring-2 focus:ring-[#6C7EEA]/20"
              />
            </div>

            <div>
              <label
                htmlFor="year-filter"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                Year of study
              </label>
              <select
                id="year-filter"
                value={yearFilter}
                onChange={(event) => {
                  setYearFilter(event.target.value);
                  setSemesterFilter("all");
                }}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm outline-none focus:border-[#6C7EEA]"
              >
                <option value="all">All years</option>
                {years.map((year) => (
                  <option key={year} value={year}>
                    Year {year}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="semester-filter"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                Semester
              </label>
              <select
                id="semester-filter"
                value={semesterFilter}
                onChange={(event) => setSemesterFilter(event.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm outline-none focus:border-[#6C7EEA]"
              >
                <option value="all">All semesters</option>
                {semesters.map((semester) => (
                  <option key={semester} value={semester}>
                    Semester {semester}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </section>

        <section className="mt-7">
          <div className="mb-4 flex items-center justify-between gap-4">
            <h2 className="text-xl font-bold text-slate-900">
              Units catalogue
            </h2>

            {!loading && (
              <span className="text-sm text-slate-500">
                {filteredUnits.length}{" "}
                {filteredUnits.length === 1 ? "unit" : "units"}
              </span>
            )}
          </div>

          {loading ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
              <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-[#6C7EEA]/20 border-t-[#6C7EEA]" />
              <p className="mt-4 text-sm text-slate-600">
                Loading your academic units...
              </p>
            </div>
          ) : error ? (
            <div
              role="alert"
              className="rounded-2xl border border-red-200 bg-red-50 p-6"
            >
              <h3 className="font-semibold text-red-800">
                Could not load units
              </h3>
              <p className="mt-2 text-sm leading-6 text-red-700">{error}</p>
              <button
                type="button"
                onClick={() => void loadUnits()}
                className="mt-4 rounded-xl bg-[#29258F] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#4039B0]"
              >
                Try again
              </button>
            </div>
          ) : filteredUnits.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-2xl text-[#514BC1]">
                U
              </div>
              <h3 className="mt-4 text-lg font-semibold text-slate-900">
                {units.length === 0
                  ? "No units available yet"
                  : "No matching units"}
              </h3>
              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
                {units.length === 0
                  ? "Your class representative may not have added units yet. Check back later."
                  : "Try another search term or change the year and semester filters."}
              </p>
              {search || yearFilter !== "all" || semesterFilter !== "all" ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setYearFilter("all");
                    setSemesterFilter("all");
                  }}
                  className="mt-4 text-sm font-semibold text-[#514BC1] hover:underline"
                >
                  Clear filters
                </button>
              ) : null}
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {filteredUnits.map((unit) => (
                <article
                  key={unit.id}
                  className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-1 hover:border-indigo-200 hover:shadow-md"
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="inline-flex rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-bold tracking-wide text-[#514BC1]">
                      {unit.code}
                    </span>
                    <span className="rounded-full bg-sky-50 px-3 py-1 text-xs font-medium text-sky-700">
                      Year {unit.yearOfStudy}
                    </span>
                  </div>

                  <h3 className="mt-4 text-lg font-bold leading-6 text-slate-900 transition group-hover:text-[#514BC1]">
                    {unit.name}
                  </h3>

                  <div className="mt-5 border-t border-slate-100 pt-4">
                    <p className="text-sm text-slate-500">
                      Semester {unit.semester}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
