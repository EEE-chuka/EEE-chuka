
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Users,
  UserPlus,
  ShieldCheck,
  Shield,
  Search,
  RefreshCw,
  Pencil,
  Trash2,
  X,
  CheckCircle2,
  AlertCircle,
  Loader2,
  GraduationCap,
} from "lucide-react";

import DashboardShell from "@/components/dashboard/dashboard-shell";
import { useClassRep } from "@/components/class-rep/class-rep-provider";

type ClassAssistantPermission =
  | "VIEW_CLASS"
  | "MANAGE_STUDENTS"
  | "MANAGE_UNITS"
  | "MANAGE_TIMETABLE"
  | "MANAGE_EXAMS"
  | "MANAGE_RESOURCES"
  | "VIEW_EXAM_CARDS"
  | "MANAGE_ASSISTANTS";

type EligibleStudent = {
  id: string;
  name: string;
  registrationNumber: string;
  eligibilityStatus?: string;
  studentProfile?: {
    userId: string;
    status: string;
  } | null;
};

type Assistant = {
  id: string;
  permissions: ClassAssistantPermission[];
  appointedAt: string;
  isActive: boolean;
  user: {
    id: string;
    name: string;
    email?: string | null;
    studentProfile?: {
      eligibleStudent?: {
        registrationNumber: string;
      } | null;
    } | null;
  };
  appointedBy?: {
    id: string;
    name: string;
  } | null;
};

type ApiResponse<T> = {
  success: boolean;
  message?: string;
  error?: {
    message?: string;
  };
  data?: T;
};

const PERMISSION_OPTIONS: {
  value: ClassAssistantPermission;
  label: string;
  description: string;
}[] = [
    {
      value: "VIEW_CLASS",
      label: "View class",
      description: "View class information and student records.",
    },
    {
      value: "MANAGE_STUDENTS",
      label: "Manage students",
      description: "Manage eligible student records.",
    },
    {
      value: "MANAGE_UNITS",
      label: "Manage units",
      description: "Manage class academic units.",
    },
    {
      value: "MANAGE_TIMETABLE",
      label: "Manage timetable",
      description: "Manage class timetable entries.",
    },
    {
      value: "MANAGE_EXAMS",
      label: "Manage exams",
      description: "Manage class examination information.",
    },
    {
      value: "MANAGE_RESOURCES",
      label: "Manage resources",
      description: "Manage class learning resources.",
    },
    {
      value: "VIEW_EXAM_CARDS",
      label: "View exam cards",
      description: "Access examination cards.",
    },
    {
      value: "MANAGE_ASSISTANTS",
      label: "Manage assistants",
      description: "Permission for assistant management features.",
    },
  ];

function getErrorMessage<T>(
  result: ApiResponse<T>,
  fallback: string
) {
  return result.error?.message || result.message || fallback;
}

