
"use client";

import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { apiClient } from "@/lib/api/client";

type ResourceType =
  | "NOTES"
  | "PAST_PAPER"
  | "CAT"
  | "ASSIGNMENT"
  | "OTHER";

type SourceType = "DIGITAL" | "IMAGE";

const resourceTypes: { value: ResourceType; label: string }[] = [
  { value: "NOTES", label: "Lecture notes" },
  { value: "PAST_PAPER", label: "Past paper" },
  { value: "CAT", label: "CAT" },
  { value: "ASSIGNMENT", label: "Assignment" },
  { value: "OTHER", label: "Other" },
];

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

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0] ?? null;

    setError("");
    setSuccess("");

    if (!selectedFile) {
      setFile(null);
      return;
    }

    const isPdf = selectedFile.type === "application/pdf";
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
      setError("Please select a JPEG, PNG, or WebP image.");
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

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!file) {
      setError("Please select a file to upload.");
      return;
    }

    if (!unitId.trim() || !academicYearId.trim()) {
      setError("Please provide both the Unit ID and Academic Year ID.");
      return;
    }

    setSubmitting(true);

    try {
      const formData = new FormData();

      formData.append("title", title.trim());
      formData.append("description", description.trim());
      formData.append("resourceType", resourceType);
      formData.append("sourceType", sourceType);
      formData.append("unitId", unitId.trim());
      formData.append("academicYearId", academicYearId.trim());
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
    "w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-500 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100";

  const labelClass = "mb-2 block text-sm font-semibold text-slate-700";

  return (
    <section className="mx-auto max-w-4xl space-y-6">
      <div>
        <p className="text-sm font-semibold uppercase tracking-wider text-indigo-600">
          Academics
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
          Upload a Resource
        </h1>
        <p className="mt-2 text-slate-600">
          Share useful learning materials with students. Every upload
          must be reviewed before publication.
        </p>
      </div>

      <div className="rounded-xl border border-indigo-100 bg-indigo-50 p-4">
        <p className="text-sm font-semibold text-indigo-900">
          Before you upload
        </p>
        <p className="mt-1 text-sm leading-6 text-indigo-800">
          Digital resources must be PDFs. Image resources must be
          JPEG, PNG, or WebP images. Maximum file size: 10 MB.
          Uploaded resources are not immediately visible to students.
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
          <label className={labelClass} htmlFor="resource-title">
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
          <label className={labelClass} htmlFor="resource-description">
            Description
          </label>
          <textarea
            id="resource-description"
            className={inputClass}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Briefly describe this learning material..."
            rows={3}
            maxLength={2000}
          />
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className={labelClass} htmlFor="resource-type">
              Resource category *
            </label>
            <select
              id="resource-type"
              className={inputClass}
              value={resourceType}
              onChange={(event) =>
                setResourceType(event.target.value as ResourceType)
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
            <label className={labelClass} htmlFor="source-type">
              Source format *
            </label>
            <select
              id="source-type"
              className={inputClass}
              value={sourceType}
              onChange={(event) =>
                handleSourceTypeChange(event.target.value as SourceType)
              }
            >
              <option value="DIGITAL">Digital PDF</option>
              <option value="IMAGE">Image (OCR workflow)</option>
            </select>
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className={labelClass} htmlFor="resource-unit">
              Unit ID *
            </label>
            <input
              id="resource-unit"
              className={inputClass}
              value={unitId}
              onChange={(event) => setUnitId(event.target.value)}
              placeholder="Enter the existing unit ID"
              required
            />
            <p className="mt-1 text-xs text-slate-500">
              Unit dropdown integration can be added when the units API is ready.
            </p>
          </div>

          <div>
            <label className={labelClass} htmlFor="academic-year">
              Academic Year ID *
            </label>
            <input
              id="academic-year"
              className={inputClass}
              value={academicYearId}
              onChange={(event) => setAcademicYearId(event.target.value)}
              placeholder="Enter the existing academic year ID"
              required
            />
          </div>
        </div>

        <div>
          <label className={labelClass} htmlFor="resource-semester">
            Semester *
          </label>
          <select
            id="resource-semester"
            className={inputClass}
            value={semester}
            onChange={(event) => setSemester(event.target.value)}
            required
          >
            <option value="1">Semester 1</option>
            <option value="2">Semester 2</option>
            <option value="3">Semester 3</option>
          </select>
        </div>

        <div>
          <label className={labelClass} htmlFor="resource-file">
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
            className="block w-full rounded-xl border border-slate-300 bg-white text-sm text-slate-700 file:mr-4 file:border-0 file:bg-indigo-50 file:px-4 file:py-3 file:font-semibold file:text-indigo-700 hover:file:bg-indigo-100"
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
          disabled={submitting}
          className="flex w-full items-center justify-center rounded-xl bg-indigo-600 px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto sm:min-w-48"
        >
          {submitting ? "Uploading..." : "Upload resource"}
        </button>
      </form>
    </section>
  );
}
