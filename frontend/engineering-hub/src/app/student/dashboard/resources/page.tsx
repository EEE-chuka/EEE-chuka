
"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import DashboardShell from "@/components/dashboard/dashboard-shell";
import { useStudent } from "@/components/student/student-provider";

// ============================================================
// TYPES
// ============================================================

type ResourceType =
  | "NOTES"
  | "PAST_PAPER"
  | "CAT"
  | "ASSIGNMENT"
  | "OTHER";

type ResourceSourceType = "DIGITAL" | "IMAGE";

type ResourceUnit = {
  id: string;
  code: string;
  name: string;
};

type AcademicYear = {
  id: string;
  name: string;
};

type AcademicResource = {
  id: string;
  title: string;
  description: string | null;
  resourceType: ResourceType;
  sourceType: ResourceSourceType;
  unitId: string;
  unit: ResourceUnit;
  academicYear: AcademicYear;
  semester: number;
  digitalUrl?: string | null;
  fileName?: string | null;
  extractedText?: string | null;
  published: boolean;
  createdAt: string;
  updatedAt: string;
};

type ApiResponse<T> = {
  success: boolean;
  message?: string;
  data: T;
};

type ResourceCategory = "ALL" | ResourceType;

// ============================================================
// CONSTANTS
// ============================================================

const categories: {
  value: ResourceCategory;
  label: string;
}[] = [
  { value: "ALL", label: "All resources" },
  { value: "NOTES", label: "Notes" },
  { value: "PAST_PAPER", label: "Past papers" },
  { value: "CAT", label: "CATs" },
  { value: "ASSIGNMENT", label: "Assignments" },
  { value: "OTHER", label: "Other" },
];

const categoryStyles: Record<ResourceType, string> = {
  NOTES: "bg-blue-50 text-blue-700 border-blue-100",
  PAST_PAPER: "bg-amber-50 text-amber-700 border-amber-100",
  CAT: "bg-purple-50 text-purple-700 border-purple-100",
  ASSIGNMENT: "bg-green-50 text-green-700 border-green-100",
  OTHER: "bg-slate-100 text-slate-600 border-slate-200",
};

function getCategoryLabel(type: ResourceType) {
  return categories.find((category) => category.value === type)?.label
    ?? "Other";
}

