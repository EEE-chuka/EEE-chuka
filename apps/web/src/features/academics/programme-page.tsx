"use client";

import { useEffect, useMemo, useState } from "react";

import {
  getAcademicYears,
  getProgrammes,
} from "./api";

import type {
  AcademicYear,
  Programme,
} from "./types";

interface ProgrammePageProps {
  programmeId: string;
}

export default function ProgrammePage({
  programmeId,
}: ProgrammePageProps) {
  const [programmes, setProgrammes] = useState<Programme[]>([]);
  const [academicYears, setAcademicYears] = useState<
    AcademicYear[]
  >([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        setError(null);

        const [programmeData, academicYearData] =
          await Promise.all([
            getProgrammes(),
            getAcademicYears(),
          ]);

        setProgrammes(programmeData);
        setAcademicYears(academicYearData);
      } catch (err) {
        console.error(
          "Failed to load programme information:",
          err
        );

        setError(
          err instanceof Error
            ? err.message
            : "Failed to load programme information."
        );
      } finally {
        setLoading(false);
      }
    }

    void loadData();
  }, []);

  const programme = useMemo(
    () =>
      programmes.find(
        (item) => item.id === programmeId
      ),
    [programmes, programmeId]
  );

  return (
    <main className="min-h-screen bg-[#F5F8FC]">
      {/* Programme header */}
      <section className="bg-[#29258F] px-6 py-16 text-white">
        <div className="mx-auto max-w-7xl">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#38BDF8]">
            Academics
          </p>

          {loading ? (
            <h1 className="mt-3 text-3xl font-bold md:text-5xl">
              Loading programme...
            </h1>
          ) : programme ? (
            <>
              <div className="mt-5">
                <span className="inline-flex rounded-full bg-white/10 px-4 py-2 text-sm font-bold text-[#38BDF8]">
                  {programme.code}
                </span>
              </div>

              <h1 className="mt-5 max-w-4xl text-3xl font-bold leading-tight md:text-5xl">
                {programme.name}
              </h1>
            </>
          ) : (
            <h1 className="mt-3 text-3xl font-bold md:text-5xl">
              Programme
            </h1>
          )}
        </div>
      </section>

      {/* Academic years */}
      <section className="px-6 py-16">
        <div className="mx-auto max-w-7xl">
          <div className="mb-10">
            <p className="text-sm font-semibold uppercase tracking-[0.15em] text-[#6C7EEA]">
              Academic years
            </p>

            <h2 className="mt-2 text-3xl font-bold text-[#172033]">
              Choose an academic year
            </h2>

            <p className="mt-3 max-w-2xl text-[#172033]/65">
              Select an academic year to view the classes and
              academic information available for this programme.
            </p>
          </div>

          {loading && (
            <div className="rounded-2xl border border-[#E3E8F2] bg-white p-8 text-center shadow-sm">
              <p className="text-[#172033]/60">
                Loading academic years...
              </p>
            </div>
          )}

          {!loading && error && (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-6">
              <h3 className="font-semibold text-red-700">
                Unable to load academic years
              </h3>

              <p className="mt-2 text-sm text-red-600">
                {error}
              </p>
            </div>
          )}

          {!loading &&
            !error &&
            !programme && (
              <div className="rounded-2xl border border-[#E3E8F2] bg-white p-8 text-center shadow-sm">
                <h3 className="font-semibold text-[#172033]">
                  Programme not found
                </h3>

                <p className="mt-2 text-sm text-[#172033]/60">
                  This programme could not be found.
                </p>
              </div>
            )}

          {!loading &&
            !error &&
            programme &&
            academicYears.length === 0 && (
              <div className="rounded-2xl border border-[#E3E8F2] bg-white p-8 text-center shadow-sm">
                <h3 className="font-semibold text-[#172033]">
                  No academic years available
                </h3>

                <p className="mt-2 text-sm text-[#172033]/60">
                  There are currently no academic years available.
                </p>
              </div>
            )}

          {!loading &&
            !error &&
            programme &&
            academicYears.length > 0 && (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {academicYears.map((academicYear) => (
                  <button
                    key={academicYear.id}
                    type="button"
                    className="group rounded-2xl border border-[#E3E8F2] bg-white p-7 text-left shadow-sm transition hover:-translate-y-1 hover:border-[#6C7EEA] hover:shadow-lg"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold uppercase tracking-wide text-[#6C7EEA]">
                        Academic Year
                      </span>

                      <span className="text-2xl text-[#6C7EEA] transition group-hover:translate-x-1">
                        →
                      </span>
                    </div>

                    <h3 className="mt-5 text-2xl font-bold text-[#172033]">
                      {academicYear.name}
                    </h3>

                    <p className="mt-3 text-sm text-[#172033]/60">
                      {academicYear.startYear} –{" "}
                      {academicYear.endYear}
                    </p>
                  </button>
                ))}
              </div>
            )}
        </div>
      </section>
    </main>
  );
}