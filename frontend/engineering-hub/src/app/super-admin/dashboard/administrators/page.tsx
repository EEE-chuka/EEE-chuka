
"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Search,
  ShieldCheck,
  Users,
  RefreshCw,
  UserPlus,
  UserMinus,
  Loader2,
  X,
  AlertCircle,
  CheckCircle2,
  Mail,
  CalendarDays,
} from "lucide-react";

import DashboardShell from "@/components/dashboard/dashboard-shell";

type PlatformRole = "USER" | "ADMIN" | "SUPER_ADMIN";

type UserRecord = {
  id: string;
  name: string;
  email: string | null;
  platformRole: PlatformRole;
  createdAt: string;
  studentProfile?: {
    eligibleStudent?: {
      registrationNumber?: string;
      name?: string;
    } | null;
  } | null;
};

type ApiResponse<T> = {
  success: boolean;
  message?: string;
  data?: T;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

export default function AdministratorsPage() {
  const [administrators, setAdministrators] = useState<UserRecord[]>([]);
  const [candidates, setCandidates] = useState<UserRecord[]>([]);

  const [adminSearch, setAdminSearch] = useState("");
  const [candidateSearch, setCandidateSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [candidatesLoading, setCandidatesLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [selectedUser, setSelectedUser] =
    useState<UserRecord | null>(null);

  const [action, setAction] = useState<"PROMOTE" | "DEMOTE" | null>(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [totalAdministrators, setTotalAdministrators] = useState(0);

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const loadAdministrators = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const params = new URLSearchParams({
        platformRole: "ADMIN",
        page: String(page),
        limit: "20",
      });

      if (adminSearch.trim()) {
        params.set("search", adminSearch.trim());
      }

      const response = await fetch(
        `/api/super-admin/users?${params.toString()}`,
        { cache: "no-store" }
      );

      const result: ApiResponse<UserRecord[]> = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to load administrators."
        );
      }

      setAdministrators(result.data ?? []);
      setTotalAdministrators(result.pagination?.total ?? 0);
      setTotalPages(
        Math.max(1, result.pagination?.totalPages ?? 1)
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load administrators."
      );
    } finally {
      setLoading(false);
    }
  }, [adminSearch, page]);

  const loadCandidates = useCallback(async () => {
    try {
      setCandidatesLoading(true);

      const params = new URLSearchParams({
        page: "1",
        limit: "20",
      });

      if (candidateSearch.trim()) {
        params.set("search", candidateSearch.trim());
      }

      const response = await fetch(
        `/api/super-admin/users?${params.toString()}`,
        { cache: "no-store" }
      );

      const result: ApiResponse<UserRecord[]> = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to search users."
        );
      }

      // Only ordinary users can be promoted through this page.
      setCandidates(
        (result.data ?? []).filter(
          (user) => user.platformRole === "USER"
        )
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to search users."
      );
    } finally {
      setCandidatesLoading(false);
    }
  }, [candidateSearch]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadAdministrators();
    }, 300);

    return () => clearTimeout(timer);
  }, [loadAdministrators]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadCandidates();
    }, 300);

    return () => clearTimeout(timer);
  }, [loadCandidates]);

  function openConfirmation(
    user: UserRecord,
    nextAction: "PROMOTE" | "DEMOTE"
  ) {
    setSelectedUser(user);
    setAction(nextAction);
    setError("");
    setSuccess("");
  }

  function closeConfirmation() {
    if (saving) return;

    setSelectedUser(null);
    setAction(null);
  }

  async function updateAdministratorRole() {
    if (!selectedUser || !action) return;

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const platformRole =
        action === "PROMOTE" ? "ADMIN" : "USER";

      const response = await fetch(
        `/api/super-admin/users/${encodeURIComponent(selectedUser.id)}/platform-role`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ platformRole }),
        }
      );

      const result: ApiResponse<unknown> = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to update administrator role."
        );
      }

      setSuccess(
        action === "PROMOTE"
          ? `${selectedUser.name} is now an administrator.`
          : `${selectedUser.name} is no longer an administrator.`
      );

      setSelectedUser(null);
      setAction(null);

      await Promise.all([
        loadAdministrators(),
        loadCandidates(),
      ]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update administrator role."
      );
    } finally {
      setSaving(false);
    }
  }

  function initials(name: string) {
    return name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("");
  }

  return (
    <DashboardShell
      role="SUPER_ADMIN"
      title="Administrators"
      description="Manage administrator accounts and platform access."
      userName="Super Administrator"
    >
      <div className="mx-auto max-w-7xl space-y-6">

        {/* Heading */}
        <section>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#9274D5]">
            Platform administration
          </p>

          <h1 className="mt-1 text-2xl font-bold text-[#292469] sm:text-3xl">
            Administrators
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            Manage who has administrator access to Engineering Hub.
          </p>
        </section>

        {/* Notifications */}
        {error && (
          <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            {error}
          </div>
        )}

        {success && (
          <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
            <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
            {success}
          </div>
        )}

        {/* Summary */}
        <section className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-[#E9E3F5] bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-gray-500">
                Total administrators
              </p>

              <span className="rounded-xl bg-[#F0ECFA] p-2.5 text-[#51418D]">
                <ShieldCheck size={21} />
              </span>
            </div>

            <p className="mt-4 text-3xl font-bold text-[#292469]">
              {totalAdministrators}
            </p>

            <p className="mt-1 text-xs text-gray-400">
              Accounts with ADMIN platform role
            </p>
          </div>

          <div className="rounded-2xl border border-[#E9E3F5] bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-gray-500">
                Results on this page
              </p>

              <span className="rounded-xl bg-indigo-50 p-2.5 text-indigo-700">
                <Users size={21} />
              </span>
            </div>

            <p className="mt-4 text-3xl font-bold text-[#292469]">
              {administrators.length}
            </p>

            <p className="mt-1 text-xs text-gray-400">
              Currently displayed accounts
            </p>
          </div>
        </section>

        {/* Administrator directory */}
        <section className="overflow-hidden rounded-2xl border border-[#E9E3F5] bg-white shadow-sm">

          <div className="flex flex-col justify-between gap-4 border-b border-[#F0EDF5] p-5 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-lg font-bold text-[#292469]">
                Administrator directory
              </h2>

              <p className="mt-1 text-sm text-gray-500">
                View and manage existing administrators.
              </p>
            </div>

            <button
              type="button"
              onClick={() => void loadAdministrators()}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#DCD5ED] px-4 py-2.5 text-sm font-semibold text-[#51418D] hover:bg-[#F7F5FB] disabled:opacity-50"
            >
              <RefreshCw
                size={16}
                className={loading ? "animate-spin" : ""}
              />
              Refresh
            </button>
          </div>

          <div className="border-b border-[#F0EDF5] p-5">
            <div className="relative max-w-xl">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />

              <input
                type="search"
                value={adminSearch}
                onChange={(event) => {
                  setAdminSearch(event.target.value);
                  setPage(1);
                }}
                placeholder="Search administrators by name, email or registration number..."
                className="w-full rounded-xl border border-gray-200 bg-[#FCFBFE] py-3 pl-10 pr-4 text-sm outline-none focus:border-[#9274D5] focus:ring-2 focus:ring-[#9274D5]/15"
              />
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center gap-3 p-12 text-sm text-gray-500">
              <Loader2 size={20} className="animate-spin" />
              Loading administrators...
            </div>
          ) : administrators.length === 0 ? (
            <div className="p-12 text-center">
              <ShieldCheck
                size={38}
                className="mx-auto text-[#B7ADD3]"
              />

              <h3 className="mt-3 font-semibold text-[#292469]">
                No administrators found
              </h3>

              <p className="mt-1 text-sm text-gray-500">
                Try another search or promote a user below.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#F0EDF5]">
              {administrators.map((admin) => (
                <div
                  key={admin.id}
                  className="flex flex-col justify-between gap-4 p-5 transition hover:bg-[#FCFBFE] sm:flex-row sm:items-center"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#F0ECFA] text-sm font-bold text-[#51418D]">
                      {initials(admin.name || "A")}
                    </div>

                    <div className="min-w-0">
                      <p className="font-semibold text-gray-800">
                        {admin.name}
                      </p>

                      <p className="mt-1 flex items-center gap-1.5 break-all text-xs text-gray-500">
                        <Mail size={13} />
                        {admin.email || "No email address"}
                      </p>

                      {admin.studentProfile?.eligibleStudent?.registrationNumber && (
                        <p className="mt-1 text-xs text-gray-500">
                          Reg. No:{" "}
                          {admin.studentProfile.eligibleStudent.registrationNumber}
                        </p>
                      )}

                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <span className="rounded-lg bg-[#292469] px-2.5 py-1 text-[11px] font-semibold text-white">
                          ADMIN
                        </span>

                        <span className="inline-flex items-center gap-1 text-[11px] text-gray-400">
                          <CalendarDays size={12} />
                          Joined{" "}
                          {new Date(admin.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => openConfirmation(admin, "DEMOTE")}
                    className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-rose-200 px-4 py-2.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-50 sm:self-center"
                  >
                    <UserMinus size={15} />
                    Remove administrator
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="flex flex-col justify-between gap-3 border-t border-[#F0EDF5] px-5 py-4 sm:flex-row sm:items-center">
            <p className="text-xs text-gray-500">
              Page {page} of {totalPages} · {totalAdministrators} administrators
            </p>

            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1 || loading}
                onClick={() => setPage((current) => current - 1)}
                className="rounded-lg border border-gray-200 px-4 py-2 text-xs font-semibold text-gray-600 disabled:opacity-40"
              >
                Previous
              </button>

              <button
                type="button"
                disabled={page >= totalPages || loading}
                onClick={() => setPage((current) => current + 1)}
                className="rounded-lg border border-gray-200 px-4 py-2 text-xs font-semibold text-gray-600 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        </section>

        {/* Promote users */}
        <section className="overflow-hidden rounded-2xl border border-[#E9E3F5] bg-white shadow-sm">
          <div className="border-b border-[#F0EDF5] p-5">
            <div className="flex items-center gap-3">
              <span className="rounded-xl bg-emerald-50 p-2.5 text-emerald-700">
                <UserPlus size={21} />
              </span>

              <div>
                <h2 className="text-lg font-bold text-[#292469]">
                  Promote a user
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  Search existing accounts and grant administrator access.
                </p>
              </div>
            </div>

            <div className="relative mt-5 max-w-xl">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />

              <input
                type="search"
                value={candidateSearch}
                onChange={(event) => setCandidateSearch(event.target.value)}
                placeholder="Search users by name, email or registration number..."
                className="w-full rounded-xl border border-gray-200 bg-[#FCFBFE] py-3 pl-10 pr-4 text-sm outline-none focus:border-[#9274D5]"
              />
            </div>
          </div>

          {candidatesLoading ? (
            <div className="flex items-center justify-center gap-3 p-10 text-sm text-gray-500">
              <Loader2 size={19} className="animate-spin" />
              Searching users...
            </div>
          ) : candidates.length === 0 ? (
            <div className="p-8 text-center">
              <Users size={30} className="mx-auto text-[#B7ADD3]" />

              <p className="mt-3 text-sm font-semibold text-[#292469]">
                No eligible promotion candidates found
              </p>

              <p className="mt-1 text-xs text-gray-500">
                Search for a user account to promote.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#F0EDF5]">
              {candidates.map((user) => (
                <div
                  key={user.id}
                  className="flex flex-col justify-between gap-3 p-5 sm:flex-row sm:items-center"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gray-100 text-sm font-bold text-gray-600">
                      {initials(user.name || "U")}
                    </div>

                    <div className="min-w-0">
                      <p className="font-semibold text-gray-800">
                        {user.name}
                      </p>

                      <p className="mt-1 break-all text-xs text-gray-500">
                        {user.email || "No email address"}
                      </p>

                      {user.studentProfile?.eligibleStudent?.registrationNumber && (
                        <p className="mt-1 text-xs text-gray-500">
                          Reg. No:{" "}
                          {user.studentProfile.eligibleStudent.registrationNumber}
                        </p>
                      )}

                      <span className="mt-2 inline-block rounded-lg bg-gray-100 px-2.5 py-1 text-[11px] font-semibold text-gray-600">
                        USER
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => openConfirmation(user, "PROMOTE")}
                    className="inline-flex items-center justify-center gap-2 self-start rounded-xl bg-[#292469] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#40358B] sm:self-center"
                  >
                    <ShieldCheck size={15} />
                    Promote to administrator
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Confirmation modal */}
      {selectedUser && action && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#17132F]/60 p-4 backdrop-blur-sm">
          <section
            role="dialog"
            aria-modal="true"
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#9274D5]">
                  Confirm role change
                </p>

                <h2 className="mt-2 text-xl font-bold text-[#292469]">
                  {action === "PROMOTE"
                    ? "Promote to administrator?"
                    : "Remove administrator access?"}
                </h2>
              </div>

              <button
                type="button"
                onClick={closeConfirmation}
                disabled={saving}
                aria-label="Close confirmation"
                className="rounded-full bg-[#F3F0FA] p-2 text-[#51418D] hover:bg-[#E9E3F5]"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mt-5 rounded-xl bg-[#F7F5FB] p-4">
              <p className="font-semibold text-gray-800">
                {selectedUser.name}
              </p>

              <p className="mt-1 text-sm text-gray-500">
                {selectedUser.email || "No email address"}
              </p>
            </div>

            <p className="mt-4 text-sm leading-6 text-gray-500">
              {action === "PROMOTE"
                ? "This user will receive ADMIN platform privileges and access to administrator dashboard features."
                : "This user will lose ADMIN platform privileges and return to the ordinary USER platform role. Their organizational roles are not changed."}
            </p>

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={closeConfirmation}
                disabled={saving}
                className="rounded-xl border border-gray-200 px-4 py-3 text-sm font-semibold text-gray-600 hover:bg-gray-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={() => void updateAdministratorRole()}
                disabled={saving}
                className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-white disabled:opacity-50 ${
                  action === "PROMOTE"
                    ? "bg-[#292469] hover:bg-[#40358B]"
                    : "bg-rose-600 hover:bg-rose-700"
                }`}
              >
                {saving ? (
                  <Loader2 size={17} className="animate-spin" />
                ) : action === "PROMOTE" ? (
                  <ShieldCheck size={17} />
                ) : (
                  <UserMinus size={17} />
                )}

                {saving
                  ? "Updating..."
                  : action === "PROMOTE"
                    ? "Confirm promotion"
                    : "Confirm removal"}
              </button>
            </div>
          </section>
        </div>
      )}
    </DashboardShell>
  );
}
