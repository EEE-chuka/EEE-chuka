
"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";

import { apiClient } from "@/lib/api/client";

type ResourceType =
  | "NOTES"
  | "PAST_PAPER"
  | "CAT"
  | "ASSIGNMENT"
  | "OTHER";

type SourceType = "DIGITAL" | "IMAGE";

type Unit = {
  id: string;
  code: string;
  name: string;
};

type ApiResponse<T> = {
  success?: boolean;
  data?: T;
  error?: {
    message?: string;
  };
};

type CurrentUser = {
  classListId?: string;
  classList?: {
    id?: string;
  };
  student?: {
    classListId?: string;
    classList?: {
      id?: string;
    };
  };
  user?: {
    classListId?: string;
    classList?: {
      id?: string;
    };
    student?: {
      classListId?: string;
      classList?: {
        id?: string;
      };
    };
  };
  data?: {
    classListId?: string;
    classList?: {
      id?: string;
    };
    student?: {
      classListId?: string;
      classList?: {
        id?: string;
      };
    };
  };
};

const resourceTypes: {
  value: ResourceType;
  label: string;
}[] = [
  { value: "NOTES", label: "Lecture notes" },
  { value: "PAST_PAPER", label: "Past paper" },
  { value: "CAT", label: "CAT" },
  { value: "ASSIGNMENT", label: "Assignment" },
  { value: "OTHER", label: "Other" },
];

function extractClassListId(
  response: ApiResponse<CurrentUser> | CurrentUser
): string | null {
  const outer = response as ApiResponse<CurrentUser>;
  const user = outer.data ?? (response as CurrentUser);

  const possibleIds = [
    user.classListId,
    user.classList?.id,
    user.student?.classListId,
    user.student?.classList?.id,
    user.user?.classListId,
    user.user?.classList?.id,
    user.user?.student?.classListId,
    user.user?.student?.classList?.id,
    user.data?.classListId,
    user.data?.classList?.id,
    user.data?.student?.classListId,
    user.data?.student?.classList?.id,
  ];

  return (
    possibleIds.find(
      (value): value is string =>
        typeof value === "string" && value.trim().length > 0
    ) ?? null
  );
}

function extractUnits(
  response: ApiResponse<Unit[] | { units?: Unit[] }> | Unit[]
): Unit[] {
  if (Array.isArray(response)) {
    return response;
  }

  const data = response.data;

  if (Array.isArray(data)) {
    return data;
  }

  if (data && !Array.isArray(data) && Array.isArray(data.units)) {
    return data.units;
  }

  return [];
}

