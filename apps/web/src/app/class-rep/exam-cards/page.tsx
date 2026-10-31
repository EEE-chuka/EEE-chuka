"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/features/auth/auth-context";
import { getMyClass } from "@/features/class-rep/api";
import {
  getClassExamCards,
  getExamCardDownload,
  type ExamCard,
  type ExamCardStatus,
} from "@/features/academics/exam-cards-api";

type StatusFilter = "ALL" | ExamCardStatus;

export default function ClassRepExamCardsPage() {
  const router = useRouter();
  const { user, loading: authLoading, isAuthenticated } = useAuth();

  const hasAccess =
    user?.organizationRoles?.includes("CLASS_REP") ||
    user?.platformRole === "SUPER_ADMIN";

  const [classListId, setClassListId] = useState("");
  const [cards, setCards] = useState<ExamCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] =
    useState<StatusFilter>("ALL");
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const loadCards = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      let assignedClassId = classListId;

      if (!assignedClassId) {
        const assignedClass = await getMyClass();

        if (!assignedClass?.id) {
          router.replace("/academics/class-register");
          return;
        }

        assignedClassId = assignedClass.id;
        setClassListId(assignedClassId);
      }

      const result = await getClassExamCards(assignedClassId);
      setCards(result);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load class exam cards.",
      );
    } finally {
      setLoading(false);
    }
  }, [classListId, router]);

  useEffect(() => {
    if (authLoading) return;

    if (!isAuthenticated || !user) {
      router.replace("/auth/student/login");
      return;
    }

    if (!hasAccess) {
      router.replace("/academics");
      return;
    }

    void loadCards();
  }, [authLoading, isAuthenticated, user, hasAccess, loadCards, router]);

  const submittedCount = cards.filter(
    (card) => card.status === "SUBMITTED",
  ).length;

  const processedCount = cards.filter(
    (card) => card.status === "PROCESSED",
  ).length;

  const filteredCards = useMemo(() => {
    const query = search.trim().toLowerCase();

    return cards
      .filter((card) => {
        const studentName = card.student?.name?.toLowerCase() ?? "";
        const registration =
          card.student?.registrationNumber?.toLowerCase() ?? "";
        const fileName = card.fileName.toLowerCase();

        const matchesSearch =
          !query ||
          studentName.includes(query) ||
          registration.includes(query) ||
          fileName.includes(query);

        const matchesStatus =
          statusFilter === "ALL" || card.status === statusFilter;

        return matchesSearch && matchesStatus;
      })
      .sort(
        (a, b) =>
          new Date(b.uploadedAt).getTime() -
          new Date(a.uploadedAt).getTime(),
      );
  }, [cards, search, statusFilter]);

  async function handleDownload(card: ExamCard) {
    try {
      setDownloadingId(card.id);
      setError("");

      const result = await getExamCardDownload(card.id);
      window.location.assign(result.downloadUrl);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to download this exam card.",
      );
    } finally {
      setDownloadingId(null);
    }
  }

  if (authLoading || loading) {
    return (
      <div className="flex min-h-[45vh] items-center justify-center">
        <div className="text-center">
          <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-indigo-100 border-t-[#29258F]" />
          <p className="mt-4 text-sm text-slate-500">
            Loading class exam cards...
          </p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !hasAccess) return null;

  return (
    <main className="space-y-7">
      <section className="rounded-2xl bg-gradient-to-br from-[#29258F] via-[#4544B6] to-[#6C7EEA] p-6 text-white shadow-sm sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-200">
          Class management
        </p>

        <div className="mt-3 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Exam Card Management
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-indigo-100">
              View student submissions, monitor processing status and download
              submitted exam cards.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void loadCards()}
            className="rounded-xl bg-white px-5 py-3 text-sm font-bold text-[#29258F] transition hover:bg-indigo-50"
          >
            Refresh submissions
          </button>
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      <section className="grid gap-4 sm:grid-cols-3">
        <SummaryCard
          label="Total submissions"
          value={cards.length}
          detail="Exam cards received"
        />
        <SummaryCard
          label="Awaiting processing"
          value={submittedCount}
          detail="Submitted by students"
        />
        <SummaryCard
          label="Processed"
          value={processedCount}
          detail="Successfully processed"
        />
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="grid gap-4 border-b border-slate-100 p-5 md:grid-cols-[1fr_220px] md:p-6">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Student submissions
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Search by student name, registration number or file name.
            </p>

            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search submissions..."
              className={fieldClass + " mt-3"}
            />
          </div>

          <div>
            <label className="text-sm font-semibold text-slate-700">
              Submission status
            </label>
            <select
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.target.value as StatusFilter)
              }
              className={fieldClass + " mt-2"}
            >
              <option value="ALL">All statuses</option>
              <option value="SUBMITTED">Submitted</option>
              <option value="PROCESSED">Processed</option>
            </select>
          </div>
        </div>

        {filteredCards.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-sm font-bold text-[#514BC1]">
              PDF
            </div>

            <h3 className="mt-4 font-bold text-slate-900">
              {cards.length === 0
                ? "No exam cards submitted"
                : "No matching submissions"}
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              {cards.length === 0
                ? "Student exam card submissions will appear here."
                : "Try changing your search or status filter."}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredCards.map((card) => (
              <article
                key={card.id}
                className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6"
              >
                <div className="flex min-w-0 items-start gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-sm font-bold text-[#514BC1]">
                    PDF
                  </div>

                  <div className="min-w-0">
                    <h3 className="break-all font-bold text-slate-900">
                      {card.student?.name || "Student name unavailable"}
                    </h3>

                    <p className="mt-1 text-sm text-slate-500">
                      Registration number:{" "}
                      {card.student?.registrationNumber || "Not provided"}
                    </p>

                    <p className="mt-1 break-all text-sm text-slate-600">
                      {card.fileName}
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      Uploaded: {formatDate(card.uploadedAt)}
                    </p>

                    <StatusBadge status={card.status} />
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
                    : "Download exam card"}
                </button>
              </article>
            ))}
          </div>
        )}

        <div className="border-t border-slate-100 bg-slate-50/70 px-5 py-4 sm:px-6">
          <p className="text-xs text-slate-500">
            Showing {filteredCards.length} of {cards.length} submissions
          </p>
        </div>
      </section>
    </main>
  );
}

const fieldClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-[#29258F] focus:ring-4 focus:ring-indigo-100";

function SummaryCard({
  label,
  value,
  detail,
}: {
  label: string;
  value: number;
  detail: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-sm font-medium text-slate-500">{label}</p>
      <p className="mt-3 text-3xl font-bold text-[#29258F]">{value}</p>
      <p className="mt-1 text-xs text-slate-500">{detail}</p>
    </div>
  );
}

function StatusBadge({ status }: { status: ExamCardStatus }) {
  const isProcessed = status === "PROCESSED";

  return (
    <span
      className={`mt-3 inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
        isProcessed
          ? "bg-emerald-50 text-emerald-700"
          : "bg-amber-50 text-amber-700"
      }`}
    >
      {isProcessed ? "Processed" : "Submitted · Awaiting processing"}
    </span>
  );
}

function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Date unavailable";

  return new Intl.DateTimeFormat("en-KE", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}