
"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

import { getProgrammes } from "@/features/academics/api";
import type { Programme } from "@/features/academics/types";
import { registerClass } from "@/features/class-rep/api";

export default function ClassRegisterPage() {
  const router = useRouter();

  const [programmes, setProgrammes] = useState<Programme[]>([]);
  const [programmeId, setProgrammeId] = useState("");
  const [yearOfStudy, setYearOfStudy] = useState("1");
  const [semester, setSemester] = useState("1");

  const [loadingProgrammes, setLoadingProgrammes] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadProgrammes() {
      try {
        const data = await getProgrammes();

        if (!cancelled) {
          setProgrammes(data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load programmes. Please try again.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoadingProgrammes(false);
        }
      }
    }

    void loadProgrammes();

    return () => {
      cancelled = true;
    };
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!programmeId) {
      setError("Please select your programme.");
      return;
    }

    try {
      setSubmitting(true);

      await registerClass(
        programmeId,
        Number(yearOfStudy),
        Number(semester),
      );

      setSuccess("Your class has been registered successfully.");

      router.replace("/class-rep");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to register your class. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#F5F8FC]">
      <section className="bg-[#29258F] text-white">
        <div className="mx-auto max-w-5xl px-6 py-12 lg:px-8">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-indigo-200">
            Academics
          </p>

          <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
            Register Your Class
          </h1>

          <p className="mt-4 max-w-2xl text-sm leading-6 text-indigo-100">
            Register the programme, year, and semester you represent
            to access your class management dashboard.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-5xl px-6 py-10 lg:px-8">
        <div className="mx-auto max-w-2xl">
          <Link
            href="/academics/overview"
            className="text-sm font-semibold text-[#29258F] hover:underline"
          >
            ← Back to Academics
          </Link>

          <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <h2 className="text-xl font-bold text-[#172033]">
              Class details
            </h2>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              Choose the programme and current class level you
              represent. The academic year will be assigned by the
              system.
            </p>

            {error && (
              <div
                role="alert"
                className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
              >
                {error}
              </div>
            )}

            {success && (
              <div
                role="status"
                className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700"
              >
                {success}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-7 space-y-6">
              <div>
                <label
                  htmlFor="programme"
                  className="mb-2 block text-sm font-semibold text-[#172033]"
                >
                  Programme
                </label>

                <select
                  id="programme"
                  required
                  value={programmeId}
                  onChange={(event) => setProgrammeId(event.target.value)}
                  disabled={loadingProgrammes || submitting}
                  className="h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm text-[#172033] outline-none transition focus:border-[#6C7EEA] focus:ring-4 focus:ring-[#6C7EEA]/10 disabled:cursor-not-allowed disabled:bg-slate-50"
                >
                  <option value="">
                    {loadingProgrammes
                      ? "Loading programmes..."
                      : "Select your programme"}
                  </option>

                  {programmes.map((programme) => (
                    <option key={programme.id} value={programme.id}>
                      {programme.name} ({programme.code})
                    </option>
                  ))}
                </select>

                {!loadingProgrammes && programmes.length === 0 && !error && (
                  <p className="mt-2 text-sm text-amber-700">
                    No programmes are currently available.
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="yearOfStudy"
                  className="mb-2 block text-sm font-semibold text-[#172033]"
                >
                  Year of study
                </label>

                <select
                  id="yearOfStudy"
                  required
                  value={yearOfStudy}
                  onChange={(event) => setYearOfStudy(event.target.value)}
                  disabled={submitting}
                  className="h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm text-[#172033] outline-none transition focus:border-[#6C7EEA] focus:ring-4 focus:ring-[#6C7EEA]/10"
                >
                  {[1, 2, 3, 4, 5, 6].map((year) => (
                    <option key={year} value={year}>
                      Year {year}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="semester"
                  className="mb-2 block text-sm font-semibold text-[#172033]"
                >
                  Semester
                </label>

                <select
                  id="semester"
                  required
                  value={semester}
                  onChange={(event) => setSemester(event.target.value)}
                  disabled={submitting}
                  className="h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm text-[#172033] outline-none transition focus:border-[#6C7EEA] focus:ring-4 focus:ring-[#6C7EEA]/10"
                >
                  <option value="1">Semester 1</option>
                  <option value="2">Semester 2</option>
                </select>
              </div>

              <div className="rounded-xl bg-[#F5F8FC] p-4 text-sm leading-6 text-slate-600">
                <strong className="text-[#29258F]">Please note:</strong>{" "}
                The backend assigns your representative identity and
                academic year automatically. You can register only one
                class under the current business rules.
              </div>

              <button
                type="submit"
                disabled={
                  loadingProgrammes ||
                  submitting ||
                  programmes.length === 0
                }
                className="flex h-12 w-full items-center justify-center rounded-xl bg-[#29258F] px-5 text-sm font-semibold text-white transition hover:bg-[#201d72] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? "Registering class..." : "Register Class"}
              </button>
            </form>
          </section>
        </div>
      </div>
    </main>
  );
}