export default function ResourceUploadForm() {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");

  const [resourceType, setResourceType] =
    useState<ResourceType>("NOTES");

  const [sourceType, setSourceType] =
    useState<SourceType>("DIGITAL");

  const [unitId, setUnitId] = useState("");
  const [academicYearId, setAcademicYearId] = useState("");
  const [semester, setSemester] = useState("1");
  const [file, setFile] = useState<File | null>(null);

  const [units, setUnits] = useState<Unit[]>([]);
  const [loadingUnits, setLoadingUnits] = useState(true);
  const [unitError, setUnitError] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadUnits = useCallback(async () => {
    setLoadingUnits(true);
    setUnitError("");
    setUnits([]);
    setUnitId("");

    try {
      const userResponse = await apiClient<
        ApiResponse<CurrentUser> | CurrentUser
      >("/auth/me");

      const classListId = extractClassListId(userResponse);

      if (!classListId) {
        throw new Error(
          "Your class could not be identified. Please check that your account is assigned to a class."
        );
      }

      const unitsResponse = await apiClient<
        ApiResponse<Unit[] | { units?: Unit[] }> | Unit[]
      >(`/units/class/${encodeURIComponent(classListId)}`);

      const fetchedUnits = extractUnits(unitsResponse).filter(
        (unit) =>
          typeof unit.id === "string" &&
          typeof unit.code === "string" &&
          typeof unit.name === "string"
      );

      setUnits(fetchedUnits);

      if (fetchedUnits.length === 0) {
        setUnitError(
          "No units were found for your class. Ask your class representative to check the class units."
        );
      }
    } catch (err) {
      setUnitError(
        err instanceof Error
          ? err.message
          : "Unable to load your class units."
      );
    } finally {
      setLoadingUnits(false);
    }
  }, []);

  useEffect(() => {
  const timeoutId = setTimeout(() => {
    void loadUnits();
  }, 0);

  return () => {
    clearTimeout(timeoutId);
  };
}, [loadUnits]);

  const handleFileChange = (
    event: ChangeEvent<HTMLInputElement>
  ) => {
    const selectedFile = event.target.files?.[0] ?? null;

    setError("");
    setSuccess("");

    if (!selectedFile) {
      setFile(null);
      return;
    }

    const isPdf =
      selectedFile.type === "application/pdf";

    const isImage = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ].includes(selectedFile.type);

    if (sourceType === "DIGITAL" && !isPdf) {
      setError("Digital resources must be PDF files.");
      setFile(null);
      event.target.value = "";
      return;
    }

    if (sourceType === "IMAGE" && !isImage) {
      setError(
        "Please select a JPEG, PNG, or WebP image."
      );
      setFile(null);
      event.target.value = "";
      return;
    }

    if (selectedFile.size > 10 * 1024 * 1024) {
      setError("The file must not exceed 10 MB.");
      setFile(null);
      event.target.value = "";
      return;
    }

    setFile(selectedFile);
  };

  const handleSourceTypeChange = (value: SourceType) => {
    setSourceType(value);
    setFile(null);
    setError("");
    setSuccess("");

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!title.trim()) {
      setError("Please enter a resource title.");
      return;
    }

    if (!file) {
      setError("Please select a file to upload.");
      return;
    }

    if (!unitId || !academicYearId.trim()) {
      setError(
        "Please select a unit and provide the Academic Year ID."
      );
      return;
    }

    if (!units.some((unit) => unit.id === unitId)) {
      setError(
        "Please select a valid unit from your class."
      );
      return;
    }

    setSubmitting(true);

    try {
      const formData = new FormData();

      formData.append("title", title.trim());
      formData.append("description", description.trim());
      formData.append("resourceType", resourceType);
      formData.append("sourceType", sourceType);
      formData.append("unitId", unitId);
      formData.append(
        "academicYearId",
        academicYearId.trim()
      );
      formData.append("semester", semester);
      formData.append("file", file);

      await apiClient("/resources", {
        method: "POST",
        body: formData,
      });

      setSuccess(
        "Resource uploaded successfully. It is awaiting administrator review."
      );

      setTitle("");
      setDescription("");
      setResourceType("NOTES");
      setSourceType("DIGITAL");
      setUnitId("");
      setAcademicYearId("");
      setSemester("1");
      setFile(null);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "The resource could not be uploaded."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    "w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-violet-500 focus:ring-2 focus:ring-violet-100 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500";

  const labelClass =
    "mb-2 block text-sm font-semibold text-slate-700";

  return (
    <section className="mx-auto max-w-4xl space-y-6">
      <div>
        <p className="text-sm font-semibold uppercase tracking-wider text-violet-600">
          Academics
        </p>

        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
          Upload a Resource
        </h1>

        <p className="mt-2 text-slate-600">
          Share useful learning materials with students.
          Every upload must be reviewed before publication.
        </p>
      </div>

      <div className="rounded-xl border border-violet-100 bg-violet-50 p-4">
        <p className="text-sm font-semibold text-violet-950">
          Before you upload
        </p>

        <p className="mt-1 text-sm leading-6 text-violet-900">
          Digital resources must be PDFs. Image resources
          must be JPEG, PNG, or WebP images. Maximum file
          size: 10 MB. Uploaded resources are not
          immediately visible to students.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
        >
          {error}
        </div>
      )}

      {success && (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800"
        >
          {success}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="space-y-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8"
      >
        <div>
          <label
            className={labelClass}
            htmlFor="resource-title"
          >
            Resource title *
          </label>

          <input
            id="resource-title"
            className={inputClass}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="e.g. Engineering Mathematics II Notes"
            required
            maxLength={200}
          />
        </div>

        <div>
          <label
            className={labelClass}
            htmlFor="resource-description"
          >
            Description
          </label>

          <textarea
            id="resource-description"
            className={inputClass}
            value={description}
            onChange={(event) =>
              setDescription(event.target.value)
            }
            placeholder="Briefly describe this learning material..."
            rows={3}
            maxLength={2000}
          />
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label
              className={labelClass}
              htmlFor="resource-type"
            >
              Resource category *
            </label>

            <select
              id="resource-type"
              className={inputClass}
              value={resourceType}
              onChange={(event) =>
                setResourceType(
                  event.target.value as ResourceType
                )
              }
            >
              {resourceTypes.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              className={labelClass}
              htmlFor="source-type"
            >
              Source format *
            </label>

            <select
              id="source-type"
              className={inputClass}
              value={sourceType}
              onChange={(event) =>
                handleSourceTypeChange(
                  event.target.value as SourceType
                )
              }
            >
              <option value="DIGITAL">Digital PDF</option>
              <option value="IMAGE">
                Image (OCR workflow)
              </option>
            </select>
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label
              className={labelClass}
              htmlFor="resource-unit"
            >
              Unit *
            </label>

            <select
              id="resource-unit"
              className={inputClass}
              value={unitId}
              onChange={(event) =>
                setUnitId(event.target.value)
              }
              disabled={loadingUnits || units.length === 0}
              required
            >
              <option value="">
                {loadingUnits
                  ? "Loading your class units..."
                  : units.length > 0
                    ? "Select a unit"
                    : "No units available"}
              </option>

              {units.map((unit) => (
                <option key={unit.id} value={unit.id}>
                  {unit.code} — {unit.name}
                </option>
              ))}
            </select>

            {loadingUnits && (
              <p className="mt-1 text-xs text-slate-500">
                Fetching units assigned to your class...
              </p>
            )}

            {!loadingUnits && unitError && (
              <div className="mt-2 space-y-2">
                <p className="text-xs leading-5 text-amber-700">
                  {unitError}
                </p>

                <button
                  type="button"
                  onClick={() => void loadUnits()}
                  className="text-sm font-semibold text-violet-700 underline underline-offset-2 hover:text-violet-900"
                >
                  Retry loading units
                </button>
              </div>
            )}

            {!loadingUnits && units.length > 0 && (
              <p className="mt-1 text-xs text-slate-500">
                Showing units returned for your class.
              </p>
            )}
          </div>

          <div>
            <label
              className={labelClass}
              htmlFor="academic-year"
            >
              Academic Year ID *
            </label>

            <input
              id="academic-year"
              className={inputClass}
              value={academicYearId}
              onChange={(event) =>
                setAcademicYearId(event.target.value)
              }
              placeholder="Enter the academic year ID"
              required
            />

            <p className="mt-1 text-xs text-slate-500">
              We can connect this field to the academic
              years API next.
            </p>
          </div>
        </div>

        <div>
          <label
            className={labelClass}
            htmlFor="resource-semester"
          >
            Semester *
          </label>

          <select
            id="resource-semester"
            className={inputClass}
            value={semester}
            onChange={(event) =>
              setSemester(event.target.value)
            }
            required
          >
            <option value="1">Semester 1</option>
            <option value="2">Semester 2</option>
            <option value="3">Semester 3</option>
          </select>
        </div>

        <div>
          <label
            className={labelClass}
            htmlFor="resource-file"
          >
            Select file *
          </label>

          <input
            ref={fileInputRef}
            id="resource-file"
            type="file"
            accept={
              sourceType === "DIGITAL"
                ? ".pdf,application/pdf"
                : ".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
            }
            onChange={handleFileChange}
            required
            className="block w-full rounded-xl border border-slate-300 bg-white text-sm text-slate-700 file:mr-4 file:border-0 file:bg-violet-50 file:px-4 file:py-3 file:font-semibold file:text-violet-700 hover:file:bg-violet-100"
          />

          <p className="mt-2 text-xs text-slate-500">
            {file
              ? `${file.name} · ${(file.size / (1024 * 1024)).toFixed(2)} MB`
              : sourceType === "DIGITAL"
                ? "Choose a PDF file, up to 10 MB."
                : "Choose a JPEG, PNG, or WebP image, up to 10 MB."}
          </p>
        </div>

        <button
          type="submit"
          disabled={
            submitting ||
            loadingUnits ||
            units.length === 0
          }
          className="flex w-full items-center justify-center rounded-xl bg-violet-600 px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto sm:min-w-48"
        >
          {submitting ? "Uploading..." : "Upload resource"}
        </button>
      </form>
    </section>
  );
}