function AssistantSkeleton() {
  return (
    <div className="animate-pulse space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[1, 2, 3].map((item) => (
          <div
            key={item}
            className="h-28 rounded-2xl border border-gray-100 bg-white"
          />
        ))}
      </div>

      <div className="space-y-4 rounded-2xl border border-gray-100 bg-white p-5">
        {[1, 2, 3].map((item) => (
          <div key={item} className="flex items-center gap-4">
            <div className="h-11 w-11 rounded-full bg-gray-100" />
            <div className="flex-1 space-y-2">
              <div className="h-3 w-1/3 rounded bg-gray-100" />
              <div className="h-3 w-1/4 rounded bg-gray-100" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function AssistantsPage() {
  const { classData, isLoading: classLoading, error: classError } =
    useClassRep();

  const [assistants, setAssistants] = useState<Assistant[]>([]);
  const [students, setStudents] = useState<EligibleStudent[]>([]);

  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const [showAddModal, setShowAddModal] = useState(false);
  const [editingAssistant, setEditingAssistant] =
    useState<Assistant | null>(null);
  const [assistantToRevoke, setAssistantToRevoke] =
    useState<Assistant | null>(null);

  const [selectedUserId, setSelectedUserId] = useState("");
  const [selectedPermissions, setSelectedPermissions] = useState<
    ClassAssistantPermission[]
  >([]);

  const [saving, setSaving] = useState(false);
  const [revoking, setRevoking] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const canManage = Boolean(classData?.isMainRepresentative);
  const displayError = classError || error;

  const loadData = useCallback(async (classId: string) => {
    try {
      setLoading(true);
      setError("");

      const [classResponse, assistantResponse] = await Promise.all([
        fetch(
          `/api/academics/class-lists/${encodeURIComponent(classId)}`,
          { cache: "no-store" }
        ),
        fetch(
          `/api/classes/${encodeURIComponent(classId)}/assistants`,
          { cache: "no-store" }
        ),
      ]);

      const classResult: ApiResponse<{
        eligibleStudents?: EligibleStudent[];
      }> = await classResponse.json();

      const assistantResult: ApiResponse<Assistant[]> =
        await assistantResponse.json();

      if (!classResponse.ok || !classResult.success || !classResult.data) {
        throw new Error(
          getErrorMessage(classResult, "Unable to load class students.")
        );
      }

      if (
        !assistantResponse.ok ||
        !assistantResult.success ||
        !assistantResult.data
      ) {
        throw new Error(
          getErrorMessage(assistantResult, "Unable to load assistants.")
        );
      }

      setStudents(classResult.data.eligibleStudents ?? []);
      setAssistants(assistantResult.data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load assistant data."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (classLoading || classError || !classData?.id) return;

    // The loader updates React state after its asynchronous requests settle.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadData(classData.id);
  }, [classLoading, classError, classData?.id, loadData]);

  const availableStudents = useMemo(() => {
    const appointedUserIds = new Set(
      assistants
        .filter((assistant) => assistant.isActive)
        .map((assistant) => assistant.user.id)
    );

    return students.filter(
      (student) =>
        student.eligibilityStatus !== "REVOKED" &&
        student.eligibilityStatus !== "INELIGIBLE" &&
        student.studentProfile?.status === "ACTIVE" &&
        Boolean(student.studentProfile.userId) &&
        !appointedUserIds.has(student.studentProfile.userId)
    );
  }, [students, assistants]);

  const filteredAssistants = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return assistants;

    return assistants.filter((assistant) => {
      return (
        assistant.user.name.toLowerCase().includes(query) ||
        assistant.user.studentProfile?.eligibleStudent?.registrationNumber
          ?.toLowerCase()
          .includes(query)
      );
    });
  }, [assistants, search]);

  const activeAssistants = assistants.filter(
    (assistant) => assistant.isActive
  );

  const inactiveAssistants = assistants.filter(
    (assistant) => !assistant.isActive
  );

  function togglePermission(permission: ClassAssistantPermission) {
    setSelectedPermissions((current) =>
      current.includes(permission)
        ? current.filter((item) => item !== permission)
        : [...current, permission]
    );
  }

  function openAddModal() {
    setSelectedUserId("");
    setSelectedPermissions([]);
    setError("");
    setMessage("");
    setShowAddModal(true);
  }

  function openEditModal(assistant: Assistant) {
    setEditingAssistant(assistant);
    setSelectedPermissions(assistant.permissions);
    setError("");
    setMessage("");
  }

  function closeModal() {
    if (saving) return;

    setShowAddModal(false);
    setEditingAssistant(null);
    setSelectedUserId("");
    setSelectedPermissions([]);
    setError("");
  }

  async function handleAppoint(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!classData?.id || !selectedUserId) {
      setError("Please select a registered student.");
      return;
    }

    if (selectedPermissions.length === 0) {
      setError("Select at least one permission.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      const response = await fetch(
        `/api/classes/${encodeURIComponent(classData.id)}/assistants`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            assistantUserId: selectedUserId,
            permissions: selectedPermissions,
          }),
        }
      );

      const result: ApiResponse<Assistant> = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          getErrorMessage(result, "Unable to appoint assistant.")
        );
      }

      setShowAddModal(false);
      setMessage("Class assistant appointed successfully.");
      setSelectedUserId("");
      setSelectedPermissions([]);

      await loadData(classData.id);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to appoint assistant."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleUpdatePermissions(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (!classData?.id || !editingAssistant) return;

    if (selectedPermissions.length === 0) {
      setError("Select at least one permission.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      const response = await fetch(
        `/api/classes/${encodeURIComponent(classData.id)}/assistants/${encodeURIComponent(editingAssistant.id)}/permissions`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            permissions: selectedPermissions,
          }),
        }
      );

      const result: ApiResponse<Assistant> = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          getErrorMessage(result, "Unable to update permissions.")
        );
      }

      setEditingAssistant(null);
      setMessage("Assistant permissions updated successfully.");

      await loadData(classData.id);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update assistant permissions."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleRevoke() {
    if (!classData?.id || !assistantToRevoke) return;

    try {
      setRevoking(true);
      setError("");

      const response = await fetch(
        `/api/classes/${encodeURIComponent(classData.id)}/assistants/${encodeURIComponent(assistantToRevoke.id)}`,
        { method: "DELETE" }
      );

      const result: ApiResponse<Assistant> = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          getErrorMessage(result, "Unable to revoke assistant access.")
        );
      }

      setAssistantToRevoke(null);
      setMessage("Assistant access revoked successfully.");

      await loadData(classData.id);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to revoke assistant access."
      );
    } finally {
      setRevoking(false);
    }
  }

  return (
    <DashboardShell
      role="CLASS_REP"
      title="Class Assistants"
      description="Manage delegated access to your academic class."
      userName="Class Representative"
    >
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[#9274D5]">
              Class management
            </p>
            <h1 className="mt-1 text-2xl font-bold text-[#292469] sm:text-3xl">
              Class Assistants
            </h1>
            <p className="mt-2 text-sm text-gray-500">
              Appoint students and control the permissions they receive.
            </p>
          </div>

          {canManage && (
            <button
              type="button"
              onClick={openAddModal}
              disabled={!classData || loading}
              className="flex items-center justify-center gap-2 rounded-xl bg-[#292469] px-5 py-3 text-sm font-semibold text-white shadow-md transition hover:bg-[#40358B] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <UserPlus size={18} />
              Appoint assistant
            </button>
          )}
        </div>

        {message && (
          <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
            <p>{message}</p>
          </div>
        )}

        {displayError && !showAddModal && !editingAssistant && !assistantToRevoke && (
          <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            <p>{displayError}</p>
          </div>
        )}

        {classLoading || (!classError && Boolean(classData?.id) && loading) ? (
          <AssistantSkeleton />
        ) : !classData ? (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-8 text-center">
            <GraduationCap size={36} className="mx-auto text-amber-700" />
            <h2 className="mt-3 font-semibold text-amber-900">
              No registered class found
            </h2>
            <p className="mt-2 text-sm text-amber-800">
              Register your class before managing assistants.
            </p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-[#E9E3F5] bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-gray-500">
                    Total assistants
                  </p>
                  <span className="rounded-xl bg-[#F0ECFA] p-2.5 text-[#51418D]">
                    <Users size={20} />
                  </span>
                </div>
                <p className="mt-4 text-3xl font-bold text-[#292469]">
                  {assistants.length}
                </p>
                <p className="mt-1 text-xs text-gray-400">
                  All appointments
                </p>
              </div>

              <div className="rounded-2xl border border-[#E9E3F5] bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-gray-500">
                    Active assistants
                  </p>
                  <span className="rounded-xl bg-emerald-50 p-2.5 text-emerald-700">
                    <ShieldCheck size={20} />
                  </span>
                </div>
                <p className="mt-4 text-3xl font-bold text-emerald-700">
                  {activeAssistants.length}
                </p>
                <p className="mt-1 text-xs text-gray-400">
                  Currently have access
                </p>
              </div>

              <div className="rounded-2xl border border-[#E9E3F5] bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-gray-500">
                    Revoked access
                  </p>
                  <span className="rounded-xl bg-rose-50 p-2.5 text-rose-700">
                    <Shield size={20} />
                  </span>
                </div>
                <p className="mt-4 text-3xl font-bold text-rose-600">
                  {inactiveAssistants.length}
                </p>
                <p className="mt-1 text-xs text-gray-400">
                  Previous appointments
                </p>
              </div>
            </div>

            <section className="overflow-hidden rounded-2xl border border-[#E9E3F5] bg-white shadow-sm">
              <div className="flex flex-col justify-between gap-4 border-b border-[#F0EDF5] p-5 sm:flex-row sm:items-center">
                <div>
                  <h2 className="text-lg font-bold text-[#292469]">
                    Assistant records
                  </h2>
                  <p className="mt-1 text-sm text-gray-500">
                    Review appointments and delegated permissions.
                  </p>
                </div>

                <div className="flex w-full gap-2 sm:max-w-md">
                  <div className="relative min-w-0 flex-1">
                    <Search
                      size={17}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                    />
                    <input
                      type="text"
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      placeholder="Search assistants..."
                      className="w-full rounded-xl border border-gray-200 bg-[#FCFBFE] py-3 pl-10 pr-4 text-sm outline-none transition focus:border-[#9274D5] focus:ring-2 focus:ring-[#9274D5]/15"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => void loadData(classData.id)}
                    disabled={loading}
                    title="Refresh assistants"
                    aria-label="Refresh assistants"
                    className="flex items-center justify-center rounded-xl border border-gray-200 px-3 text-[#51418D] transition hover:bg-[#F7F5FB] disabled:opacity-50"
                  >
                    <RefreshCw
                      size={18}
                      className={loading ? "animate-spin" : ""}
                    />
                  </button>
                </div>
              </div>

              {filteredAssistants.length === 0 ? (
                <div className="p-10 text-center">
                  <Users size={36} className="mx-auto text-[#B7ADD3]" />
                  <p className="mt-3 font-semibold text-[#292469]">
                    {search
                      ? "No matching assistants"
                      : "No assistants appointed yet"}
                  </p>
                  <p className="mt-1 text-sm text-gray-500">
                    {search
                      ? "Try searching with another name or registration number."
                      : "Appoint a registered student to help manage your class."}
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-[#F0EDF5]">
                  {filteredAssistants.map((assistant) => (
                    <div
                      key={assistant.id}
                      className="flex flex-col gap-4 p-5 transition hover:bg-[#FCFBFE] sm:flex-row sm:items-start sm:justify-between"
                    >
                      <div className="flex min-w-0 items-start gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#F0ECFA] font-bold text-[#51418D]">
                          {assistant.user.name.charAt(0).toUpperCase()}
                        </div>

                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-semibold text-gray-800">
                              {assistant.user.name}
                            </p>
                            <span
                              className={`rounded-full px-3 py-1 text-xs font-semibold ${assistant.isActive
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-rose-50 text-rose-700"
                                }`}
                            >
                              {assistant.isActive ? "Active" : "Revoked"}
                            </span>
                          </div>

                          <p className="mt-1 break-all text-xs text-gray-500">
                            {assistant.user.studentProfile?.eligibleStudent
                              ?.registrationNumber ?? assistant.user.email ?? "No additional details"}
                          </p>

                          <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-gray-400">
                            Permissions ({assistant.permissions.length})
                          </p>

                          <div className="mt-2 flex flex-wrap gap-2">
                            {assistant.permissions.length > 0 ? (
                              assistant.permissions.map((permission) => (
                                <span
                                  key={permission}
                                  className="rounded-lg bg-[#F0ECFA] px-2.5 py-1.5 text-xs font-medium text-[#51418D]"
                                >
                                  {PERMISSION_OPTIONS.find(
                                    (option) => option.value === permission
                                  )?.label ?? permission}
                                </span>
                              ))
                            ) : (
                              <span className="text-xs text-gray-400">
                                No permissions assigned
                              </span>
                            )}
                          </div>

                          <p className="mt-3 text-xs text-gray-400">
                            Appointed{" "}
                            {new Date(assistant.appointedAt).toLocaleDateString()}
                            {assistant.appointedBy?.name
                              ? ` by ${assistant.appointedBy.name}`
                              : ""}
                          </p>
                        </div>
                      </div>

                      {canManage && assistant.isActive && (
                        <div className="flex shrink-0 gap-2 sm:justify-end">
                          <button
                            type="button"
                            onClick={() => openEditModal(assistant)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCD5ED] px-3 py-2 text-xs font-semibold text-[#51418D] transition hover:bg-[#F3F0FA]"
                          >
                            <Pencil size={14} />
                            Edit permissions
                          </button>

                          <button
                            type="button"
                            onClick={() => setAssistantToRevoke(assistant)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-50"
                          >
                            <Trash2 size={14} />
                            Revoke
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              <div className="border-t border-[#F0EDF5] px-5 py-4 text-xs text-gray-400">
                Showing {filteredAssistants.length} of {assistants.length} assistant records
              </div>
            </section>
          </>
        )}
      </div>

      {(showAddModal || editingAssistant) && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-[#17132F]/60 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeModal();
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="assistant-modal-title"
            className="my-auto w-full max-w-xl rounded-2xl border border-[#E9E3F5] bg-white p-5 shadow-2xl sm:p-7"
          >
            <div className="mb-6 flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#9274D5]">
                  Class management
                </p>
                <h2
                  id="assistant-modal-title"
                  className="mt-1 text-xl font-bold text-[#292469]"
                >
                  {editingAssistant
                    ? "Update assistant permissions"
                    : "Appoint class assistant"}
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  {editingAssistant
                    ? `Manage access for ${editingAssistant.user.name}.`
                    : "Select a registered student and assign permissions."}
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                aria-label="Close assistant form"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F3F0FA] text-[#51418D] hover:bg-[#E9E3F5] disabled:opacity-50"
              >
                <X size={19} />
              </button>
            </div>

            {error && (
              <div className="mb-5 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                <AlertCircle size={17} className="mt-0.5 shrink-0" />
                {error}
              </div>
            )}

            <form
              onSubmit={
                editingAssistant
                  ? handleUpdatePermissions
                  : handleAppoint
              }
              className="space-y-5"
            >
              {!editingAssistant && (
                <div>
                  <label
                    htmlFor="assistant-student"
                    className="mb-2 block text-sm font-semibold text-gray-700"
                  >
                    Select registered student
                  </label>

                  <select
                    id="assistant-student"
                    value={selectedUserId}
                    onChange={(event) => setSelectedUserId(event.target.value)}
                    required
                    className="w-full rounded-xl border border-gray-200 bg-[#FCFBFE] px-4 py-3 text-sm outline-none focus:border-[#9274D5] focus:ring-2 focus:ring-[#9274D5]/15"
                  >
                    <option value="">Choose a student...</option>
                    {availableStudents.map((student) => (
                      <option
                        key={student.id}
                        value={student.studentProfile!.userId}
                      >
                        {student.name} — {student.registrationNumber}
                      </option>
                    ))}
                  </select>

                  <p className="mt-2 text-xs text-gray-500">
                    Only eligible students with active Engineering Hub accounts are listed.
                  </p>

                  {availableStudents.length === 0 && (
                    <p className="mt-2 text-xs text-amber-700">
                      No eligible registered students are currently available.
                    </p>
                  )}
                </div>
              )}

              <div>
                <div className="mb-3">
                  <h3 className="text-sm font-semibold text-gray-700">
                    Assistant permissions
                  </h3>
                  <p className="mt-1 text-xs text-gray-500">
                    Select the activities this assistant is allowed to perform.
                  </p>
                </div>

                <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                  {PERMISSION_OPTIONS.map((permission) => (
                    <label
                      key={permission.value}
                      className="flex cursor-pointer items-start gap-3 rounded-xl border border-[#E9E3F5] p-3 transition hover:bg-[#FCFBFE]"
                    >
                      <input
                        type="checkbox"
                        checked={selectedPermissions.includes(
                          permission.value
                        )}
                        onChange={() =>
                          togglePermission(permission.value)
                        }
                        className="mt-1 h-4 w-4 accent-[#292469]"
                      />

                      <span className="min-w-0">
                        <span className="block text-sm font-semibold text-gray-800">
                          {permission.label}
                        </span>
                        <span className="mt-1 block text-xs text-gray-500">
                          {permission.description}
                        </span>
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving}
                  className="rounded-xl border border-gray-200 px-5 py-3 text-sm font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={
                    saving ||
                    selectedPermissions.length === 0 ||
                    (!editingAssistant && !selectedUserId)
                  }
                  className="flex items-center justify-center gap-2 rounded-xl bg-[#292469] px-6 py-3 text-sm font-semibold text-white shadow-md hover:bg-[#40358B] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving ? (
                    <Loader2 size={17} className="animate-spin" />
                  ) : (
                    <CheckCircle2 size={17} />
                  )}
                  {saving
                    ? "Saving..."
                    : editingAssistant
                      ? "Save permissions"
                      : "Appoint assistant"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {assistantToRevoke && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-[#17132F]/60 p-4 backdrop-blur-sm">
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="revoke-assistant-title"
            className="w-full max-w-md rounded-2xl border border-[#E9E3F5] bg-white p-6 shadow-2xl"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-700">
              <Trash2 size={22} />
            </div>

            <h2
              id="revoke-assistant-title"
              className="mt-4 text-lg font-bold text-[#292469]"
            >
              Revoke assistant access?
            </h2>

            <p className="mt-2 text-sm leading-6 text-gray-600">
              You are about to revoke access for{" "}
              <strong>{assistantToRevoke.user.name}</strong>.
            </p>

            <p className="mt-2 text-xs leading-5 text-gray-500">
              The assistant will lose their delegated permissions for this class.
              Their platform account will not be deleted.
            </p>

            {error && (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                <AlertCircle size={17} className="mt-0.5 shrink-0" />
                {error}
              </div>
            )}

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => {
                  if (!revoking) {
                    setAssistantToRevoke(null);
                    setError("");
                  }
                }}
                disabled={revoking}
                className="rounded-xl border border-gray-200 px-5 py-3 text-sm font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={() => void handleRevoke()}
                disabled={revoking}
                className="flex items-center justify-center gap-2 rounded-xl bg-rose-600 px-5 py-3 text-sm font-semibold text-white hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {revoking ? (
                  <Loader2 size={17} className="animate-spin" />
                ) : (
                  <Trash2 size={17} />
                )}
                {revoking ? "Revoking..." : "Revoke access"}
              </button>
            </div>
          </section>
        </div>
      )}
    </DashboardShell>
  );
}
