
"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";
import { useRouter } from "next/navigation";
import { useClassRep } from "@/components/class-rep/class-rep-provider";
import DashboardShell from "@/components/dashboard/dashboard-shell";
import {
  AlertCircle,
  ArrowUpRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock3,
  Download,
  Eye,
  FileImage,
  FilePlus2,
  FileText,
  Filter,
  GraduationCap,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";

/* =========================================================
   TYPES
========================================================= */

type Unit = {
  id: string;
  code: string;
  name: string;
};

type AcademicYear = {
  id: string;
  name: string;
  startYear?: number;
  endYear?: number;
};

type ResourceType =
  | "NOTES"
  | "PAST_PAPER"
  | "CAT"
  | "ASSIGNMENT"
  | "OTHER";

type SourceType = "DIGITAL" | "IMAGE";

type Resource = {
  id: string;
  title: string;
  description: string | null;
  resourceType: ResourceType;
  sourceType: SourceType;
  unitId: string;
  academicYearId: string;
  semester: number;
  originalFileName: string | null;
  originalUrl: string | null;
  extractedText: string | null;
  published: boolean;
  createdAt: string;
  updatedAt: string;
  unit: Unit;
  academicYear: AcademicYear;
};

type ApiResponse<T> = {
  success: boolean;
  message?: string;
  data: T;
};

/* =========================================================
   CONSTANTS & HELPERS
========================================================= */

const RESOURCE_TYPES: {
  value: ResourceType;
  label: string;
}[] = [
    { value: "NOTES", label: "Lecture notes" },
    { value: "PAST_PAPER", label: "Past papers" },
    { value: "CAT", label: "CATs" },
    { value: "ASSIGNMENT", label: "Assignments" },
    { value: "OTHER", label: "Other materials" },
  ];

function getResponseData<T>(response: unknown): T {
  const result = response as ApiResponse<T> & {
    data?: T | { data?: T };
  };

  if (
    result &&
    typeof result === "object" &&
    "data" in result
  ) {
    const data = result.data;

    if (
      data &&
      typeof data === "object" &&
      "data" in data
    ) {
      return (data as { data: T }).data;
    }

    return data as T;
  }

  return response as T;
}

async function readApiResponse<T>(
  response: Response
): Promise<T> {
  const result = await response.json();

  if (!response.ok || result?.success === false) {
    throw new Error(
      result?.message ||
      result?.error?.message ||
      "The request could not be completed."
    );
  }

  return getResponseData<T>(result);
}

function formatDate(dateString: string) {
  return new Date(dateString).toLocaleDateString("en-KE", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function resourceTypeLabel(type: ResourceType) {
  return (
    RESOURCE_TYPES.find((item) => item.value === type)?.label ??
    "Other materials"
  );
}

function getFileExtension(fileName: string | null) {
  if (!fileName) return "FILE";

  const extension = fileName.split(".").pop();

  return extension ? extension.toUpperCase() : "FILE";
}

function ResourceSkeleton() {
  return (
    <div className="space-y-4" role="status" aria-busy="true">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {[1, 2, 3].map((item) => (
          <div
            key={item}
            className="h-24 animate-pulse rounded-2xl border border-[#EDE9F4] bg-white"
          />
        ))}
      </div>

      {[1, 2, 3].map((item) => (
        <div
          key={item}
          className="flex animate-pulse items-center gap-4 rounded-2xl border border-[#EDE9F4] bg-white p-5"
        >
          <div className="h-12 w-12 rounded-xl bg-slate-100" />
          <div className="flex-1 space-y-3">
            <div className="h-4 w-1/3 rounded bg-slate-200" />
            <div className="h-3 w-1/2 rounded bg-slate-100" />
          </div>
          <div className="h-8 w-20 rounded-lg bg-slate-100" />
        </div>
      ))}

      <span className="sr-only">Loading academic resources...</span>
    </div>
  );
}

function StatusBadge({ published }: { published: boolean }) {
  return published ? (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-100 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
      <CheckCircle2 size={13} />
      Published
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-100 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">
      <Clock3 size={13} />
      Pending review
    </span>
  );
}

/* =========================================================
   PAGE
========================================================= */

export default function ClassRepResourcesPage() {
  const router = useRouter();

  // Class information comes from the shared dashboard provider.
  const {
    classData,
    isLoading: classLoading,
    error: classError,
  } = useClassRep();

  const [units, setUnits] = useState<Unit[]>([]);
  const [resources, setResources] = useState<Resource[]>([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [search, setSearch] = useState("");
  const [unitFilter, setUnitFilter] = useState("ALL");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [showUploadModal, setShowUploadModal] = useState(false);

  const [editingResource, setEditingResource] =
    useState<Resource | null>(null);

  const [viewingResource, setViewingResource] =
    useState<Resource | null>(null);

  const [busyResourceId, setBusyResourceId] = useState("");
  const [uploading, setUploading] = useState(false);
  const [savingText, setSavingText] = useState(false);

  const [uploadForm, setUploadForm] = useState({
    title: "",
    description: "",
    unitId: "",
    resourceType: "NOTES" as ResourceType,
    sourceType: "DIGITAL" as SourceType,
    file: null as File | null,
  });

  const [editedText, setEditedText] = useState("");

  /* -------------------------------------------------------
     LOAD DATA
  ------------------------------------------------------- */

  const loadResources = useCallback(
    async (classId: string, signal?: AbortSignal) => {
      const [unitsResponse, resourcesResponse] =
        await Promise.all([
          fetch(
            `/api/units/class/${encodeURIComponent(classId)}`,
            {
              method: "GET",
              cache: "no-store",
              signal,
            }
          ),

          fetch("/api/resources", {
            method: "GET",
            cache: "no-store",
            signal,
          }),
        ]);

      if (
        unitsResponse.status === 401 ||
        resourcesResponse.status === 401
      ) {
        router.replace("/login");
        return;
      }

      if (
        unitsResponse.status === 403 ||
        resourcesResponse.status === 403
      ) {
        throw new Error(
          "You do not have permission to access class units or academic resources."
        );
      }

      const [unitsResult, resourcesResult] = await Promise.all([
        readApiResponse<Unit[]>(unitsResponse),
        readApiResponse<Resource[]>(resourcesResponse),
      ]);

      if (signal?.aborted) return;

      setUnits(Array.isArray(unitsResult) ? unitsResult : []);

      setResources(
        Array.isArray(resourcesResult) ? resourcesResult : []
      );
    },
    [router]
  );

  const loadPage = useCallback(
    async (signal?: AbortSignal, isRefresh = false) => {
      if (!classData?.id) return;

      try {
        if (isRefresh) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }

        setError("");
        setNotice("");

        // The class overview is already available in shared context.
        // This page retrieves only units and academic resources.
        await loadResources(classData.id, signal);
      } catch (err) {
        if (
          err instanceof Error &&
          err.name === "AbortError"
        ) {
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
          setRefreshing(false);
        }
      }
    },
    [classData, loadResources]
  );

  useEffect(() => {
    if (classLoading || classError || !classData?.id) return;

    const controller = new AbortController();

    // The loader updates page state after its asynchronous requests settle.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadPage(controller.signal);

    return () => controller.abort();
  }, [classLoading, classError, classData, loadPage]);

  const displayError = classError || error;
  const isPageLoading = classLoading || (Boolean(classData?.id) && loading);

  const refreshResources = async () => {
    if (!classData) return;

    try {
      setRefreshing(true);
      setError("");

      await loadResources(classData.id);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to refresh resources."
      );
    } finally {
      setRefreshing(false);
    }
  };

  /* -------------------------------------------------------
     FILTERS & SUMMARY
  ------------------------------------------------------- */

  const filteredResources = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return resources.filter((resource) => {
      const matchesSearch =
        !normalizedSearch ||
        resource.title.toLowerCase().includes(normalizedSearch) ||
        resource.unit?.code
          ?.toLowerCase()
          .includes(normalizedSearch) ||
        resource.unit?.name
          ?.toLowerCase()
          .includes(normalizedSearch) ||
        resource.description
          ?.toLowerCase()
          .includes(normalizedSearch);

      const matchesUnit =
        unitFilter === "ALL" ||
        resource.unitId === unitFilter;

      const matchesType =
        typeFilter === "ALL" ||
        resource.resourceType === typeFilter;

      const matchesStatus =
        statusFilter === "ALL" ||
        (statusFilter === "PUBLISHED" && resource.published) ||
        (statusFilter === "UNPUBLISHED" && !resource.published);

      return (
        matchesSearch &&
        matchesUnit &&
        matchesType &&
        matchesStatus
      );
    });
  }, [
    resources,
    search,
    unitFilter,
    typeFilter,
    statusFilter,
  ]);

  const publishedCount = resources.filter(
    (resource) => resource.published
  ).length;

  const pendingCount = resources.length - publishedCount;

  /* -------------------------------------------------------
     UPLOAD
  ------------------------------------------------------- */

  const resetUploadForm = () => {
    setUploadForm({
      title: "",
      description: "",
      unitId: units[0]?.id ?? "",
      resourceType: "NOTES",
      sourceType: "DIGITAL",
      file: null,
    });
  };

  const openUploadModal = () => {
    resetUploadForm();
    setShowUploadModal(true);
  };

  const handleUpload = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!classData) return;

    if (!uploadForm.file) {
      setError("Please select a file to upload.");
      return;
    }

    if (!uploadForm.unitId) {
      setError("Please select a unit.");
      return;
    }

    if (uploadForm.file.size > 10 * 1024 * 1024) {
      setError("The selected file exceeds the 10 MB limit.");
      return;
    }

    const isPdf =
      uploadForm.file.type === "application/pdf" ||
      uploadForm.file.name.toLowerCase().endsWith(".pdf");

    const isImage = uploadForm.file.type.startsWith("image/");

    if (uploadForm.sourceType === "DIGITAL" && !isPdf) {
      setError("Digital resources must be uploaded as PDF files.");
      return;
    }

    if (uploadForm.sourceType === "IMAGE" && !isImage) {
      setError("Scanned resources must be uploaded as image files.");
      return;
    }

    try {
      setUploading(true);
      setError("");
      setNotice("");

      const formData = new FormData();

      formData.append("file", uploadForm.file);
      formData.append("title", uploadForm.title.trim());

      formData.append(
        "description",
        uploadForm.description.trim()
      );

      formData.append("resourceType", uploadForm.resourceType);
      formData.append("sourceType", uploadForm.sourceType);
      formData.append("unitId", uploadForm.unitId);

      formData.append(
        "academicYearId",
        classData.academicYear.id
      );

      formData.append("semester", String(classData.semester));

      const response = await fetch("/api/resources", {
        method: "POST",
        body: formData,
      });

      await readApiResponse<Resource>(response);

      setShowUploadModal(false);
      resetUploadForm();

      setNotice(
        "Resource uploaded successfully. It is waiting for review."
      );

      await loadResources(classData.id);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to upload the resource."
      );
    } finally {
      setUploading(false);
    }
  };

  /* -------------------------------------------------------
     RESOURCE ACTIONS
  ------------------------------------------------------- */

  const runResourceAction = async (
    resource: Resource,
    action:
      | "ocr"
      | "publish"
      | "unpublish"
      | "delete"
      | "delete-original"
  ) => {
    const actionLabels = {
      ocr: "process this image with OCR",
      publish: "publish this resource",
      unpublish: "unpublish this resource",
      delete: "permanently delete this resource",
      "delete-original": "delete the original uploaded image",
    };

    if (
      !window.confirm(
        `Are you sure you want to ${actionLabels[action]}?`
      )
    ) {
      return;
    }

    try {
      setBusyResourceId(resource.id);
      setError("");
      setNotice("");

      const paths: Record<typeof action, string> = {
        ocr: `/api/resources/${resource.id}/ocr`,
        publish: `/api/resources/${resource.id}/publish`,
        unpublish: `/api/resources/${resource.id}/unpublish`,
        delete: `/api/resources/${resource.id}`,
        "delete-original": `/api/resources/${resource.id}/original`,
      };

      const methods: Record<typeof action, string> = {
        ocr: "POST",
        publish: "PATCH",
        unpublish: "PATCH",
        delete: "DELETE",
        "delete-original": "DELETE",
      };

      const response = await fetch(paths[action], {
        method: methods[action],
      });

      await readApiResponse<unknown>(response);

      const messages: Record<typeof action, string> = {
        ocr: "OCR processing completed. Review the extracted text before publishing.",
        publish: "Resource published successfully.",
        unpublish: "Resource unpublished successfully.",
        delete: "Resource deleted successfully.",
        "delete-original": "Original image deleted successfully.",
      };

      setNotice(messages[action]);

      if (
        action === "delete" &&
        viewingResource?.id === resource.id
      ) {
        setViewingResource(null);
      }

      if (classData) {
        await loadResources(classData.id);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to complete the resource action."
      );
    } finally {
      setBusyResourceId("");
    }
  };

  /* -------------------------------------------------------
     OCR TEXT EDITING
  ------------------------------------------------------- */

  const openTextEditor = (resource: Resource) => {
    setEditingResource(resource);
    setEditedText(resource.extractedText ?? "");
  };

  const saveExtractedText = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (!editingResource) return;

    if (!editedText.trim()) {
      setError("Extracted text cannot be empty.");
      return;
    }

    try {
      setSavingText(true);
      setError("");
      setNotice("");

      const response = await fetch(
        `/api/resources/${editingResource.id}/text`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            extractedText: editedText,
          }),
        }
      );

      await readApiResponse<Resource>(response);

      setEditingResource(null);

      setNotice(
        "Extracted text saved. The resource remains unpublished for review."
      );

      if (classData) {
        await loadResources(classData.id);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save extracted text."
      );
    } finally {
      setSavingText(false);
    }
  };

  /* -------------------------------------------------------
     PAGE CONTENT
  ------------------------------------------------------- */

  return (
    <DashboardShell
      role="CLASS_REP"
      title="Academic Resources"
      description="Manage learning materials for your class"
      userName="Class Representative"
    >
      <div className="mx-auto max-w-7xl space-y-6">
        {/* Page heading */}
        <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="mb-2 flex items-center gap-2 text-sm font-medium text-[#6F6686]">
              <BookOpen size={16} />
              Class management
              <span className="text-slate-300">/</span>
              Resources
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-[#292469] sm:text-3xl">
              Academic Resources
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Upload, review and publish learning materials for your class.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={refreshResources}
              disabled={refreshing || loading}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#E5E1EF] bg-white px-4 py-2.5 text-sm font-semibold text-[#514A68] transition hover:bg-[#F7F5FB] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RefreshCw
                size={16}
                className={refreshing ? "animate-spin" : ""}
              />
              Refresh
            </button>

            <button
              type="button"
              onClick={openUploadModal}
              disabled={!classData || units.length === 0}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#292469] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#39328A] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Plus size={17} />
              Upload resource
            </button>
          </div>
        </section>

        {/* Alerts */}
        {displayError && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            <AlertCircle size={18} className="mt-0.5 shrink-0" />

            <p className="flex-1">{displayError}</p>

            <button
              type="button"
              onClick={() => setError("")}
              aria-label="Dismiss error"
            >
              <X size={17} />
            </button>
          </div>
        )}

        {notice && (
          <div
            role="status"
            className="flex items-start gap-3 rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
          >
            <CheckCircle2 size={18} className="mt-0.5 shrink-0" />

            <p className="flex-1">{notice}</p>

            <button
              type="button"
              onClick={() => setNotice("")}
              aria-label="Dismiss notification"
            >
              <X size={17} />
            </button>
          </div>
        )}

        {/* Class banner */}
        {classData && (
          <section className="overflow-hidden rounded-2xl bg-[#292469] p-5 text-white shadow-md sm:p-6">
            <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
              <div>
                <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.15em] text-white/65">
                  <GraduationCap size={15} />
                  Your assigned class
                </div>

                <h2 className="text-xl font-bold sm:text-2xl">
                  {classData.programme.name}
                </h2>

                <p className="mt-1 text-sm text-white/75">
                  {classData.programme.code}
                  {classData.programme.faculty?.name
                    ? ` • ${classData.programme.faculty.name}`
                    : ""}
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2 sm:gap-3">
                <div className="min-w-0 rounded-xl border border-white/10 bg-white/10 px-3 py-3 text-center">
                  <p className="text-[10px] font-medium uppercase tracking-wide text-white/65">
                    Year
                  </p>

                  <p className="mt-1 text-lg font-bold">
                    {classData.yearOfStudy}
                  </p>
                </div>

                <div className="min-w-0 rounded-xl border border-white/10 bg-white/10 px-3 py-3 text-center">
                  <p className="text-[10px] font-medium uppercase tracking-wide text-white/65">
                    Semester
                  </p>

                  <p className="mt-1 text-lg font-bold">
                    {classData.semester}
                  </p>
                </div>

                <div className="min-w-0 rounded-xl border border-white/10 bg-white/10 px-3 py-3 text-center">
                  <p className="text-[10px] font-medium uppercase tracking-wide text-white/65">
                    Academic year
                  </p>

                  <p className="mt-1 text-sm font-bold">
                    {classData.academicYear.name}
                  </p>
                </div>
              </div>
            </div>
          </section>
        )}

        {isPageLoading ? (
          <ResourceSkeleton />
        ) : (
          <>
            {/* Summary */}
            <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-[#EDE9F4] bg-white p-4 shadow-sm sm:p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-500">
                      Total resources
                    </p>

                    <p className="mt-2 text-3xl font-bold text-[#292469]">
                      {resources.length}
                    </p>
                  </div>

                  <div className="rounded-xl bg-[#F0EEFA] p-3 text-[#292469]">
                    <BookOpen size={22} />
                  </div>
                </div>

                <p className="mt-3 text-xs text-slate-400">
                  All materials uploaded for your class
                </p>
              </div>

              <div className="rounded-2xl border border-[#EDE9F4] bg-white p-4 shadow-sm sm:p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-500">
                      Published
                    </p>

                    <p className="mt-2 text-3xl font-bold text-emerald-700">
                      {publishedCount}
                    </p>
                  </div>

                  <div className="rounded-xl bg-emerald-50 p-3 text-emerald-700">
                    <CheckCircle2 size={22} />
                  </div>
                </div>

                <p className="mt-3 text-xs text-slate-400">
                  Available to students
                </p>
              </div>

              <div className="rounded-2xl border border-[#EDE9F4] bg-white p-4 shadow-sm sm:p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-500">
                      Pending review
                    </p>

                    <p className="mt-2 text-3xl font-bold text-amber-600">
                      {pendingCount}
                    </p>
                  </div>

                  <div className="rounded-xl bg-amber-50 p-3 text-amber-600">
                    <Clock3 size={22} />
                  </div>
                </div>

                <p className="mt-3 text-xs text-slate-400">
                  Not yet visible to students
                </p>
              </div>
            </section>

            {/* Resource list */}
            <section className="overflow-hidden rounded-2xl border border-[#EDE9F4] bg-white shadow-sm">
              <div className="border-b border-[#F0EDF5] p-4 sm:p-5">
                <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
                  <div>
                    <h2 className="text-lg font-bold text-[#292469]">
                      Your learning materials
                    </h2>

                    <p className="mt-1 text-sm text-slate-500">
                      {filteredResources.length} of {resources.length} resources
                    </p>
                  </div>

                  <div className="relative w-full lg:max-w-xs">
                    <Search
                      size={17}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />

                    <input
                      type="search"
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      placeholder="Search title, unit..."
                      className="w-full rounded-xl border border-[#E7E3EF] bg-[#FCFBFE] py-2.5 pl-10 pr-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-[#8179B9] focus:ring-2 focus:ring-[#292469]/10"
                    />
                  </div>
                </div>

                {/* Filters */}
                <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <div className="relative">
                    <Filter
                      size={15}
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />

                    <select
                      value={unitFilter}
                      onChange={(event) =>
                        setUnitFilter(event.target.value)
                      }
                      className="w-full appearance-none rounded-xl border border-[#E7E3EF] bg-white py-2.5 pl-9 pr-9 text-sm text-slate-700 outline-none focus:border-[#8179B9]"
                    >
                      <option value="ALL">All units</option>

                      {units.map((unit) => (
                        <option key={unit.id} value={unit.id}>
                          {unit.code}
                        </option>
                      ))}
                    </select>

                    <ChevronDown
                      size={15}
                      className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                  </div>

                  <div className="relative">
                    <select
                      value={typeFilter}
                      onChange={(event) =>
                        setTypeFilter(event.target.value)
                      }
                      className="w-full appearance-none rounded-xl border border-[#E7E3EF] bg-white px-3 py-2.5 pr-9 text-sm text-slate-700 outline-none focus:border-[#8179B9]"
                    >
                      <option value="ALL">All resource types</option>

                      {RESOURCE_TYPES.map((type) => (
                        <option key={type.value} value={type.value}>
                          {type.label}
                        </option>
                      ))}
                    </select>

                    <ChevronDown
                      size={15}
                      className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                  </div>

                  <div className="relative">
                    <select
                      value={statusFilter}
                      onChange={(event) =>
                        setStatusFilter(event.target.value)
                      }
                      className="w-full appearance-none rounded-xl border border-[#E7E3EF] bg-white px-3 py-2.5 pr-9 text-sm text-slate-700 outline-none focus:border-[#8179B9]"
                    >
                      <option value="ALL">All publication statuses</option>
                      <option value="PUBLISHED">Published</option>
                      <option value="UNPUBLISHED">Pending review</option>
                    </select>

                    <ChevronDown
                      size={15}
                      className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                  </div>
                </div>
              </div>

              {/* Resources */}
              <div className="divide-y divide-[#F1EEF6]">
                {filteredResources.length === 0 ? (
                  <div className="px-5 py-16 text-center">
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F1EFF9] text-[#292469]">
                      <FileText size={25} />
                    </div>

                    <h3 className="mt-4 font-semibold text-[#292469]">
                      {resources.length === 0
                        ? "No resources uploaded yet"
                        : "No matching resources"}
                    </h3>

                    <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500">
                      {resources.length === 0
                        ? "Upload lecture notes, past papers, CATs or other learning materials for your class."
                        : "Try changing your search or filters to find what you are looking for."}
                    </p>

                    {resources.length === 0 && (
                      <button
                        type="button"
                        onClick={openUploadModal}
                        disabled={units.length === 0}
                        className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#292469] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#39328A] disabled:opacity-50"
                      >
                        <Plus size={16} />
                        Upload your first resource
                      </button>
                    )}
                  </div>
                ) : (
                  filteredResources.map((resource) => {
                    const isBusy = busyResourceId === resource.id;

                    return (
                      <article
                        key={resource.id}
                        className="flex flex-col gap-4 p-4 transition hover:bg-[#FCFBFE] sm:flex-row sm:items-center sm:p-5"
                      >
                        <div
                          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${resource.sourceType === "IMAGE"
                              ? "bg-violet-50 text-violet-700"
                              : "bg-[#F0EEFA] text-[#292469]"
                            }`}
                        >
                          {resource.sourceType === "IMAGE" ? (
                            <FileImage size={22} />
                          ) : (
                            <FileText size={22} />
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="truncate font-semibold text-slate-800">
                              {resource.title}
                            </h3>

                            <StatusBadge published={resource.published} />
                          </div>

                          <p className="mt-1 line-clamp-1 text-sm text-slate-500">
                            {resource.description ||
                              "No description provided."}
                          </p>

                          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
                            <span className="font-semibold text-[#625B7C]">
                              {resource.unit?.code ?? "Unknown unit"}
                            </span>

                            <span>
                              {resourceTypeLabel(resource.resourceType)}
                            </span>

                            <span>
                              {resource.sourceType === "IMAGE"
                                ? "Scanned image"
                                : "PDF document"}
                            </span>

                            <span>{formatDate(resource.createdAt)}</span>
                          </div>

                          {resource.sourceType === "IMAGE" && (
                            <div className="mt-2 flex items-center gap-1.5 text-xs">
                              {resource.extractedText?.trim() ? (
                                <span className="inline-flex items-center gap-1 text-emerald-700">
                                  <Check size={13} />
                                  Digital text available
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-amber-700">
                                  <AlertCircle size={13} />
                                  OCR processing required
                                </span>
                              )}
                            </div>
                          )}
                        </div>

                        {/* Actions */}
                        <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                          <button
                            type="button"
                            onClick={() => setViewingResource(resource)}
                            title="View resource details"
                            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#E7E3EF] px-3 py-2 text-xs font-semibold text-[#514A68] transition hover:bg-[#F4F1FA]"
                          >
                            <Eye size={15} />
                            View
                          </button>

                          {resource.sourceType === "IMAGE" && (
                            <>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  runResourceAction(resource, "ocr")
                                }
                                title="Process image with OCR"
                                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-violet-100 bg-violet-50 px-3 py-2 text-xs font-semibold text-violet-700 transition hover:bg-violet-100 disabled:opacity-50"
                              >
                                {isBusy ? (
                                  <Loader2
                                    size={14}
                                    className="animate-spin"
                                  />
                                ) : (
                                  <Sparkles size={14} />
                                )}

                                OCR
                              </button>

                              {resource.extractedText?.trim() && (
                                <button
                                  type="button"
                                  onClick={() => openTextEditor(resource)}
                                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#E7E3EF] px-3 py-2 text-xs font-semibold text-[#514A68] transition hover:bg-[#F4F1FA]"
                                >
                                  <Pencil size={14} />
                                  Edit text
                                </button>
                              )}
                            </>
                          )}

                          {resource.published ? (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                runResourceAction(resource, "unpublish")
                              }
                              className="rounded-lg border border-amber-100 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-700 transition hover:bg-amber-100 disabled:opacity-50"
                            >
                              Unpublish
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={
                                isBusy ||
                                (resource.sourceType === "IMAGE" &&
                                  !resource.extractedText?.trim())
                              }
                              onClick={() =>
                                runResourceAction(resource, "publish")
                              }
                              title={
                                resource.sourceType === "IMAGE" &&
                                  !resource.extractedText?.trim()
                                  ? "Run OCR before publishing this image resource."
                                  : "Publish resource"
                              }
                              className="rounded-lg bg-[#292469] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#39328A] disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              Publish
                            </button>
                          )}

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              runResourceAction(resource, "delete")
                            }
                            title="Delete resource"
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-red-100 text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </article>
                    );
                  })
                )}
              </div>
            </section>

            {/* Workflow guidance */}
            <section className="rounded-2xl border border-[#E6E1F1] bg-[#F5F3FA] p-4 sm:p-5">
              <div className="flex items-start gap-3">
                <div className="rounded-xl bg-white p-2.5 text-[#292469] shadow-sm">
                  <Sparkles size={20} />
                </div>

                <div>
                  <h3 className="font-semibold text-[#292469]">
                    Resource publishing workflow
                  </h3>

                  <p className="mt-1 text-sm leading-relaxed text-slate-600">
                    PDF resources can be published after upload. Scanned
                    images must first be processed with OCR, reviewed and
                    corrected where necessary, then published. Students
                    receive the digital text from image resources, not the
                    original image.
                  </p>
                </div>
              </div>
            </section>
          </>
        )}
      </div>

      {/* =====================================================
          UPLOAD MODAL
      ===================================================== */}

      {showUploadModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-3 backdrop-blur-sm sm:p-6"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !uploading) {
              setShowUploadModal(false);
            }
          }}
        >
          <div className="my-auto w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#EEEAF4] px-5 py-4 sm:px-6">
              <div>
                <h2 className="text-lg font-bold text-[#292469]">
                  Upload academic resource
                </h2>

                <p className="mt-1 text-xs text-slate-500">
                  Add learning material for your assigned class.
                </p>
              </div>

              <button
                type="button"
                disabled={uploading}
                onClick={() => setShowUploadModal(false)}
                className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
                aria-label="Close upload form"
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={handleUpload} className="space-y-4 p-5 sm:p-6">
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Resource title *
                </label>

                <input
                  required
                  maxLength={150}
                  value={uploadForm.title}
                  onChange={(event) =>
                    setUploadForm((current) => ({
                      ...current,
                      title: event.target.value,
                    }))
                  }
                  placeholder="e.g. Introduction to Transformers"
                  className="w-full rounded-xl border border-[#E5E1ED] px-3.5 py-3 text-sm outline-none transition focus:border-[#8179B9] focus:ring-2 focus:ring-[#292469]/10"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Description
                </label>

                <textarea
                  rows={2}
                  maxLength={500}
                  value={uploadForm.description}
                  onChange={(event) =>
                    setUploadForm((current) => ({
                      ...current,
                      description: event.target.value,
                    }))
                  }
                  placeholder="Briefly describe this resource..."
                  className="w-full resize-y rounded-xl border border-[#E5E1ED] px-3.5 py-3 text-sm outline-none transition focus:border-[#8179B9] focus:ring-2 focus:ring-[#292469]/10"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                    Unit *
                  </label>

                  <select
                    required
                    value={uploadForm.unitId}
                    onChange={(event) =>
                      setUploadForm((current) => ({
                        ...current,
                        unitId: event.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-[#E5E1ED] bg-white px-3 py-3 text-sm outline-none focus:border-[#8179B9]"
                  >
                    <option value="">Select unit</option>

                    {units.map((unit) => (
                      <option key={unit.id} value={unit.id}>
                        {unit.code} — {unit.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                    Resource type *
                  </label>

                  <select
                    value={uploadForm.resourceType}
                    onChange={(event) =>
                      setUploadForm((current) => ({
                        ...current,
                        resourceType: event.target.value as ResourceType,
                      }))
                    }
                    className="w-full rounded-xl border border-[#E5E1ED] bg-white px-3 py-3 text-sm outline-none focus:border-[#8179B9]"
                  >
                    {RESOURCE_TYPES.map((type) => (
                      <option key={type.value} value={type.value}>
                        {type.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Upload format *
                </label>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      setUploadForm((current) => ({
                        ...current,
                        sourceType: "DIGITAL",
                        file: null,
                      }))
                    }
                    className={`rounded-xl border p-3 text-left transition ${uploadForm.sourceType === "DIGITAL"
                        ? "border-[#292469] bg-[#F3F1FA] ring-1 ring-[#292469]"
                        : "border-[#E5E1ED] hover:bg-slate-50"
                      }`}
                  >
                    <FileText
                      size={21}
                      className={
                        uploadForm.sourceType === "DIGITAL"
                          ? "text-[#292469]"
                          : "text-slate-400"
                      }
                    />

                    <p className="mt-2 text-sm font-semibold text-slate-800">
                      Digital PDF
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      Upload an existing PDF document.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setUploadForm((current) => ({
                        ...current,
                        sourceType: "IMAGE",
                        file: null,
                      }))
                    }
                    className={`rounded-xl border p-3 text-left transition ${uploadForm.sourceType === "IMAGE"
                        ? "border-[#292469] bg-[#F3F1FA] ring-1 ring-[#292469]"
                        : "border-[#E5E1ED] hover:bg-slate-50"
                      }`}
                  >
                    <FileImage
                      size={21}
                      className={
                        uploadForm.sourceType === "IMAGE"
                          ? "text-[#292469]"
                          : "text-slate-400"
                      }
                    />

                    <p className="mt-2 text-sm font-semibold text-slate-800">
                      Scanned image
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      Upload an image for OCR processing.
                    </p>
                  </button>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Select file *
                </label>

                <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#DCD6EA] bg-[#FCFBFE] px-4 py-6 text-center transition hover:border-[#8A82BE] hover:bg-[#F8F6FC]">
                  <div className="rounded-xl bg-[#F0EEFA] p-3 text-[#292469]">
                    <Upload size={22} />
                  </div>

                  <span className="mt-3 text-sm font-semibold text-slate-700">
                    {uploadForm.file
                      ? uploadForm.file.name
                      : "Choose a file to upload"}
                  </span>

                  <span className="mt-1 text-xs text-slate-400">
                    {uploadForm.sourceType === "DIGITAL"
                      ? "PDF documents only"
                      : "JPEG, PNG or WebP images"}
                    {" • "}Maximum 10 MB
                  </span>

                  <input
                    type="file"
                    required
                    accept={
                      uploadForm.sourceType === "DIGITAL"
                        ? "application/pdf,.pdf"
                        : "image/jpeg,image/png,image/webp"
                    }
                    className="sr-only"
                    onChange={(event) =>
                      setUploadForm((current) => ({
                        ...current,
                        file: event.target.files?.[0] ?? null,
                      }))
                    }
                  />
                </label>
              </div>

              <div className="rounded-xl border border-amber-100 bg-amber-50 px-3.5 py-3 text-xs leading-relaxed text-amber-800">
                Newly uploaded resources are saved as unpublished. You
                must review them before making them available to students.
              </div>

              <div className="flex flex-col-reverse gap-2 border-t border-[#EEEAF4] pt-4 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => setShowUploadModal(false)}
                  className="rounded-xl border border-[#E5E1ED] px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={uploading || units.length === 0}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#292469] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#39328A] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {uploading ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      Uploading...
                    </>
                  ) : (
                    <>
                      <FilePlus2 size={16} />
                      Upload resource
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =====================================================
          OCR TEXT EDITOR
      ===================================================== */}

      {editingResource && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-3 backdrop-blur-sm sm:p-6">
          <div className="my-auto flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#EEEAF4] px-5 py-4 sm:px-6">
              <div>
                <div className="flex items-center gap-2">
                  <Sparkles size={17} className="text-[#292469]" />

                  <h2 className="font-bold text-[#292469]">
                    Review extracted text
                  </h2>
                </div>

                <p className="mt-1 text-xs text-slate-500">
                  {editingResource.title}
                </p>
              </div>

              <button
                type="button"
                disabled={savingText}
                onClick={() => setEditingResource(null)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 disabled:opacity-50"
                aria-label="Close text editor"
              >
                <X size={19} />
              </button>
            </div>

            <form
              onSubmit={saveExtractedText}
              className="flex min-h-0 flex-1 flex-col"
            >
              <div className="flex-1 overflow-y-auto p-5 sm:p-6">
                <div className="mb-3 rounded-xl border border-blue-100 bg-blue-50 px-3.5 py-3 text-xs leading-relaxed text-blue-800">
                  OCR may contain spelling, formatting or recognition
                  errors. Review and correct the text before publishing.
                </div>

                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Extracted digital text
                </label>

                <textarea
                  autoFocus
                  required
                  value={editedText}
                  onChange={(event) =>
                    setEditedText(event.target.value)
                  }
                  rows={18}
                  className="w-full resize-y rounded-xl border border-[#E5E1ED] p-4 font-mono text-sm leading-relaxed text-slate-700 outline-none focus:border-[#8179B9] focus:ring-2 focus:ring-[#292469]/10"
                  placeholder="Extracted text will appear here after OCR processing..."
                />
              </div>

              <div className="flex flex-col-reverse gap-2 border-t border-[#EEEAF4] p-4 sm:flex-row sm:justify-between sm:px-6">
                <button
                  type="button"
                  disabled={savingText}
                  onClick={() => setEditingResource(null)}
                  className="rounded-xl border border-[#E5E1ED] px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={savingText || !editedText.trim()}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#292469] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#39328A] disabled:opacity-60"
                >
                  {savingText ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Check size={16} />
                      Save reviewed text
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =====================================================
          RESOURCE DETAILS
      ===================================================== */}

      {viewingResource && (
        <div className="fixed inset-0 z-[55] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-3 backdrop-blur-sm sm:p-6">
          <div className="my-auto max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
            <div className="flex items-start justify-between border-b border-[#EEEAF4] p-5 sm:p-6">
              <div className="flex min-w-0 items-start gap-3">
                <div className="rounded-xl bg-[#F0EEFA] p-3 text-[#292469]">
                  {viewingResource.sourceType === "IMAGE" ? (
                    <FileImage size={22} />
                  ) : (
                    <FileText size={22} />
                  )}
                </div>

                <div className="min-w-0">
                  <h2 className="break-words text-lg font-bold text-[#292469]">
                    {viewingResource.title}
                  </h2>

                  <p className="mt-1 text-xs text-slate-500">
                    {viewingResource.unit?.code} •{" "}
                    {resourceTypeLabel(viewingResource.resourceType)}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setViewingResource(null)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
                aria-label="Close resource details"
              >
                <X size={19} />
              </button>
            </div>

            <div className="space-y-5 p-5 sm:p-6">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge published={viewingResource.published} />

                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
                  {viewingResource.sourceType === "IMAGE"
                    ? "Scanned image"
                    : "Digital PDF"}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-[#F8F7FB] p-3">
                  <p className="text-xs text-slate-500">Academic year</p>

                  <p className="mt-1 text-sm font-semibold text-slate-800">
                    {viewingResource.academicYear?.name ?? "—"}
                  </p>
                </div>

                <div className="rounded-xl bg-[#F8F7FB] p-3">
                  <p className="text-xs text-slate-500">Semester</p>

                  <p className="mt-1 text-sm font-semibold text-slate-800">
                    {viewingResource.semester}
                  </p>
                </div>

                <div className="rounded-xl bg-[#F8F7FB] p-3">
                  <p className="text-xs text-slate-500">Uploaded</p>

                  <p className="mt-1 text-sm font-semibold text-slate-800">
                    {formatDate(viewingResource.createdAt)}
                  </p>
                </div>

                <div className="rounded-xl bg-[#F8F7FB] p-3">
                  <p className="text-xs text-slate-500">File type</p>

                  <p className="mt-1 text-sm font-semibold text-slate-800">
                    {getFileExtension(
                      viewingResource.originalFileName
                    )}
                  </p>
                </div>
              </div>

              {viewingResource.description && (
                <div>
                  <h3 className="text-sm font-semibold text-slate-700">
                    Description
                  </h3>

                  <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-slate-600">
                    {viewingResource.description}
                  </p>
                </div>
              )}

              {viewingResource.originalFileName && (
                <div className="flex items-center justify-between gap-3 rounded-xl border border-[#EAE6F1] p-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <FileText
                      size={20}
                      className="shrink-0 text-[#625B7C]"
                    />

                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-700">
                        {viewingResource.originalFileName}
                      </p>

                      <p className="text-xs text-slate-400">
                        Original uploaded file
                      </p>
                    </div>
                  </div>

                  {viewingResource.originalUrl && (
                    <a
                      href={viewingResource.originalUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#E5E1ED] px-3 py-2 text-xs font-semibold text-[#514A68] hover:bg-[#F4F1FA]"
                    >
                      <Download size={14} />
                      Open
                      <ArrowUpRight size={13} />
                    </a>
                  )}
                </div>
              )}

              {viewingResource.sourceType === "IMAGE" && (
                <div>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-slate-700">
                      Extracted digital text
                    </h3>

                    {viewingResource.extractedText?.trim() && (
                      <button
                        type="button"
                        onClick={() => {
                          setViewingResource(null);
                          openTextEditor(viewingResource);
                        }}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#292469] hover:underline"
                      >
                        <Pencil size={13} />
                        Edit text
                      </button>
                    )}
                  </div>

                  {viewingResource.extractedText?.trim() ? (
                    <div className="max-h-64 overflow-y-auto whitespace-pre-wrap rounded-xl border border-[#EAE6F1] bg-[#FCFBFE] p-4 text-sm leading-relaxed text-slate-700">
                      {viewingResource.extractedText}
                    </div>
                  ) : (
                    <div className="rounded-xl border border-dashed border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                      OCR has not been processed for this image yet.
                    </div>
                  )}
                </div>
              )}

              <div className="flex flex-col gap-2 border-t border-[#EEEAF4] pt-4 sm:flex-row sm:flex-wrap sm:justify-end">
                {viewingResource.sourceType === "IMAGE" &&
                  viewingResource.extractedText?.trim() && (
                    <button
                      type="button"
                      onClick={() =>
                        runResourceAction(
                          viewingResource,
                          "delete-original"
                        )
                      }
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-amber-200 px-4 py-2.5 text-sm font-semibold text-amber-700 hover:bg-amber-50"
                    >
                      <Trash2 size={15} />
                      Delete original image
                    </button>
                  )}

                <button
                  type="button"
                  onClick={() =>
                    runResourceAction(viewingResource, "delete")
                  }
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-100 px-4 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50"
                >
                  <Trash2 size={15} />
                  Delete resource
                </button>

                <button
                  type="button"
                  onClick={() => setViewingResource(null)}
                  className="rounded-xl bg-[#292469] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#39328A]"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}

