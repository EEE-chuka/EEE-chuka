
"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  AlertCircle,
  BookOpen,
  GraduationCap,
  RefreshCw,
  Search,
} from "lucide-react";

import DashboardShell from "@/components/dashboard/dashboard-shell";
import { useStudent } from "@/components/student/student-provider";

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

/* =========================================================
   SKELETON
========================================================= */

function UnitsSkeleton() {
  return (
    <div
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"
      aria-busy="true"
      role="status"
    >
      {[1, 2, 3, 4, 5, 6].map((item) => (
        <div
          key={item}
          className="animate-pulse rounded-2xl border border-slate-100 bg-white p-5"
        >
          <div className="h-10 w-10 rounded-xl bg-slate-200" />
          <div className="mt-5 h-3 w-20 rounded bg-slate-200" />
          <div className="mt-3 h-4 w-40 rounded bg-slate-200" />
          <div className="mt-3 h-3 w-28 rounded bg-slate-100" />
        </div>
      ))}

      <span className="sr-only">Loading your units...</span>
    </div>
  );
}

/* =========================================================
   EMPTY STATE
========================================================= */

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
        <BookOpen size={25} />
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

/* =========================================================
   MAIN PAGE
========================================================= */

export default function StudentUnitsPage() {
  const {
    student,
    classData,
    isLoading: studentLoading,
    error: studentError,
    refreshStudent,
  } = useStudent();

  const [units, setUnits] = useState<Unit[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  /* =========================================================
     LOAD STUDENT UNITS
  ========================================================= */

  const loadUnits = useCallback(async (signal?: AbortSignal) => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/units/my-units", {
        method: "GET",
        cache: "no-store",
        signal,
      });

      const result: ApiResponse<Unit[]> = await response.json();

      if (signal?.aborted) return;

      if (response.status === 401) {
        throw new Error(
          "Your session has expired. Please sign in again."
        );
      }

      if (response.status === 403) {
        throw new Error(
          result.message ||
            "You are not currently authorized to access your units."
        );
      }

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to retrieve your units."
        );
      }

      setUnits(
        Array.isArray(result.data) ? result.data : []
      );
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        return;
      }

      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while loading your units."
      );
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    if (studentLoading || studentError || !classData?.id) return;

    const controller = new AbortController();

    // The callback manages request state after the effect starts the fetch.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadUnits(controller.signal);

    return () => controller.abort();
  }, [
    studentLoading,
    studentError,
    classData?.id,
    loadUnits,
  ]);

  /* =========================================================
     SEARCH AND FILTER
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

  const displayError = studentError || error;

  /* =========================================================
     PAGE CONTENT
  ========================================================= */

  return (
    <DashboardShell
      role="STUDENT"
      title="My Units"
      description="Your academic units"
      userName={student?.name || "Student"}
    >
      <div className="mx-auto max-w-[1400px] space-y-6">

        {/* PAGE HEADER */}

        <section>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#9274D5]">
            ACADEMICS
          </p>

          <h2 className="mt-2 text-xl font-extrabold tracking-tight text-[#292469] sm:text-2xl">
            My Units
          </h2>

          <p className="mt-1 text-xs text-slate-500 sm:text-sm">
            View the academic units assigned to your class.
          </p>
        </section>

        {/* CLASS INFORMATION */}

        {!studentLoading && classData && (
          <section className="rounded-2xl bg-gradient-to-r from-[#292469] to-[#5946A4] p-5 text-white shadow-sm sm:p-6">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/10">
                <GraduationCap size={23} />
              </div>

              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-white/60">
                  Academic Context
                </p>

                <h3 className="mt-1 text-sm font-bold sm:text-base">
                  {classData.programme.name}
                </h3>

                <p className="mt-1 text-xs text-white/70">
                  Year {classData.yearOfStudy} · Semester{" "}
                  {classData.semester}
                </p>

                <p className="mt-1 text-[10px] text-white/60">
                  {classData.academicYear.name}
                </p>
              </div>
            </div>
          </section>
        )}

        {/* SUMMARY */}

        {!loading && !displayError && (
          <section className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-[#EDE9F4] bg-white p-4 shadow-sm">
              <p className="text-[10px] font-semibold text-slate-500 sm:text-xs">
                Total Units
              </p>

              <p className="mt-2 text-2xl font-extrabold text-[#292469]">
                {units.length}
              </p>

              <p className="mt-1 text-[10px] text-slate-400">
                Assigned to your class
              </p>
            </div>

            <div className="rounded-2xl border border-[#EDE9F4] bg-white p-4 shadow-sm">
              <p className="text-[10px] font-semibold text-slate-500 sm:text-xs">
                Search Results
              </p>

              <p className="mt-2 text-2xl font-extrabold text-[#292469]">
                {filteredUnits.length}
              </p>

              <p className="mt-1 text-[10px] text-slate-400">
                Matching units
              </p>
            </div>

            <div className="col-span-2 hidden rounded-2xl border border-[#EDE9F4] bg-white p-4 shadow-sm sm:block">
              <p className="text-[10px] font-semibold text-slate-500 sm:text-xs">
                Programme
              </p>

              <p className="mt-2 truncate text-sm font-bold text-[#292469]">
                {classData?.programme.name || "Your programme"}
              </p>

              <p className="mt-1 text-[10px] text-slate-400">
                Your assigned academic programme
              </p>
            </div>
          </section>
        )}

        {/* SEARCH */}

        <section className="rounded-2xl border border-[#EDE9F4] bg-white p-4 shadow-sm sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-sm font-bold text-[#292469]">
                Unit Directory
              </h3>

              <p className="mt-1 text-[10px] text-slate-400">
                Search by unit code or unit name.
              </p>
            </div>

            <div className="relative w-full sm:max-w-sm">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search units..."
                aria-label="Search units"
                className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 text-xs text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-[#9274D5] focus:bg-white focus:ring-2 focus:ring-[#9274D5]/10"
              />
            </div>
          </div>
        </section>

        {/* ERROR */}

        {!studentLoading && displayError && (
          <section className="rounded-2xl border border-red-100 bg-white p-6 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
              <AlertCircle size={23} />
            </div>

            <h3 className="mt-3 text-sm font-bold text-slate-800">
              Unable to load units
            </h3>

            <p className="mt-2 text-xs text-slate-500">
              {displayError}
            </p>

            <button
              type="button"
              onClick={() => {
                if (studentError) {
                  void refreshStudent();
                } else {
                  void loadUnits();
                }
              }}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#292469] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#40368D]"
            >
              <RefreshCw size={14} />
              Try again
            </button>
          </section>
        )}

        {/* LOADING */}

        {(studentLoading || loading) && !displayError && (
          <UnitsSkeleton />
        )}

        {/* UNITS GRID */}

        {!studentLoading && !loading && !displayError && (
          <>
            {units.length === 0 ? (
              <EmptyState
                title="No units available"
                description="Your class representative has not added any units to your academic class yet."
              />
            ) : filteredUnits.length === 0 ? (
              <EmptyState
                title="No matching units"
                description="We could not find any units matching your search. Try a different unit code or name."
              />
            ) : (
              <>
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-slate-500">
                    Showing {filteredUnits.length}{" "}
                    {filteredUnits.length === 1 ? "unit" : "units"}
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {filteredUnits.map((unit, index) => (
                    <article
                      key={unit.id}
                      className="group rounded-2xl border border-[#EDE9F4] bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:border-[#D6C9EF] hover:shadow-md"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F1EAFE] text-[#7651B7] transition group-hover:bg-[#292469] group-hover:text-white">
                          <BookOpen size={21} />
                        </div>

                        <span className="rounded-full bg-slate-50 px-3 py-1 text-[9px] font-semibold text-slate-500">
                          UNIT {String(index + 1).padStart(2, "0")}
                        </span>
                      </div>

                      <p className="mt-5 text-[11px] font-extrabold uppercase tracking-wider text-[#7651B7]">
                        {unit.code}
                      </p>

                      <h3 className="mt-2 min-h-[40px] text-sm font-bold leading-5 text-slate-800">
                        {unit.name}
                      </h3>

                      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                        <span className="text-[10px] text-slate-400">
                          Academic unit
                        </span>

                        <span className="text-[10px] font-semibold text-green-600">
                          Assigned
                        </span>
                      </div>
                    </article>
                  ))}
                </div>
              </>
            )}
          </>
        )}
      </div>
    </DashboardShell>
  );
}
