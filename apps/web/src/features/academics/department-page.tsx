"use client";

import { useEffect, useMemo, useState } from "react";

import { getDepartments, getProgrammes } from "./api";
import type { Department, Programme } from "./types";
import { useRouter } from "next/navigation";

interface DepartmentPageProps {
  departmentId: string;
}

export default function DepartmentPage({
  departmentId,
}: DepartmentPageProps) {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [programmes, setProgrammes] = useState<Programme[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        setError(null);

        const [departmentData, programmeData] = await Promise.all([
          getDepartments(),
          getProgrammes(),
        ]);

        setDepartments(departmentData);
        setProgrammes(programmeData);
      } catch (err) {
        console.error(
          "Failed to load department programmes:",
          err
        );

        setError(
          err instanceof Error
            ? err.message
            : "Failed to load programmes."
        );
      } finally {
        setLoading(false);
      }
    }

    void loadData();
  }, []);

  const department = useMemo(
    () =>
      departments.find(
        (item) => item.id === departmentId
      ),
    [departments, departmentId]
  );

  const departmentProgrammes = useMemo(
    () =>
      programmes.filter(
        (programme) =>
          programme.departmentId === departmentId
      ),
    [programmes, departmentId]
  );

  return (
    <main className="min-h-screen bg-[#F5F8FC]">
      {/* Header */}
      <section className="bg-[#29258F] px-6 py-16 text-white">
        <div className="mx-auto max-w-7xl">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#38BDF8]">
            Academics
          </p>

          <h1 className="mt-3 text-3xl font-bold md:text-5xl">
            {loading
              ? "Loading department..."
              : department?.name ?? "Department"}
          </h1>

          {!loading && department && (
            <p className="mt-4 text-lg text-white/75">
              Department code:{" "}
              <span className="font-semibold text-white">
                {department.code}
              </span>
            </p>
          )}
        </div>
      </section>

      {/* Content */}
      <section className="px-6 py-16">
        <div className="mx-auto max-w-7xl">
          <div className="mb-10">
            <p className="text-sm font-semibold uppercase tracking-[0.15em] text-[#6C7EEA]">
              Programmes
            </p>

            <h2 className="mt-2 text-3xl font-bold text-[#172033]">
              Programmes in this department
            </h2>

            <p className="mt-3 max-w-2xl text-[#172033]/65">
              Explore the programmes offered by this department.
            </p>
          </div>

          {loading && (
            <div className="rounded-2xl border border-[#E3E8F2] bg-white p-8 text-center shadow-sm">
              <p className="text-[#172033]/60">
                Loading programmes...
              </p>
            </div>
          )}

          {!loading && error && (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-6">
              <h3 className="font-semibold text-red-700">
                Unable to load programmes
              </h3>

              <p className="mt-2 text-sm text-red-600">
                {error}
              </p>
            </div>
          )}

          {!loading && !error && !department && (
            <div className="rounded-2xl border border-[#E3E8F2] bg-white p-8 text-center shadow-sm">
              <h3 className="font-semibold text-[#172033]">
                Department not found
              </h3>

              <p className="mt-2 text-sm text-[#172033]/60">
                This department could not be found.
              </p>
            </div>
          )}

          {!loading &&
            !error &&
            department &&
            departmentProgrammes.length === 0 && (
              <div className="rounded-2xl border border-[#E3E8F2] bg-white p-8 text-center shadow-sm">
                <h3 className="font-semibold text-[#172033]">
                  No programmes available
                </h3>

                <p className="mt-2 text-sm text-[#172033]/60">
                  There are currently no programmes listed for this
                  department.
                </p>
              </div>
            )}

          {!loading &&
            !error &&
            departmentProgrammes.length > 0 && (
              <div className="grid gap-6 md:grid-cols-2">
                {departmentProgrammes.map((programme) => (
                  <button
                    key={programme.id}
                    type="button"
                    onClick={() =>
                        router.push(
                            `/academics/programmes/${programme.id}`
                        )
                    }
                    className="group rounded-2xl border border-[#E3E8F2] bg-white p-7 text-left shadow-sm transition hover:-translate-y-1 hover:border-[#6C7EEA] hover:shadow-lg"
                  >
                    <div className="flex items-start justify-between gap-5">
                      <div>
                        <span className="inline-flex rounded-full bg-[#EEF0FF] px-3 py-1 text-xs font-bold text-[#29258F]">
                          {programme.code}
                        </span>

                        <h3 className="mt-5 text-xl font-bold leading-snug text-[#172033] transition group-hover:text-[#29258F]">
                          {programme.name}
                        </h3>

                        <p className="mt-4 text-sm text-[#172033]/60">
                          Explore academic years, classes and
                          resources.
                        </p>
                      </div>

                      <span className="mt-1 text-2xl text-[#6C7EEA] transition group-hover:translate-x-1">
                        →
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            )}
        </div>
      </section>
    </main>
  );
}