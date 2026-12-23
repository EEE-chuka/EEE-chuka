
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { apiClient } from "@/lib/api/client";

type Resource = {
  id: string;
  title: string;
  description?: string | null;
  resourceType: string;
  sourceType: "DIGITAL" | "IMAGE";
  unitId: string;
  academicYearId: string;
  semester: number;
  originalUrl?: string | null;
  originalFileName?: string | null;
  extractedText?: string | null;
  published: boolean;
  createdAt: string;
  unit?: {
    code?: string;
    name?: string;
  } | null;
  academicYear?: {
    name?: string;
    label?: string;
    year?: string | number;
  } | null;
};

type ApiResponse = {
  success: boolean;
  data: Resource[];
};

type ReviewFilter = "ALL" | "PENDING" | "PUBLISHED";

const resourceTypeLabels: Record<string, string> = {
  NOTES: "Lecture Notes",
  PAST_PAPER: "Past Paper",
  CAT: "CAT",
  ASSIGNMENT: "Assignment",
  OTHER: "Other",
};

export default function AdminResourceReview() {
  const [resources, setResources] = useState<Resource[]>([]);
  const [filter, setFilter] = useState<ReviewFilter>("PENDING");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Resource | null>(null);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadResources = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await apiClient<ApiResponse>("/resources");

      setResources(response.data ?? []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load resources."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
  const timeoutId = setTimeout(() => {
    void loadResources();
  }, 0);

  return () => {
    clearTimeout(timeoutId);
  };
}, [loadResources]);

  const pendingCount = resources.filter(
    (resource) => !resource.published
  ).length;

  const publishedCount = resources.filter(
    (resource) => resource.published
  ).length;

  const filteredResources = useMemo(() => {
    const query = search.trim().toLowerCase();

    return resources.filter((resource) => {
      const matchesFilter =
        filter === "ALL" ||
        (filter === "PENDING" && !resource.published) ||
        (filter === "PUBLISHED" && resource.published);

      const matchesSearch = [
        resource.title,
        resource.description ?? "",
        resource.unit?.code ?? "",
        resource.unit?.name ?? "",
        resourceTypeLabels[resource.resourceType] ??
          resource.resourceType,
      ]
        .join(" ")
        .toLowerCase()
        .includes(query);

      return matchesFilter && matchesSearch;
    });
  }, [resources, filter, search]);

  return (
    <main className="min-h-screen space-y-6 bg-slate-50 p-4 sm:p-6 lg:p-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-indigo-600">
            Administration
          </p>
          <h1 className="mt-2 text-3xl font-bold text-slate-900">
            Resource Review
          </h1>
          <p className="mt-2 text-slate-600">
            Review learning materials before making them available to students.
          </p>
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => setNotificationsOpen((open) => !open)}
            aria-expanded={notificationsOpen}
            className="relative rounded-xl border border-slate-200 bg-white p-3 text-slate-700 shadow-sm hover:bg-slate-100"
            aria-label={`Review notifications: ${pendingCount} pending`}
          >
            <span aria-hidden="true">Notifications</span>
            {pendingCount > 0 && (
              <span className="ml-2 inline-flex min-w-6 items-center justify-center rounded-full bg-red-600 px-2 py-1 text-xs font-bold text-white">
                {pendingCount}
              </span>
            )}
          </button>

          {notificationsOpen && (
            <div className="absolute right-0 z-20 mt-2 w-72 rounded-xl border border-slate-200 bg-white p-4 shadow-lg">
              <h2 className="font-semibold text-slate-900">
                Review notifications
              </h2>

              <p className="mt-2 text-sm leading-6 text-slate-600">
                {pendingCount > 0
                  ? `${pendingCount} resource${pendingCount === 1 ? " is" : "s are"} awaiting administrator review.`
                  : "There are no pending resources to review."}
              </p>

              <button
                type="button"
                onClick={() => {
                  setFilter("PENDING");
                  setNotificationsOpen(false);
                }}
                className="mt-3 text-sm font-semibold text-indigo-700 hover:text-indigo-900"
              >
                View pending resources
              </button>
            </div>
          )}
        </div>
      </header>

      <section className="grid gap-4 sm:grid-cols-3">
        <StatCard label="All resources" value={resources.length} />
        <StatCard label="Awaiting review" value={pendingCount} />
        <StatCard label="Published" value={publishedCount} />
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
        <div className="flex flex-col gap-3 lg:flex-row">
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search titles or units..."
            aria-label="Search resources"
            className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 placeholder:text-slate-500 outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100"
          />

          <select
            value={filter}
            onChange={(event) =>
              setFilter(event.target.value as ReviewFilter)
            }
            aria-label="Filter resource status"
            className="rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100"
          >
            <option value="PENDING">Awaiting review</option>
            <option value="PUBLISHED">Published</option>
            <option value="ALL">All resources</option>
          </select>

          <button
            type="button"
            onClick={() => void loadResources()}
            disabled={loading}
            className="rounded-xl border border-slate-300 px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            {loading ? "Refreshing..." : "Refresh"}
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
          >
            <p>{error}</p>
            <p className="mt-1 text-xs">
              Check that you are signed in as an administrator and that the
              resource API is available.
            </p>
          </div>
        )}

        {loading && resources.length === 0 && !error && (
          <p className="py-12 text-center text-sm text-slate-500">
            Loading resources...
          </p>
        )}

        {!loading && !error && filteredResources.length === 0 && (
          <div className="py-12 text-center">
            <h2 className="font-semibold text-slate-800">
              No resources found
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              Try another filter or search term.
            </p>
          </div>
        )}

        <div className="mt-5 space-y-3">
          {filteredResources.map((resource) => (
            <article
              key={resource.id}
              className="flex flex-col gap-4 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-semibold text-slate-900">
                    {resource.title}
                  </h2>

                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                      resource.published
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-amber-50 text-amber-800"
                    }`}
                  >
                    {resource.published ? "Published" : "Pending review"}
                  </span>
                </div>

                <p className="mt-1 text-sm text-slate-600">
                  {resource.unit?.code
                    ? `${resource.unit.code} · `
                    : ""}
                  {resource.unit?.name ?? "Unit details unavailable"}
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  {resourceTypeLabels[resource.resourceType] ??
                    resource.resourceType}
                  {" · "}Semester {resource.semester}
                  {" · "}
                  {new Date(resource.createdAt).toLocaleDateString()}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelected(resource)}
                className="shrink-0 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                Review details
              </button>
            </article>
          ))}
        </div>
      </section>

      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          onClick={() => setSelected(null)}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="review-dialog-title"
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-indigo-600">
                  Resource details
                </p>
                <h2
                  id="review-dialog-title"
                  className="mt-1 text-2xl font-bold text-slate-900"
                >
                  {selected.title}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100"
              >
                Close
              </button>
            </div>

            <dl className="mt-6 grid gap-4 sm:grid-cols-2">
              <Detail
                label="Category"
                value={
                  resourceTypeLabels[selected.resourceType] ??
                  selected.resourceType
                }
              />
              <Detail
                label="Format"
                value={selected.sourceType}
              />
              <Detail
                label="Unit"
                value={
                  selected.unit?.code
                    ? `${selected.unit.code} — ${selected.unit.name ?? ""}`
                    : selected.unitId
                }
              />
              <Detail
                label="Academic year ID"
                value={selected.academicYearId}
              />
              <Detail
                label="Semester"
                value={String(selected.semester)}
              />
              <Detail
                label="Publication status"
                value={selected.published ? "Published" : "Pending review"}
              />
            </dl>

            <div className="mt-5">
              <h3 className="text-sm font-semibold text-slate-700">
                Description
              </h3>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">
                {selected.description || "No description provided."}
              </p>
            </div>

            {selected.sourceType === "DIGITAL" && selected.originalUrl && (
              <a
                href={selected.originalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-6 inline-flex rounded-xl border border-indigo-200 px-4 py-3 text-sm font-semibold text-indigo-700 hover:bg-indigo-50"
              >
                Open PDF
              </a>
            )}

            {selected.sourceType === "IMAGE" && (
              <div className="mt-6 rounded-xl bg-slate-50 p-4">
                <h3 className="font-semibold text-slate-800">
                  Extracted text
                </h3>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">
                  {selected.extractedText ||
                    "No extracted text is available yet."}
                </p>
              </div>
            )}

            <p className="mt-6 rounded-xl bg-amber-50 p-4 text-sm leading-6 text-amber-900">
              {selected.published
                ? "This resource is currently visible to students."
                : "This resource is not yet visible to students. Publication actions will be connected after verifying the backend routes."}
            </p>
          </section>
        </div>
      )}
    </main>
  );
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-2 text-3xl font-bold text-slate-900">{value}</p>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
        {label}
      </dt>
      <dd className="mt-1 break-words text-sm text-slate-900">{value}</dd>
    </div>
  );
}
