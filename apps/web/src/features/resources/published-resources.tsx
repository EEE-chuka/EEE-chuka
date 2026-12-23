
"use client";

import { useEffect, useMemo, useState } from "react";
import { apiClient } from "@/lib/api/client";

type ResourceType =
  | "NOTES"
  | "PAST_PAPER"
  | "CAT"
  | "ASSIGNMENT"
  | "OTHER";

type Resource = {
  id: string;
  title: string;
  description?: string | null;
  resourceType: ResourceType;
  sourceType: "DIGITAL" | "IMAGE";
  semester: number;
  digitalUrl?: string | null;
  fileName?: string | null;
  extractedText?: string | null;
  createdAt: string;
  unit?: {
    id?: string;
    code?: string;
    name?: string;
  } | null;
  academicYear?: {
    id?: string;
    name?: string;
    year?: string | number;
    label?: string;
  } | null;
};

type ApiResponse = {
  success: boolean;
  data: Resource[];
};

const resourceTypes: { value: ResourceType | "ALL"; label: string }[] = [
  { value: "ALL", label: "All resources" },
  { value: "NOTES", label: "Lecture notes" },
  { value: "PAST_PAPER", label: "Past papers" },
  { value: "CAT", label: "CATs" },
  { value: "ASSIGNMENT", label: "Assignments" },
  { value: "OTHER", label: "Other" },
];

const typeLabels: Record<ResourceType, string> = {
  NOTES: "Lecture Notes",
  PAST_PAPER: "Past Paper",
  CAT: "CAT",
  ASSIGNMENT: "Assignment",
  OTHER: "Other",
};

function getUnitLabel(unit?: Resource["unit"]) {
  if (!unit) return "Unit details unavailable";

  return [unit.code, unit.name].filter(Boolean).join(" — ") ||
    "Unit details unavailable";
}

function getAcademicYearLabel(year?: Resource["academicYear"]) {
  if (!year) return "Academic year unavailable";

  return year.label ?? year.name ?? year.year?.toString() ??
    "Academic year unavailable";
}

export default function PublishedResources() {
  const [resources, setResources] = useState<Resource[]>([]);
  const [selectedType, setSelectedType] =
    useState<ResourceType | "ALL">("ALL");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadResources() {
      setLoading(true);
      setError("");

      try {
        const response = await apiClient<ApiResponse>(
          "/resources/published"
        );

        if (active) {
          setResources(response.data ?? []);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Could not load resources."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadResources();

    return () => {
      active = false;
    };
  }, []);

  const filteredResources = useMemo(() => {
    const query = search.trim().toLowerCase();

    return resources.filter((resource) => {
      const matchesType =
        selectedType === "ALL" ||
        resource.resourceType === selectedType;

      const searchableText = [
        resource.title,
        resource.description ?? "",
        resource.unit?.code ?? "",
        resource.unit?.name ?? "",
        typeLabels[resource.resourceType] ?? "",
      ]
        .join(" ")
        .toLowerCase();

      return matchesType && searchableText.includes(query);
    });
  }, [resources, selectedType, search]);

  return (
    <section className="space-y-6">
      <div>
        <p className="text-sm font-semibold uppercase tracking-wider text-indigo-600">
          Academics
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
          Learning Resources
        </h1>
        <p className="mt-2 text-slate-600">
          Find lecture notes, past papers, CATs and assignments
          for your units.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-[1fr_220px]">
        <input
          type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search resources or units..."
            aria-label="Search resources"
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 placeholder:text-slate-500 outline-none transition focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100"

        />

        <select
          value={selectedType}
          onChange={(event) =>
            setSelectedType(
              event.target.value as ResourceType | "ALL"
            )
          }
          aria-label="Filter by resource type"
          className="rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm text-slate-900 outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100"
        >
          {resourceTypes.map((type) => (
            <option key={type.value} value={type.value}>
              {type.label}
            </option>
          ))}
        </select>
      </div>

      {loading && (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-slate-600">
          Loading published resources...
        </div>
      )}

      {!loading && error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-5"
        >
          <p className="font-semibold text-red-800">
            Unable to load resources
          </p>
          <p className="mt-1 text-sm text-red-700">{error}</p>
          <p className="mt-2 text-xs text-red-700">
            Check your connection and API configuration.
          </p>
        </div>
      )}

      {!loading && !error && filteredResources.length === 0 && (
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-6 py-12 text-center">
          <h2 className="font-semibold text-slate-800">
            No resources found
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            {resources.length === 0
              ? "There are no published resources available yet."
              : "Try another search term or resource category."}
          </p>
        </div>
      )}

      {!loading && !error && filteredResources.length > 0 && (
        <>
          <p className="text-sm text-slate-500">
            {filteredResources.length} resource
            {filteredResources.length === 1 ? "" : "s"} found
          </p>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filteredResources.map((resource) => (
              <article
                key={resource.id}
                className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-indigo-200 hover:shadow-md"
              >
                <div className="flex items-start justify-between gap-3">
                  <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                    {typeLabels[resource.resourceType] ??
                      resource.resourceType}
                  </span>

                  <span className="text-xs text-slate-500">
                    Semester {resource.semester}
                  </span>
                </div>

                <h2 className="mt-4 text-lg font-bold text-slate-900">
                  {resource.title}
                </h2>

                <p className="mt-2 text-sm leading-6 text-slate-600">
                  {resource.description ||
                    "No description provided."}
                </p>

                <div className="mt-4 space-y-1 text-sm text-slate-500">
                  <p>{getUnitLabel(resource.unit)}</p>
                  <p>
                    Academic year:{" "}
                    {getAcademicYearLabel(resource.academicYear)}
                  </p>
                </div>

                <div className="mt-auto pt-5">
                  {resource.sourceType === "DIGITAL" &&
                    resource.digitalUrl && (
                      <a
                        href={resource.digitalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex w-full items-center justify-center rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700"
                      >
                        Open PDF
                      </a>
                    )}

                  {resource.sourceType === "IMAGE" &&
                    resource.extractedText && (
                      <details className="rounded-xl bg-slate-50 p-3">
                        <summary className="cursor-pointer text-sm font-semibold text-indigo-700">
                          Read extracted text
                        </summary>
                        <div className="mt-3 max-h-64 overflow-y-auto whitespace-pre-wrap text-sm leading-6 text-slate-700">
                          {resource.extractedText}
                        </div>
                      </details>
                    )}

                  {resource.sourceType === "IMAGE" &&
                    !resource.extractedText && (
                      <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-500">
                        Text is not available for this resource yet.
                      </p>
                    )}

                  {resource.sourceType === "DIGITAL" &&
                    !resource.digitalUrl && (
                      <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
                        The PDF link is currently unavailable.
                      </p>
                    )}
                </div>
              </article>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
