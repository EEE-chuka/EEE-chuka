
"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileText,
  RefreshCw,
  Search,
  Users,
} from "lucide-react";

import { useClassRep } from "@/components/class-rep/class-rep-provider";
import DashboardShell from "@/components/dashboard/dashboard-shell";

/* =========================================================
   TYPES
========================================================= */

type ExamCard = {
  id: string;
  fileName: string;
  uploadedAt: string;
  status: string;
  student: {
    name: string;
    registrationNumber: string;
  };
};

type ApiResponse<T> = {
  success: boolean;
  message?: string;
  data: T;
};

type DownloadResponse = {
  downloadUrl: string;
  expiresIn: number;
};

/* =========================================================
   HELPERS
========================================================= */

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
  if (!dateString) return "Unknown date";

  const date = new Date(dateString);

  if (Number.isNaN(date.getTime())) {
    return "Unknown date";
  }

  return date.toLocaleString("en-KE", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function ExamCardsSkeleton() {
  return (
    <div
      className="space-y-4"
      role="status"
      aria-busy="true"
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {[1, 2, 3].map((item) => (
          <div
            key={item}
            className="h-24 animate-pulse rounded-2xl border border-[#EDE9F4] bg-white"
          />
        ))}
      </div>

      <div className="h-72 animate-pulse rounded-2xl border border-[#EDE9F4] bg-white" />

      <span className="sr-only">
        Loading exam card submissions...
      </span>
    </div>
  );
}

/* =========================================================
   PAGE
========================================================= */

export default function ClassRepExamCardsPage() {
  const router = useRouter();

  const {
    classData,
    isLoading: classLoading,
    error: classError,
  } = useClassRep();

  const [examCards, setExamCards] = useState<ExamCard[]>([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [downloadingId, setDownloadingId] = useState("");

  const [downloadingAll, setDownloadingAll] = useState(false);

  /* -------------------------------------------------------
     LOAD EXAM CARDS
  ------------------------------------------------------- */

  const loadExamCards = useCallback(
    async (classListId: string, signal?: AbortSignal) => {
      if (!classListId) {
        throw new Error(
          "Your class information does not contain a class-list ID."
        );
      }

      const response = await fetch(
        `/api/exam-cards/class/${encodeURIComponent(classListId)}`,
        {
          method: "GET",
          cache: "no-store",
          signal,
        }
      );

      if (response.status === 401) {
        router.replace("/login");
        return;
      }

      if (response.status === 403) {
        throw new Error(
          "You do not have permission to view exam card submissions."
        );
      }

      const result = await readApiResponse<ExamCard[]>(response);

      if (signal?.aborted) return;

      setExamCards(
        Array.isArray(result) ? result : []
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

        await loadExamCards(classData.id, signal);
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
            : "Unable to load exam card submissions."
        );
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [classData, loadExamCards]
  );

  useEffect(() => {
    if (classLoading || classError || !classData?.id) return;

    const controller = new AbortController();

    // The loader updates React state after its asynchronous requests settle.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadPage(controller.signal);

    return () => controller.abort();
  }, [
    classLoading,
    classError,
    classData,
    loadPage,
  ]);

  const displayError = classError || error;

  /* -------------------------------------------------------
     REFRESH
  ------------------------------------------------------- */

  async function handleRefresh() {
    if (!classData?.id) return;

    await loadPage(undefined, true);
  }

  /* -------------------------------------------------------
     SEARCH AND FILTER
  ------------------------------------------------------- */

  const filteredCards = useMemo(() => {
    const query = search.trim().toLowerCase();

    return examCards.filter((card) => {
      const matchesSearch =
        !query ||
        card.student?.name?.toLowerCase().includes(query) ||
        card.student?.registrationNumber
          ?.toLowerCase()
          .includes(query) ||
        card.fileName?.toLowerCase().includes(query);

      const matchesStatus =
        statusFilter === "ALL" ||
        card.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [examCards, search, statusFilter]);

  /* -------------------------------------------------------
     INDIVIDUAL DOWNLOAD
  ------------------------------------------------------- */

  async function handleDownload(card: ExamCard) {
    try {
      setDownloadingId(card.id);
      setError("");
      setNotice("");

      const response = await fetch(
        `/api/exam-cards/${encodeURIComponent(card.id)}/download`,
        {
          method: "GET",
          cache: "no-store",
        }
      );

      if (response.status === 401) {
        router.replace("/login");
        return;
      }

      if (response.status === 403) {
        throw new Error(
          "You do not have permission to download this exam card."
        );
      }

      const result =
        await readApiResponse<DownloadResponse>(response);

      if (!result?.downloadUrl) {
        throw new Error(
          "The download link could not be generated."
        );
      }

      const link = document.createElement("a");
      link.href = result.downloadUrl;
      link.target = "_blank";
      link.rel = "noopener noreferrer";

      document.body.appendChild(link);
      link.click();
      link.remove();

      setNotice(
        `Download started for ${card.student.name}.`
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to download this exam card."
      );
    } finally {
      setDownloadingId("");
    }
  }

  /* -------------------------------------------------------
   BULK ZIP DOWNLOAD
------------------------------------------------------- */

  async function handleDownloadAll() {
    if (!classData?.id || submittedCount === 0) return;

    try {
      setDownloadingAll(true);
      setError("");
      setNotice("");

      const response = await fetch(
        `/api/exam-cards/class/${encodeURIComponent(
          classData.id
        )}/download`,
        {
          method: "GET",
          cache: "no-store",
        }
      );

      if (response.status === 401) {
        router.replace("/login");
        return;
      }

      if (!response.ok) {
        let message = "Unable to download the class exam cards.";

        try {
          const result = await response.json();
          message = result?.message || message;
        } catch {
          // Keep the default error message.
        }

        throw new Error(message);
      }

      const blob = await response.blob();

      if (!blob.size) {
        throw new Error("The ZIP file is empty.");
      }

      const downloadUrl = window.URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = downloadUrl;
      link.download = "exam-cards.zip";

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(downloadUrl);

      const fileCount = response.headers.get(
        "X-Exam-Card-Count"
      );

      setNotice(
        fileCount
          ? `ZIP download started. ${fileCount} exam cards included.`
          : "Class exam cards ZIP download started."
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to download class exam cards."
      );
    } finally {
      setDownloadingAll(false);
    }
  }

  /* -------------------------------------------------------
     STATISTICS
  ------------------------------------------------------- */

  const totalSubmissions = examCards.length;

  const submittedCount = examCards.filter(
    (card) => card.status === "SUBMITTED"
  ).length;

  /* -------------------------------------------------------
     LOADING STATE
  ------------------------------------------------------- */

  if (classLoading || (loading && !classError && Boolean(classData?.id))) {
    return (
      <DashboardShell
        role="CLASS_REP"
        title="Exam Cards"
        description="Manage student exam card submissions."
      >
        <ExamCardsSkeleton />
      </DashboardShell>
    );
  }

  /* -------------------------------------------------------
     MAIN PAGE
  ------------------------------------------------------- */

  return (
    <DashboardShell
      role="CLASS_REP"
      title="Exam Cards"
      description="Manage student exam card submissions."
    >
      <div className="mx-auto max-w-7xl space-y-6">

        {/* PAGE HEADER */}

        <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-xl font-bold text-[#292469] sm:text-2xl">
              Student Exam Cards
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              View and download exam cards submitted by your students.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={handleDownloadAll}
              disabled={
                downloadingAll ||
                submittedCount === 0 ||
                !classData?.id
              }
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#292469] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#40368D] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Download size={16} />

              {downloadingAll
                ? "Preparing ZIP..."
                : "Download All (ZIP)"}
            </button>

            <button
              type="button"
              onClick={handleRefresh}
              disabled={refreshing || !classData?.id}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#E5E0EF] bg-white px-4 py-2.5 text-sm font-semibold text-[#292469] transition hover:bg-[#F5F2FA] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RefreshCw
                size={16}
                className={refreshing ? "animate-spin" : ""}
              />

              {refreshing ? "Refreshing..." : "Refresh"}
            </button>
          </div>
        </section>

        {/* CLASS INFORMATION */}

        {classData && (
          <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#292469] via-[#40358B] to-[#7256B7] p-5 text-white shadow-sm sm:p-6">
            <div className="pointer-events-none absolute -right-10 -top-16 h-40 w-40 rounded-full border-[22px] border-white/5" />

            <div className="relative grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">

              <div>
                <p className="text-xs font-medium text-white/65">
                  Programme
                </p>

                <p className="mt-1 font-semibold">
                  {classData.programme.name}
                </p>

                <p className="text-xs text-white/65">
                  {classData.programme.code}
                </p>
              </div>

              <div>
                <p className="text-xs font-medium text-white/65">
                  Year of Study
                </p>

                <p className="mt-1 font-semibold">
                  Year {classData.yearOfStudy}
                </p>
              </div>

              <div>
                <p className="text-xs font-medium text-white/65">
                  Semester
                </p>

                <p className="mt-1 font-semibold">
                  Semester {classData.semester}
                </p>
              </div>

              <div>
                <p className="text-xs font-medium text-white/65">
                  Academic Year
                </p>

                <p className="mt-1 font-semibold">
                  {classData.academicYear.name}
                </p>
              </div>

            </div>
          </section>
        )}

        {/* ERROR */}

        {displayError && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            <AlertCircle
              size={19}
              className="mt-0.5 shrink-0"
            />

            <p className="flex-1">{displayError}</p>

            <button
              type="button"
              onClick={() => setError("")}
              aria-label="Dismiss error"
              className="shrink-0"
            >
              ×
            </button>
          </div>
        )}

        {/* SUCCESS NOTICE */}

        {notice && (
          <div
            role="status"
            className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700"
          >
            <CheckCircle2
              size={18}
              className="mt-0.5 shrink-0"
            />

            <p className="flex-1">{notice}</p>

            <button
              type="button"
              onClick={() => setNotice("")}
              aria-label="Dismiss notice"
              className="shrink-0"
            >
              ×
            </button>
          </div>
        )}

        {/* STATISTICS */}

        <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">

          <div className="rounded-2xl border border-[#EDE9F4] bg-white p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">
                  Total Submissions
                </p>

                <p className="mt-2 text-3xl font-bold text-[#292469]">
                  {totalSubmissions}
                </p>
              </div>

              <div className="rounded-xl bg-[#F0EDFA] p-3 text-[#292469]">
                <Users size={22} />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-[#EDE9F4] bg-white p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">
                  Submitted
                </p>

                <p className="mt-2 text-3xl font-bold text-emerald-600">
                  {submittedCount}
                </p>
              </div>

              <div className="rounded-xl bg-emerald-50 p-3 text-emerald-600">
                <CheckCircle2 size={22} />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-[#EDE9F4] bg-white p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">
                  Students Without a Submission
                </p>

                <p className="mt-2 text-3xl font-bold text-amber-600">
                  {Math.max(
                    0,
                    classData?.eligibleStudentCount ?? 0
                  ) - totalSubmissions < 0
                    ? 0
                    : Math.max(
                      0,
                      (classData?.eligibleStudentCount ?? 0) -
                      totalSubmissions
                    )}
                </p>
              </div>

              <div className="rounded-xl bg-amber-50 p-3 text-amber-600">
                <FileText size={22} />
              </div>
            </div>
          </div>

        </section>

        {/* SUBMISSIONS */}

        <section className="overflow-hidden rounded-2xl border border-[#EDE9F4] bg-white">

          {/* SECTION HEADER */}

          <div className="border-b border-[#EDE9F4] p-5">
            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">

              <div>
                <h2 className="text-lg font-bold text-[#292469]">
                  Exam Card Submissions
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Showing {filteredCards.length} of {totalSubmissions} submissions
                </p>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row">

                {/* SEARCH */}

                <div className="relative">
                  <Search
                    size={17}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    type="search"
                    value={search}
                    onChange={(event) =>
                      setSearch(event.target.value)
                    }
                    placeholder="Search students..."
                    className="w-full rounded-xl border border-[#E5E0EF] bg-white py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-[#9274D5] focus:ring-2 focus:ring-[#9274D5]/10 sm:w-64"
                  />
                </div>

                {/* STATUS FILTER */}

                <select
                  value={statusFilter}
                  onChange={(event) =>
                    setStatusFilter(event.target.value)
                  }
                  className="rounded-xl border border-[#E5E0EF] bg-white px-4 py-2.5 text-sm text-slate-700 outline-none focus:border-[#9274D5]"
                >
                  <option value="ALL">All statuses</option>
                  <option value="SUBMITTED">Submitted</option>
                </select>

              </div>
            </div>
          </div>

          {/* TABLE */}

          {filteredCards.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left">

                <thead className="bg-[#F8F6FB]">
                  <tr className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    <th className="px-5 py-4">Student</th>
                    <th className="px-5 py-4">Registration Number</th>
                    <th className="px-5 py-4">File</th>
                    <th className="px-5 py-4">Date Submitted</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4 text-right">Action</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#F0EDF5]">
                  {filteredCards.map((card) => (
                    <tr
                      key={card.id}
                      className="transition hover:bg-[#FBFAFD]"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F0EDFA] font-bold text-[#292469]">
                            {card.student?.name
                              ?.charAt(0)
                              ?.toUpperCase() || "S"}
                          </div>

                          <span className="font-semibold text-slate-800">
                            {card.student?.name || "Unknown student"}
                          </span>
                        </div>
                      </td>

                      <td className="px-5 py-4 text-sm font-medium text-slate-600">
                        {card.student?.registrationNumber || "N/A"}
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2 text-sm text-slate-600">
                          <FileText
                            size={17}
                            className="shrink-0 text-[#9274D5]"
                          />

                          <span className="max-w-[180px] truncate">
                            {card.fileName}
                          </span>
                        </div>
                      </td>

                      <td className="px-5 py-4 text-sm text-slate-500">
                        {formatDate(card.uploadedAt)}
                      </td>

                      <td className="px-5 py-4">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-100 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                          <CheckCircle2 size={13} />
                          {card.status.replaceAll("_", " ")}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleDownload(card)}
                          disabled={downloadingId === card.id}
                          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#292469] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#40368D] disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          <Download size={14} />

                          {downloadingId === card.id
                            ? "Preparing..."
                            : "Download"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>

              </table>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center px-5 py-16 text-center">

              <div className="mb-4 rounded-2xl bg-[#F0EDFA] p-4 text-[#9274D5]">
                <FileText size={32} />
              </div>

              <h3 className="text-lg font-bold text-slate-800">
                {examCards.length === 0
                  ? "No exam cards submitted yet"
                  : "No matching submissions"}
              </h3>

              <p className="mt-2 max-w-md text-sm text-slate-500">
                {examCards.length === 0
                  ? "Student exam card submissions will appear here when students start uploading their cards."
                  : "Try changing your search term or status filter."}
              </p>

              {(search || statusFilter !== "ALL") && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setStatusFilter("ALL");
                  }}
                  className="mt-4 text-sm font-semibold text-[#292469] hover:underline"
                >
                  Clear filters
                </button>
              )}

            </div>
          )}

        </section>



      </div>
    </DashboardShell>
  );
}
