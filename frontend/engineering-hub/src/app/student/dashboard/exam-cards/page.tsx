
"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import DashboardShell from "@/components/dashboard/dashboard-shell";
import { useStudent } from "@/components/student/student-provider";

type ExamCard = {
  id: string;
  fileName: string;
  status: "SUBMITTED" | "PROCESSED";
  uploadedAt: string;
  updatedAt?: string;
};

type ApiResponse<T> = {
  success: boolean;
  message?: string;
  data: T;
};

const MAX_FILE_SIZE = 5 * 1024 * 1024;

function formatDate(dateString: string) {
  return new Date(dateString).toLocaleDateString("en-KE", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function StudentExamCardsPage() {
  const {
    student,
    classData,
    isLoading: studentLoading,
    error: studentError,
    refreshStudent,
  } = useStudent();

  const fileInputRef = useRef<HTMLInputElement>(null);

  const [examCards, setExamCards] = useState<ExamCard[]>([]);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadExamCards = useCallback(async (signal?: AbortSignal) => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/exam-cards/my", {
        method: "GET",
        cache: "no-store",
        signal,
      });

      const result =
        (await response.json()) as ApiResponse<ExamCard[]>;

      if (signal?.aborted) return;

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to load your exam cards."
        );
      }

      setExamCards(Array.isArray(result.data) ? result.data : []);
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        return;
      }

      setError(
        err instanceof Error
          ? err.message
          : "Unable to load your exam cards."
      );
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    if (studentLoading) return;

    if (studentError || !classData?.id) return;

    const controller = new AbortController();
    // The request updates loading/data state asynchronously; this effect owns its lifecycle.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadExamCards(controller.signal);

    return () => controller.abort();
  }, [
    studentLoading,
    studentError,
    classData?.id,
    loadExamCards,
  ]);

  function handleFileSelection(file?: File) {
    setError("");
    setSuccess("");

    if (!file) {
      setSelectedFile(null);
      return;
    }

    if (
      file.type !== "application/pdf" &&
      !file.name.toLowerCase().endsWith(".pdf")
    ) {
      setError("Only PDF exam cards are accepted.");
      setSelectedFile(null);
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setError("The selected file exceeds the 5 MB limit.");
      setSelectedFile(null);
      return;
    }

    setSelectedFile(file);
  }

  async function handleUpload() {
    if (!selectedFile) {
      setError("Please select your exam card PDF first.");
      return;
    }

    if (!classData?.id) {
      setError("Your class information is unavailable.");
      return;
    }

    try {
      setUploading(true);
      setError("");
      setSuccess("");

      const formData = new FormData();
      formData.append("file", selectedFile);

      const response = await fetch("/api/exam-cards", {
        method: "POST",
        body: formData,
      });

      const result =
        (await response.json()) as ApiResponse<ExamCard>;

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Failed to upload your exam card."
        );
      }

      setSelectedFile(null);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      setSuccess("Your exam card was uploaded successfully.");

      await loadExamCards();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "An unexpected error occurred during upload."
      );
    } finally {
      setUploading(false);
    }
  }

  const existingCard = examCards[0] ?? null;

  const displayError = studentError || error;

  return (
    <DashboardShell
      role="STUDENT"
      title="Exam Cards"
      description="Upload and manage your examination card"
      userName={student?.name || "Student"}
    >
      <div className="mx-auto max-w-[1400px] space-y-6">

        {/* PAGE HEADING */}
        <section>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#9274D5]">
            STUDENT PORTAL
          </p>

          <h2 className="mt-2 text-xl font-extrabold tracking-tight text-[#292469] sm:text-2xl">
            Exam Card Submission
          </h2>

          <p className="mt-1 text-xs text-slate-500 sm:text-sm">
            Submit your examination card securely through Engineering Hub.
          </p>
        </section>

        {/* CLASS INFORMATION */}
        {classData && (
          <section className="rounded-2xl border border-[#EDE9F4] bg-white p-4 shadow-sm sm:p-5">
            <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
              Your Academic Class
            </p>

            <h3 className="mt-2 text-sm font-bold text-[#292469]">
              {classData.programme.name}
            </h3>

            <p className="mt-1 text-xs text-slate-500">
              Year {classData.yearOfStudy} · Semester {classData.semester}
              {" · "}
              {classData.academicYear.name}
            </p>
          </section>
        )}

        {/* INSTRUCTIONS */}
        <section className="rounded-2xl border border-blue-100 bg-blue-50/70 p-4 sm:p-5">
          <div className="flex gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
              i
            </span>

            <div>
              <h3 className="text-xs font-bold text-blue-900">
                Before uploading
              </h3>

              <ul className="mt-2 space-y-1 text-[11px] leading-relaxed text-blue-800 sm:text-xs">
                <li>• Your exam card must be in PDF format.</li>
                <li>• Maximum file size is 5 MB.</li>
                <li>• Upload a clear and complete examination card.</li>
                <li>• Only one exam card is allowed for your class.</li>
              </ul>
            </div>
          </div>
        </section>

        {/* LOADING */}
        {(studentLoading || (Boolean(classData?.id) && loading)) && !displayError && (
          <section className="flex min-h-[220px] flex-col items-center justify-center rounded-2xl border border-[#EDE9F4] bg-white">
            <div className="h-9 w-9 animate-spin rounded-full border-4 border-[#E8E0F5] border-t-[#9274D5]" />

            <p className="mt-3 text-xs text-slate-500">
              Loading your exam card information...
            </p>
          </section>
        )}

        {/* ERROR */}
        {!studentLoading && displayError && (
          <section className="rounded-2xl border border-red-100 bg-white p-6 text-center">
            <h3 className="text-sm font-bold text-red-700">
              Unable to continue
            </h3>

            <p className="mt-2 text-xs text-slate-500">
              {displayError}
            </p>

            <button
              type="button"
              onClick={() => {
                if (studentError) {
                  void refreshStudent();
                } else {
                  void loadExamCards();
                }
              }}
              className="mt-4 rounded-xl bg-[#292469] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#40368D]"
            >
              Try again
            </button>
          </section>
        )}

        {/* SUCCESS */}
        {success && (
          <div
            role="status"
            className="rounded-xl border border-green-100 bg-green-50 px-4 py-3 text-xs font-medium text-green-700"
          >
            {success}
          </div>
        )}

        {/* UPLOAD SECTION */}
        {!studentLoading &&
          !loading &&
          !displayError &&
          !existingCard && (
            <section className="rounded-2xl border border-[#EDE9F4] bg-white p-5 shadow-sm sm:p-7">

              <div className="mb-5">
                <h3 className="text-sm font-bold text-[#292469]">
                  Upload Your Exam Card
                </h3>

                <p className="mt-1 text-xs text-slate-500">
                  Select your examination card from your device.
                </p>
              </div>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="flex w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#DCD5ED] bg-[#FAF9FD] px-4 py-10 text-center transition hover:border-[#9274D5] hover:bg-[#F6F3FC] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F0EAFE] text-2xl text-[#7651B7]">
                  ↑
                </span>

                <p className="mt-4 text-sm font-bold text-[#292469]">
                  Choose exam card PDF
                </p>

                <p className="mt-2 text-[11px] text-slate-500">
                  Click to browse files on your device
                </p>

                <p className="mt-2 text-[10px] font-medium text-slate-400">
                  PDF only · Maximum 5 MB
                </p>
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,application/pdf"
                className="hidden"
                onChange={(event) =>
                  handleFileSelection(event.target.files?.[0])
                }
              />

              {selectedFile && (
                <div className="mt-4 flex flex-col gap-3 rounded-xl border border-[#EDE9F4] bg-white p-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-red-50 text-xs font-bold text-red-600">
                      PDF
                    </span>

                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-slate-700">
                        {selectedFile.name}
                      </p>

                      <p className="mt-1 text-[10px] text-slate-400">
                        {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedFile(null);
                      if (fileInputRef.current) {
                        fileInputRef.current.value = "";
                      }
                    }}
                    disabled={uploading}
                    className="text-left text-xs font-semibold text-red-600 hover:underline sm:text-right"
                  >
                    Remove file
                  </button>
                </div>
              )}

              {error && (
                <p role="alert" className="mt-3 text-xs text-red-600">
                  {error}
                </p>
              )}

              <button
                type="button"
                onClick={handleUpload}
                disabled={!selectedFile || uploading}
                className="mt-5 w-full rounded-xl bg-[#292469] px-5 py-3 text-xs font-bold text-white transition hover:bg-[#40368D] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
              >
                {uploading ? "Uploading..." : "Submit Exam Card"}
              </button>
            </section>
          )}

        {/* EXISTING SUBMISSION */}
        {!studentLoading &&
          !loading &&
          !displayError &&
          existingCard && (
            <section className="rounded-2xl border border-[#EDE9F4] bg-white p-5 shadow-sm sm:p-7">

              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                    Your Submission
                  </p>

                  <h3 className="mt-2 text-sm font-bold text-[#292469]">
                    Exam Card Uploaded
                  </h3>

                  <p className="mt-1 text-xs text-slate-500">
                    Your exam card has been received.
                  </p>
                </div>

                <span
                  className={`w-fit rounded-full px-3 py-1.5 text-[10px] font-bold ${existingCard.status === "PROCESSED"
                    ? "bg-green-50 text-green-700"
                    : "bg-blue-50 text-blue-700"
                    }`}
                >
                  {existingCard.status}
                </span>
              </div>

              <div className="mt-6 flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50 p-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-red-50 text-xs font-bold text-red-600">
                  PDF
                </span>

                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-slate-700">
                    {existingCard.fileName}
                  </p>

                  <p className="mt-1 text-[10px] text-slate-400">
                    Uploaded {formatDate(existingCard.uploadedAt)}
                  </p>
                </div>
              </div>

              <div className="mt-5 rounded-xl bg-[#F8F6FC] p-4">
                <p className="text-xs font-bold text-[#292469]">
                  Submission information
                </p>

                <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
                  Your exam card is already registered for this class.
                  If you need to replace it, contact your class representative
                  or the relevant faculty administrator.
                </p>
              </div>
            </section>
          )}

      </div>
    </DashboardShell>
  );
}
