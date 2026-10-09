"use client";

import { useEffect, useState } from "react";

import { getDepartments } from "./api";
import type { Department } from "./types";
import { useRouter } from "next/navigation";

export default function AcademicsPage() {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    async function loadDepartments() {
      try {
        setLoading(true);
        setError(null);

        const data = await getDepartments();

        setDepartments(data);
      } catch (err) {
        console.error("Failed to load departments:", err);

        setError(
          err instanceof Error
            ? err.message
            : "Failed to load departments."
        );
      } finally {
        setLoading(false);
      }
    }

    void loadDepartments();
  }, []);

  return (
    <main className="min-h-screen bg-[#F5F8FC]">
      {/* Hero */}
      <section className="bg-[#29258F] px-6 py-20 text-white">
        <div className="mx-auto max-w-7xl">
          <p className="mb-3 text-sm font-semibold uppercase tracking-[0.2em] text-[#38BDF8]">
            Engineering Hub
          </p>

          <h1 className="text-4xl font-bold tracking-tight md:text-5xl">
            Academics
          </h1>

          <p className="mt-5 max-w-2xl text-base leading-7 text-white/80 md:text-lg">
            Explore engineering departments, programmes, academic years,
            classes, and learning resources.
          </p>
        </div>
      </section>

      {/* Departments */}
      <section className="px-6 py-16">
        <div className="mx-auto max-w-7xl">
          <div className="mb-10">
            <p className="text-sm font-semibold uppercase tracking-[0.15em] text-[#6C7EEA]">
              Explore
            </p>

            <h2 className="mt-2 text-3xl font-bold text-[#172033]">
              Choose your department
            </h2>

            <p className="mt-3 max-w-2xl text-[#172033]/65">
              Select a department to explore the programmes available within
              it.
            </p>
          </div>

          {loading && (
            <div className="rounded-2xl border border-[#E3E8F2] bg-white p-8 text-center shadow-sm">
              <p className="text-[#172033]/60">
                Loading departments...
              </p>
            </div>
          )}

          {!loading && error && (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-6">
              <h3 className="font-semibold text-red-700">
                Unable to load departments
              </h3>

              <p className="mt-2 text-sm text-red-600">
                {error}
              </p>
            </div>
          )}

          {!loading && !error && departments.length === 0 && (
            <div className="rounded-2xl border border-[#E3E8F2] bg-white p-8 text-center shadow-sm">
              <p className="text-[#172033]/60">
                No departments are currently available.
              </p>
            </div>
          )}

          {!loading && !error && departments.length > 0 && (
            <div className="grid gap-6 md:grid-cols-2">
              {departments.map((department) => (
                <button
                  key={department.id}
                  onClick={() => router.push(`/academics/departments/${department.id}`)}
                  className="group rounded-2xl border border-[#E3E8F2] bg-white p-7 text-left shadow-sm transition hover:-translate-y-1 hover:border-[#6C7EEA] hover:shadow-lg"
                >
                  <div className="flex items-start justify-between gap-6">
                    <div>
                      <span className="inline-flex rounded-full bg-[#EEF0FF] px-3 py-1 text-xs font-bold text-[#29258F]">
                        {department.code}
                      </span>

                      <h3 className="mt-5 text-xl font-bold text-[#172033] transition group-hover:text-[#29258F]">
                        {department.name}
                      </h3>

                      <p className="mt-3 text-sm text-[#172033]/60">
                        Explore programmes and academic information.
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