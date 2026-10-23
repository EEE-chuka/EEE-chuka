"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError } from "@/lib/api/client";
import {
  getExamCardDownload,
  getMyExamCards,
  uploadMyExamCard,
  type ExamCard,
} from "@/features/academics/exam-cards-api";

const MAX_FILE_SIZE = 5 * 1024 * 1024;

function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Date unavailable";

  return new Intl.DateTimeFormat("en-KE", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export default function StudentExamCardPage() {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [examCards, setExamCards] = useState<ExamCard[]>([]);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadExamCards = useCallback(async () => {
    setError("");

    try {
      const cards = await getMyExamCards();
      setExamCards(cards);
    } catch (err) {
      console.error("Failed to load exam cards:", err);
      setError(
        err instanceof Error ? err.message : "Unable to load your exam cards.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      void loadExamCards();
    });

    return () => cancelAnimationFrame(frame);
  }, [loadExamCards]);

  function handleFileChange(file: File | null) {
    setError("");
    setNotice("");

    if (!file) {
      setSelectedFile(null);
      return;
    }

    if (!file.name.toLowerCase().endsWith(".pdf")) {
      setSelectedFile(null);
      setError("Please select a PDF file.");
      return;
    }

    if (file.size === 0) {
      setSelectedFile(null);
      setError("The selected file is empty.");
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setSelectedFile(null);
      setError("The file exceeds the 5 MB limit.");
      return;
    }

    setSelectedFile(file);
  }

  async function handleUpload() {
    if (!selectedFile || uploading) return;

    setUploading(true);
    setError("");
    setNotice("");

    try {
      const uploadedCard = await uploadMyExamCard(selectedFile);

      setExamCards((current) => [
        uploadedCard,
        ...current.filter((card) => card.id !== uploadedCard.id),
      ]);

      setSelectedFile(null);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      setNotice("Your exam card was uploaded successfully.");
    } catch (err) {
      console.error("Exam card upload failed:", err);

      if (err instanceof ApiError && err.code === "EXAM_CARD_ALREADY_EXISTS") {
        setError("You have already uploaded an exam card for this class.");
        void loadExamCards();
      } else {
        setError(
          err instanceof Error
            ? err.message
            : "Upload failed. Please try again.",
        );
      }
    } finally {
      setUploading(false);
    }
  }

  async function handleDownload(card: ExamCard) {
    setDownloadingId(card.id);
    setError("");

    try {
      const result = await getExamCardDownload(card.id);
      window.location.assign(result.downloadUrl);
    } catch (err) {
      console.error("Exam card download failed:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Unable to download your exam card.",
      );
    } finally {
      setDownloadingId(null);
    }
  }

  return (
    <main className="min-h-screen bg-[#F5F8FC] px-4 py-8 text-[#172033] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        {/* Hero */}
        <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-[#29258F] via-[#514BC1] to-[#6C7EEA] p-6 text-white shadow-lg sm:p-9">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-blue-100">
            Academics
          </p>

          <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
            My Exam Card
          </h1>

          <p className="mt-3 max-w-2xl text-sm leading-6 text-blue-50 sm:text-base">
            Upload your exam card securely and keep track of your submission
            status. You can submit one exam card for each class.
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <div className="rounded-xl border border-white/20 bg-white/10 px-4 py-3">
              <p className="text-sm text-blue-100">Total submissions</p>
              <p className="mt-1 text-2xl font-bold">{examCards.length}</p>
            </div>

            <div className="rounded-xl border border-white/20 bg-white/10 px-4 py-3">
              <p className="text-sm text-blue-100">Processed</p>
              <p className="mt-1 text-2xl font-bold">
                {examCards.filter((card) => card.status === "PROCESSED").length}
              </p>
            </div>

            <div className="rounded-xl border border-white/20 bg-white/10 px-4 py-3">
              <p className="text-sm text-blue-100">Awaiting processing</p>
              <p className="mt-1 text-2xl font-bold">
                {examCards.filter((card) => card.status === "SUBMITTED").length}
              </p>
            </div>
          </div>
        </section>

        {/* Error and success messages */}
        {error && (
          <div
            role="alert"
            className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-5"
          >
            <h2 className="font-semibold text-red-800">Something went wrong</h2>
            <p className="mt-2 text-sm leading-6 text-red-700">{error}</p>
            <button
              type="button"
              onClick={() => void loadExamCards()}
              className="mt-3 rounded-xl bg-[#29258F] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#4039B0]"
            >
              Refresh submissions
            </button>
          </div>
        )}

        {notice && (
          <div
            role="status"
            className="mt-6 rounded-2xl border border-green-200 bg-green-50 p-5 text-sm text-green-800"
          >
            {notice}
          </div>
        )}

        {/* Upload panel */}
        <section className="mt-7 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Upload your exam card
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              Select a clear PDF of your exam card. The maximum permitted file
              size is 5 MB.
            </p>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,application/pdf"
            className="sr-only"
            aria-label="Choose exam card PDF"
            onChange={(event) =>
              handleFileChange(event.target.files?.[0] ?? null)
            }
          />

          <button
            type="button"
            onClick={() => {
              setError("");
              setNotice("");
              fileInputRef.current?.click();
            }}
            disabled={uploading}
            className="mt-5 flex min-h-48 w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed border-indigo-200 bg-[#F8F9FF] px-4 py-8 text-center transition hover:border-[#6C7EEA] hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-lg font-bold text-[#514BC1]">
              PDF
            </span>

            <span className="mt-4 font-semibold text-slate-800">
              {selectedFile
                ? "Choose a different file"
                : "Select your exam card"}
            </span>

            <span className="mt-1 text-sm text-slate-500">
              Browse files on your device
            </span>

            <span className="mt-3 text-xs text-slate-400">
              PDF format only · Maximum 5 MB
            </span>
          </button>

          {selectedFile && (
            <div className="mt-4 flex flex-col gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 items-start gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-xs font-bold text-[#514BC1]">
                  PDF
                </div>

                <div className="min-w-0">
                  <p className="break-all text-sm font-semibold text-slate-800">
                    {selectedFile.name}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedFile(null);
                    setError("");
                    if (fileInputRef.current) {
                      fileInputRef.current.value = "";
                    }
                  }}
                  disabled={uploading}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50"
                >
                  Remove
                </button>

                <button
                  type="button"
                  onClick={() => void handleUpload()}
                  disabled={uploading}
                  className="rounded-xl bg-[#29258F] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#4039B0] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {uploading ? "Uploading..." : "Upload exam card"}
                </button>
              </div>
            </div>
          )}

          <div className="mt-5 rounded-xl border border-indigo-100 bg-indigo-50/70 p-4">
            <p className="text-sm font-semibold text-[#29258F]">
              Before you upload
            </p>
            <ul className="mt-2 space-y-1.5 text-sm leading-6 text-slate-600">
              <li>Ensure your document is in PDF format.</li>
              <li>Check that the file is no larger than 5 MB.</li>
              <li>
                Verify that the uploaded document is your correct exam card.
              </li>
            </ul>
          </div>
        </section>

        {/* Submission history */}
        <section className="mt-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Your submissions
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                View your exam card and check its processing status.
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setLoading(true);
                void loadExamCards();
              }}
              disabled={loading}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-50"
            >
              {loading ? "Refreshing..." : "Refresh"}
            </button>
          </div>

          {loading ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
              <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-[#6C7EEA]/20 border-t-[#6C7EEA]" />
              <p className="mt-4 text-sm text-slate-600">
                Loading your exam cards...
              </p>
            </div>
          ) : examCards.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-[#514BC1]">
                <span className="text-lg font-bold">PDF</span>
              </div>

              <h3 className="mt-4 text-lg font-semibold text-slate-900">
                No exam cards submitted yet
              </h3>

              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
                Your submitted exam cards will appear here. Select your PDF
                above when you are ready to upload it.
              </p>
            </div>
          ) : (
            <div className="grid gap-4">
              {examCards.map((card) => (
                <article
                  key={card.id}
                  className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition duration-200 hover:border-indigo-200 hover:shadow-md sm:p-6"
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex min-w-0 items-start gap-4">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-sm font-bold tracking-wide text-[#514BC1]">
                        PDF
                      </div>

                      <div className="min-w-0">
                        <h3 className="break-all text-base font-bold text-slate-900 transition group-hover:text-[#514BC1]">
                          {card.fileName}
                        </h3>

                        <p className="mt-1 text-sm text-slate-500">
                          Submitted {formatDate(card.uploadedAt)}
                        </p>

                        {card.classList?.programme?.name && (
                          <p className="mt-1 text-sm text-slate-500">
                            {card.classList.programme.name}
                          </p>
                        )}

                        {card.classList?.academicYear?.name && (
                          <p className="mt-1 text-sm text-slate-500">
                            Academic year: {card.classList.academicYear.name}
                          </p>
                        )}

                        <span
                          className={`mt-3 inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                            card.status === "PROCESSED"
                              ? "bg-green-50 text-green-700"
                              : "bg-amber-50 text-amber-700"
                          }`}
                        >
                          {card.status === "PROCESSED"
                            ? "Processed"
                            : "Submitted · Awaiting processing"}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => void handleDownload(card)}
                      disabled={downloadingId === card.id}
                      className="shrink-0 rounded-xl bg-[#29258F] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#4039B0] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {downloadingId === card.id
                        ? "Preparing download..."
                        : "Download card"}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