function formatDate(date: string) {
  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Date unavailable";
  }

  return parsedDate.toLocaleDateString("en-KE", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

// ============================================================
// LOADING STATE
// ============================================================

function ResourcesSkeleton() {
  return (
    <div className="space-y-5" aria-busy="true" role="status">
      <div className="h-36 animate-pulse rounded-2xl bg-[#292469]/10" />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[1, 2, 3, 4].map((item) => (
          <div
            key={item}
            className="h-24 animate-pulse rounded-2xl bg-slate-100"
          />
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3].map((item) => (
          <div
            key={item}
            className="h-52 animate-pulse rounded-2xl bg-slate-100"
          />
        ))}
      </div>

      <span className="sr-only">Loading academic resources...</span>
    </div>
  );
}

// ============================================================
// EMPTY STATE
// ============================================================

function EmptyState({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-200 bg-white px-5 py-12 text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F1EAFE] text-2xl text-[#7651B7]">
        ▤
      </div>

      <h3 className="mt-4 text-sm font-bold text-[#292469]">
        {title}
      </h3>

      <p className="mx-auto mt-2 max-w-sm text-xs leading-6 text-slate-500">
        {description}
      </p>
    </div>
  );
}

// ============================================================
// RESOURCE PREVIEW
// ============================================================

function ResourcePreview({
  resource,
  onClose,
}: {
  resource: AcademicResource;
  onClose: () => void;
}) {
  const [copyMessage, setCopyMessage] = useState("");

  const handleCopyText = async () => {
    if (!resource.extractedText) return;

    try {
      await navigator.clipboard.writeText(resource.extractedText);
      setCopyMessage("Text copied successfully.");

      window.setTimeout(() => {
        setCopyMessage("");
      }, 2500);
    } catch {
      setCopyMessage("Unable to copy text. Please try again.");
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-sm sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="resource-preview-title"
        className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
      >
        <header className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-4 sm:px-6">
          <div className="min-w-0">
            <h2
              id="resource-preview-title"
              className="truncate text-sm font-bold text-[#292469] sm:text-base"
            >
              {resource.title}
            </h2>

            <p className="mt-1 text-[10px] text-slate-500">
              {resource.unit.code} · {resource.unit.name}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close preview"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-lg text-slate-600 transition hover:bg-slate-200"
          >
            ×
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-auto bg-slate-50">
          {resource.sourceType === "DIGITAL" ? (
            resource.digitalUrl ? (
              <iframe
                src={resource.digitalUrl}
                title={resource.title}
                className="h-[70vh] w-full bg-white"
              />
            ) : (
              <div className="p-8 text-center text-sm text-slate-500">
                The PDF file is currently unavailable.
              </div>
            )
          ) : (
            <div className="mx-auto max-w-3xl p-5 sm:p-8">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#9274D5]">
                      Extracted OCR content
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      Text extracted from the uploaded learning material.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleCopyText}
                    disabled={!resource.extractedText}
                    className="rounded-lg border border-[#EAE4F4] px-3 py-2 text-xs font-semibold text-[#292469] transition hover:bg-[#F8F6FC] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Copy text
                  </button>
                </div>

                {copyMessage && (
                  <p className="mt-3 text-xs text-green-700">
                    {copyMessage}
                  </p>
                )}

                <div className="mt-6 whitespace-pre-wrap break-words text-sm leading-8 text-slate-700">
                  {resource.extractedText?.trim() ||
                    "No extracted text is available for this resource."}
                </div>
              </div>
            </div>
          )}
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-4 py-3 sm:px-6">
          <span className="text-[10px] text-slate-400">
            Semester {resource.semester} · {resource.academicYear.name}
          </span>

          {resource.sourceType === "DIGITAL" &&
            resource.digitalUrl && (
              <a
                href={resource.digitalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-xl bg-[#292469] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#40358B]"
              >
                Open in new tab ↗
              </a>
            )}
        </footer>
      </section>
    </div>
  );
}

// ============================================================
// MAIN RESOURCES PAGE
// ============================================================

export default function StudentResourcesPage() {
  const {
    student,
    classData,
    isLoading: studentLoading,
    error: studentError,
    refreshStudent,
  } = useStudent();

  const [resources, setResources] = useState<AcademicResource[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] =
    useState<ResourceCategory>("ALL");
  const [selectedUnit, setSelectedUnit] = useState("ALL");

  const [selectedResource, setSelectedResource] =
    useState<AcademicResource | null>(null);

  // ----------------------------------------------------------
  // LOAD PUBLISHED RESOURCES
  // ----------------------------------------------------------

  const loadResources = useCallback(
    async (signal?: AbortSignal) => {
      try {
        setLoading(true);
        setError("");

        const response = await fetch("/api/resources/published", {
          method: "GET",
          cache: "no-store",
          signal,
        });

        const result: ApiResponse<AcademicResource[]> =
          await response.json();

        if (signal?.aborted) return;

        if (response.status === 401) {
          throw new Error(
            "Your session has expired. Please sign in again."
          );
        }

        if (!response.ok || !result.success) {
          throw new Error(
            result.message || "Unable to load academic resources."
          );
        }

        setResources(result.data ?? []);
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load academic resources."
        );
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    []
  );

  useEffect(() => {
    if (studentLoading || studentError || !classData?.id) return;

    const controller = new AbortController();

    // The callback manages request state after the effect starts the fetch.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadResources(controller.signal);

    return () => controller.abort();
  }, [
    studentLoading,
    studentError,
    classData?.id,
    loadResources,
  ]);

  // ----------------------------------------------------------
  // UNIQUE UNITS
  // ----------------------------------------------------------

  const units = useMemo(() => {
    const uniqueUnits = new Map<string, ResourceUnit>();

    resources.forEach((resource) => {
      uniqueUnits.set(resource.unit.id, resource.unit);
    });

    return Array.from(uniqueUnits.values()).sort((a, b) =>
      a.code.localeCompare(b.code)
    );
  }, [resources]);

  // ----------------------------------------------------------
  // RESOURCE COUNTS
  // ----------------------------------------------------------

  const categoryCounts = useMemo(() => {
    return {
      total: resources.length,
      notes: resources.filter(
        (resource) => resource.resourceType === "NOTES"
      ).length,
      pastPapers: resources.filter(
        (resource) => resource.resourceType === "PAST_PAPER"
      ).length,
      assessments: resources.filter(
        (resource) =>
          resource.resourceType === "CAT" ||
          resource.resourceType === "ASSIGNMENT"
      ).length,
    };
  }, [resources]);

  // ----------------------------------------------------------
  // FILTER AND SEARCH
  // ----------------------------------------------------------

  const filteredResources = useMemo(() => {
    const query = search.trim().toLowerCase();

    return resources.filter((resource) => {
      const matchesCategory =
        selectedCategory === "ALL" ||
        resource.resourceType === selectedCategory;

      const matchesUnit =
        selectedUnit === "ALL" ||
        resource.unitId === selectedUnit;

      const searchableContent = [
        resource.title,
        resource.description ?? "",
        resource.unit.code,
        resource.unit.name,
        resource.extractedText ?? "",
      ]
        .join(" ")
        .toLowerCase();

      const matchesSearch =
        !query || searchableContent.includes(query);

      return (
        matchesCategory &&
        matchesUnit &&
        matchesSearch
      );
    });
  }, [
    resources,
    selectedCategory,
    selectedUnit,
    search,
  ]);

  const clearFilters = () => {
    setSearch("");
    setSelectedCategory("ALL");
    setSelectedUnit("ALL");
  };

  const hasActiveFilters =
    search.trim() !== "" ||
    selectedCategory !== "ALL" ||
    selectedUnit !== "ALL";

  const displayError = studentError || error;

  // ----------------------------------------------------------
  // RENDER
  // ----------------------------------------------------------

  return (
    <DashboardShell
      role="STUDENT"
      title="Learning Resources"
      description="Notes, past papers and academic materials"
      userName={student?.name || "Student"}
    >
      <div className="mx-auto max-w-[1400px] space-y-5 sm:space-y-6">

        {/* PAGE HEADER */}

        <section>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#9274D5]">
            STUDENT PORTAL
          </p>

          <div className="mt-2 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-xl font-extrabold tracking-tight text-[#292469] sm:text-2xl">
                Learning Resources
              </h2>

              <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                Access your published academic materials in one place.
              </p>
            </div>

            {classData && (
              <div className="w-fit rounded-xl border border-[#EAE4F4] bg-white px-3 py-2.5 shadow-sm">
                <p className="text-[9px] font-semibold uppercase tracking-wide text-slate-400">
                  Your academic class
                </p>

                <p className="mt-1 text-xs font-bold text-[#292469]">
                  Year {classData.yearOfStudy} · Semester{" "}
                  {classData.semester}
                </p>
              </div>
            )}
          </div>
        </section>

        {/* LOADING */}

        {(studentLoading || loading) && !displayError && (
          <ResourcesSkeleton />
        )}

        {/* ERROR */}

        {!studentLoading && displayError && (
          <section className="rounded-2xl border border-red-100 bg-white p-6 text-center">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-red-50 text-lg font-bold text-red-600">
              !
            </div>

            <h3 className="mt-3 text-sm font-bold text-slate-800">
              Unable to load your resources
            </h3>

            <p className="mx-auto mt-2 max-w-lg text-xs text-slate-500">
              {displayError}
            </p>

            <button
              type="button"
              onClick={() => {
                if (studentError) {
                  void refreshStudent();
                } else {
                  void loadResources();
                }
              }}
              className="mt-5 rounded-xl bg-[#292469] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#40358B]"
            >
              Try again
            </button>
          </section>
        )}

        {/* RESOURCES CONTENT */}

        {!studentLoading &&
          !loading &&
          !displayError &&
          student &&
          classData && (
            <>
              {/* SUMMARY CARDS */}

              <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-2xl border border-[#EDE9F4] bg-white p-4 shadow-sm">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[10px] font-semibold text-slate-500 sm:text-xs">
                      All Resources
                    </p>
                    <span className="rounded-lg bg-[#F1EAFE] p-2 text-[#7651B7]">
                      ▤
                    </span>
                  </div>

                  <p className="mt-3 text-2xl font-extrabold text-[#292469]">
                    {categoryCounts.total}
                  </p>

                  <p className="mt-1 text-[10px] text-slate-400">
                    Published materials
                  </p>
                </div>

                <div className="rounded-2xl border border-[#EDE9F4] bg-white p-4 shadow-sm">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[10px] font-semibold text-slate-500 sm:text-xs">
                      Notes
                    </p>
                    <span className="rounded-lg bg-blue-50 p-2 text-blue-700">
                      ▧
                    </span>
                  </div>

                  <p className="mt-3 text-2xl font-extrabold text-[#292469]">
                    {categoryCounts.notes}
                  </p>

                  <p className="mt-1 text-[10px] text-slate-400">
                    Lecture materials
                  </p>
                </div>

                <div className="rounded-2xl border border-[#EDE9F4] bg-white p-4 shadow-sm">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[10px] font-semibold text-slate-500 sm:text-xs">
                      Past Papers
                    </p>
                    <span className="rounded-lg bg-amber-50 p-2 text-amber-700">
                      ▣
                    </span>
                  </div>

                  <p className="mt-3 text-2xl font-extrabold text-[#292469]">
                    {categoryCounts.pastPapers}
                  </p>

                  <p className="mt-1 text-[10px] text-slate-400">
                    Revision materials
                  </p>
                </div>

                <div className="rounded-2xl border border-[#EDE9F4] bg-white p-4 shadow-sm">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[10px] font-semibold text-slate-500 sm:text-xs">
                      Assessments
                    </p>
                    <span className="rounded-lg bg-green-50 p-2 text-green-700">
                      ✓
                    </span>
                  </div>

                  <p className="mt-3 text-2xl font-extrabold text-[#292469]">
                    {categoryCounts.assessments}
                  </p>

                  <p className="mt-1 text-[10px] text-slate-400">
                    CATs and assignments
                  </p>
                </div>
              </section>

              {/* SEARCH AND FILTERS */}

              <section className="rounded-2xl border border-[#EDE9F4] bg-white p-4 shadow-sm sm:p-5">
                <div className="flex flex-col gap-4">
                  <div>
                    <h3 className="text-sm font-bold text-[#292469]">
                      Find learning materials
                    </h3>

                    <p className="mt-1 text-[10px] text-slate-400">
                      Search by title, unit, description or extracted text.
                    </p>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="relative">
                      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                        ⌕
                      </span>

                      <input
                        type="search"
                        value={search}
                        onChange={(event) =>
                          setSearch(event.target.value)
                        }
                        placeholder="Search resources..."
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-9 pr-3 text-xs text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-[#9274D5] focus:bg-white focus:ring-2 focus:ring-[#9274D5]/10"
                      />
                    </div>

                    <select
                      value={selectedUnit}
                      onChange={(event) =>
                        setSelectedUnit(event.target.value)
                      }
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-xs text-slate-700 outline-none transition focus:border-[#9274D5] focus:bg-white"
                    >
                      <option value="ALL">All units</option>

                      {units.map((unit) => (
                        <option key={unit.id} value={unit.id}>
                          {unit.code} — {unit.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {categories.map((category) => (
                      <button
                        key={category.value}
                        type="button"
                        onClick={() =>
                          setSelectedCategory(category.value)
                        }
                        className={`rounded-full border px-3 py-2 text-[10px] font-semibold transition ${
                          selectedCategory === category.value
                            ? "border-[#292469] bg-[#292469] text-white"
                            : "border-slate-200 bg-white text-slate-600 hover:border-[#9274D5] hover:text-[#7651B7]"
                        }`}
                      >
                        {category.label}
                      </button>
                    ))}

                    {hasActiveFilters && (
                      <button
                        type="button"
                        onClick={clearFilters}
                        className="ml-auto text-[10px] font-bold text-red-600 hover:underline"
                      >
                        Clear filters
                      </button>
                    )}
                  </div>
                </div>
              </section>

              {/* RESOURCE LIST */}

              <section>
                <div className="mb-4 flex items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold text-[#292469]">
                      Available Resources
                    </h3>

                    <p className="mt-1 text-[10px] text-slate-400">
                      {filteredResources.length}{" "}
                      {filteredResources.length === 1
                        ? "resource"
                        : "resources"}{" "}
                      found
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => void loadResources()}
                    className="rounded-lg border border-[#EAE4F4] bg-white px-3 py-2 text-[10px] font-semibold text-[#292469] transition hover:bg-[#F8F6FC]"
                  >
                    ↻ Refresh
                  </button>
                </div>

                {filteredResources.length === 0 ? (
                  <EmptyState
                    title={
                      resources.length === 0
                        ? "No resources available yet"
                        : "No matching resources"
                    }
                    description={
                      resources.length === 0
                        ? "Your class representative has not published any learning materials yet. Check again later."
                        : "Try changing your search or filters to find the materials you need."
                    }
                  />
                ) : (
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {filteredResources.map((resource) => (
                      <article
                        key={resource.id}
                        className="flex flex-col rounded-2xl border border-[#EDE9F4] bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-[#D9C9F0] hover:shadow-md sm:p-5"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#F1EAFE] text-xl text-[#7651B7]">
                            {resource.sourceType === "DIGITAL"
                              ? "▤"
                              : "▧"}
                          </div>

                          <span
                            className={`rounded-full border px-2.5 py-1 text-[9px] font-bold ${categoryStyles[resource.resourceType]}`}
                          >
                            {getCategoryLabel(resource.resourceType)}
                          </span>
                        </div>

                        <div className="mt-4 flex-1">
                          <h4 className="line-clamp-2 text-sm font-bold leading-6 text-[#292469]">
                            {resource.title}
                          </h4>

                          <p className="mt-1 line-clamp-2 text-[11px] leading-5 text-slate-500">
                            {resource.description ||
                              "No description provided."}
                          </p>

                          <div className="mt-4 rounded-xl bg-slate-50 p-3">
                            <p className="text-[10px] font-bold text-slate-700">
                              {resource.unit.code}
                            </p>

                            <p className="mt-1 line-clamp-1 text-[10px] text-slate-500">
                              {resource.unit.name}
                            </p>
                          </div>

                          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[9px] text-slate-400">
                            <span>
                              Semester {resource.semester}
                            </span>

                            <span>•</span>

                            <span>
                              {resource.academicYear.name}
                            </span>

                            <span>•</span>

                            <span>
                              {formatDate(resource.createdAt)}
                            </span>
                          </div>
                        </div>

                        <div className="mt-5 border-t border-slate-100 pt-4">
                          {resource.sourceType === "DIGITAL" ? (
                            <div className="space-y-2">
                              <button
                                type="button"
                                disabled={!resource.digitalUrl}
                                onClick={() =>
                                  setSelectedResource(resource)
                                }
                                className="w-full rounded-xl bg-[#292469] px-4 py-3 text-xs font-semibold text-white transition hover:bg-[#40358B] disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                Open PDF Online ↗
                              </button>

                              {resource.digitalUrl && (
                                <a
                                  href={resource.digitalUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="block text-center text-[10px] font-semibold text-[#7651B7] hover:underline"
                                >
                                  Open in new tab
                                </a>
                              )}
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                setSelectedResource(resource)
                              }
                              className="w-full rounded-xl border border-[#DCD3ED] bg-[#F8F6FC] px-4 py-3 text-xs font-semibold text-[#292469] transition hover:bg-[#F1EAFE]"
                            >
                              Read Extracted Text →
                            </button>
                          )}
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            </>
          )}
      </div>

      {/* RESOURCE PREVIEW MODAL */}

      {selectedResource && (
        <ResourcePreview
          resource={selectedResource}
          onClose={() => setSelectedResource(null)}
        />
      )}
    </DashboardShell>
  );
}
