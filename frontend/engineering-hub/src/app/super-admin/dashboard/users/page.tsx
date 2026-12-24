
"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import {
  Users,
  Search,
  RefreshCw,
  ShieldCheck,
  Shield,
  UserCog,
  Pencil,
  Trash2,
  X,
  CheckCircle2,
  AlertCircle,
  Loader2,
  UserPlus,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import DashboardShell from "@/components/dashboard/dashboard-shell";

type PlatformRole = "USER" | "ADMIN" | "SUPER_ADMIN";

type OrganizationRole =
  | "STUDENT"
  | "CLASS_REP"
  | "CLUB_LEADER"
  | "TREASURER";

type AssistantPermission =
  | "VIEW_CLASS"
  | "MANAGE_STUDENTS"
  | "MANAGE_UNITS"
  | "MANAGE_TIMETABLE"
  | "MANAGE_EXAMS"
  | "MANAGE_RESOURCES"
  | "VIEW_EXAM_CARDS"
  | "MANAGE_ASSISTANTS";

type ApiResponse<T> = {
  success: boolean;
  message?: string;
  error?: { message?: string };
  data?: T;
  pagination?: {
    page?: number;
    limit?: number;
    total?: number;
    totalPages?: number;
  };
};

type OrganizationRoleRecord = {
  role: OrganizationRole;
};

type UserRecord = {
  id: string;
  name: string;
  email?: string | null;
  platformRole: PlatformRole;
  organizationRoles?: OrganizationRoleRecord[];
  studentProfile?: {
    eligibleStudent?: {
      registrationNumber?: string;
    } | null;
  } | null;
};

type ClassRecord = {
  id: string;
  name?: string;
  className?: string;
  programme?: { name?: string; code?: string };
  academicYear?: { name?: string };
  representative?: { name?: string } | null;
};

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

type AssistantRecord = {
  id: string;
  isActive: boolean;
  permissions: AssistantPermission[];
  appointedAt: string;
  user: {
    id: string;
    name: string;
    email?: string | null;
    studentProfile?: {
      eligibleStudent?: {
        registrationNumber?: string;
      } | null;
    } | null;
  };
  classList?: {
    id: string;
    name?: string;
    className?: string;
    programme?: { name?: string };
  };
  classListId?: string;
  appointedBy?: {
    name: string;
  } | null;
};

type Tab = "users" | "assistants";

const PLATFORM_ROLES: PlatformRole[] = [
  "USER",
  "ADMIN",
  "SUPER_ADMIN",
];

const ORGANIZATION_ROLES: OrganizationRole[] = [
  "STUDENT",
  "CLASS_REP",
  "CLUB_LEADER",
  "TREASURER",
];

const PERMISSION_OPTIONS: {
  value: AssistantPermission;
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
      description: "Manage class assistant features.",
    },
  ];

function getErrorMessage<T>(
  result: ApiResponse<T>,
  fallback: string
) {
  return result.error?.message || result.message || fallback;
}

function extractArray<T>(value: unknown): T[] {
  if (Array.isArray(value)) return value as T[];

  if (value && typeof value === "object") {
    const record = value as Record<string, unknown>;

    for (const key of [
      "users",
      "assistants",
      "classLists",
      "classes",
      "items",
      "records",
    ]) {
      if (Array.isArray(record[key])) {
        return record[key] as T[];
      }
    }
  }

  return [];
}

function roleList(user: UserRecord): OrganizationRole[] {
  return (user.organizationRoles ?? []).map((item) => item.role);
}

function classLabel(classItem: ClassRecord) {
  const name =
    classItem.name ||
    classItem.className ||
    "Unnamed class";

  const programme = classItem.programme?.name;

  return programme ? `${name} — ${programme}` : name;
}

function assistantClassId(assistant: AssistantRecord) {
  return assistant.classList?.id || assistant.classListId || "";
}

function assistantClassLabel(assistant: AssistantRecord) {
  return (
    assistant.classList?.name ||
    assistant.classList?.className ||
    assistant.classList?.programme?.name ||
    "Class not specified"
  );
}

function getInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

function ErrorNotice({ message }: { message: string }) {
  if (!message) return null;

  return (
    <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
      <AlertCircle size={18} className="mt-0.5 shrink-0" />
      <p>{message}</p>
    </div>
  );
}

function SuccessNotice({ message }: { message: string }) {
  if (!message) return null;

  return (
    <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
      <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
      <p>{message}</p>
    </div>
  );
}

function LoadingState() {
  return (
    <div className="animate-pulse space-y-4">
      {[1, 2, 3, 4].map((item) => (
        <div
          key={item}
          className="h-20 rounded-xl border border-gray-100 bg-white"
        />
      ))}
    </div>
  );
}

export default function SuperAdminUsersPage() {
  const [activeTab, setActiveTab] = useState<Tab>("users");

  // User directory
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [userSearch, setUserSearch] = useState("");
  const [platformFilter, setPlatformFilter] = useState("");
  const [organizationFilter, setOrganizationFilter] = useState("");
  const [userPage, setUserPage] = useState(1);
  const [userTotalPages, setUserTotalPages] = useState(1);
  const [userTotal, setUserTotal] = useState(0);
  const [usersLoading, setUsersLoading] = useState(true);

  // Classes
  const [classes, setClasses] = useState<ClassRecord[]>([]);

  // Assistants
  const [assistants, setAssistants] = useState<AssistantRecord[]>([]);
  const [assistantSearch, setAssistantSearch] = useState("");
  const [assistantStatus, setAssistantStatus] = useState("ALL");
  const [assistantsLoading, setAssistantsLoading] = useState(false);

  // User editor
  const [editingUser, setEditingUser] = useState<UserRecord | null>(null);
  const [selectedPlatformRole, setSelectedPlatformRole] =
    useState<PlatformRole>("USER");
  const [selectedOrganizationRoles, setSelectedOrganizationRoles] =
    useState<OrganizationRole[]>([]);
  const [selectedClassId, setSelectedClassId] = useState("");

  // Assistant editor
  const [showAssistantModal, setShowAssistantModal] = useState(false);
  const [editingAssistant, setEditingAssistant] =
    useState<AssistantRecord | null>(null);
  const [assistantToRevoke, setAssistantToRevoke] =
    useState<AssistantRecord | null>(null);
  const [selectedAssistantClassId, setSelectedAssistantClassId] =
    useState("");
  const [eligibleStudents, setEligibleStudents] =
    useState<EligibleStudent[]>([]);
  const [eligibleStudentsLoading, setEligibleStudentsLoading] =
    useState(false);
  const [selectedAssistantUserId, setSelectedAssistantUserId] =
    useState("");
  const [selectedPermissions, setSelectedPermissions] =
    useState<AssistantPermission[]>([]);

  // Shared UI state
  const [saving, setSaving] = useState(false);
  const [revoking, setRevoking] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadUsers = useCallback(async () => {
    try {
      setUsersLoading(true);
      setError("");

      const params = new URLSearchParams({
        page: String(userPage),
        limit: "20",
      });

      if (userSearch.trim()) {
        params.set("search", userSearch.trim());
      }

      if (platformFilter) {
        params.set("platformRole", platformFilter);
      }

      if (organizationFilter) {
        params.set("organizationRole", organizationFilter);
      }

      const response = await fetch(
        `/api/super-admin/users?${params.toString()}`,
        { cache: "no-store" }
      );

      const result: ApiResponse<unknown> = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          getErrorMessage(result, "Unable to retrieve users.")
        );
      }

      setUsers(extractArray<UserRecord>(result.data));

      setUserTotal(result.pagination?.total ?? 0);
      setUserTotalPages(
        Math.max(1, result.pagination?.totalPages ?? 1)
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to retrieve users."
      );
    } finally {
      setUsersLoading(false);
    }
  }, [
    userPage,
    userSearch,
    platformFilter,
    organizationFilter,
  ]);

  const loadClasses = useCallback(async () => {
    try {
      const response = await fetch(
        "/api/super-admin/class-lists",
        { cache: "no-store" }
      );

      const result: ApiResponse<unknown> = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          getErrorMessage(result, "Unable to retrieve classes.")
        );
      }

      setClasses(extractArray<ClassRecord>(result.data));
    } catch (err) {
      console.error("Class list loading failed:", err);
    }
  }, []);

  const loadAssistants = useCallback(async () => {
    try {
      setAssistantsLoading(true);
      setError("");

      const params = new URLSearchParams({
        page: "1",
        limit: "100",
        status: assistantStatus,
      });

      if (assistantSearch.trim()) {
        params.set("search", assistantSearch.trim());
      }

      const response = await fetch(
        `/api/super-admin/assistants?${params.toString()}`,
        { cache: "no-store" }
      );

      const result: ApiResponse<unknown> = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          getErrorMessage(result, "Unable to retrieve assistants.")
        );
      }

      setAssistants(extractArray<AssistantRecord>(result.data));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to retrieve assistants."
      );
    } finally {
      setAssistantsLoading(false);
    }
  }, [assistantSearch, assistantStatus]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadClasses();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [loadClasses]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadUsers();
    }, 300);

    return () => clearTimeout(timer);
  }, [loadUsers]);

  useEffect(() => {
    if (activeTab !== "assistants") return;

    const timer = setTimeout(() => {
      void loadAssistants();
    }, 300);

    return () => clearTimeout(timer);
  }, [activeTab, loadAssistants]);

  const activeAssistants = useMemo(
    () => assistants.filter((assistant) => assistant.isActive),
    [assistants]
  );

  const inactiveAssistants = useMemo(
    () => assistants.filter((assistant) => !assistant.isActive),
    [assistants]
  );

  // --------------------------------------------------
  // User role management
  // --------------------------------------------------

  function openUserEditor(user: UserRecord) {
    setEditingUser(user);
    setSelectedPlatformRole(user.platformRole);
    setSelectedOrganizationRoles(roleList(user));
    setSelectedClassId("");
    setError("");
    setMessage("");
  }

  function closeUserEditor() {
    if (saving) return;

    setEditingUser(null);
    setSelectedClassId("");
    setError("");
  }

  function toggleOrganizationRole(role: OrganizationRole) {
    setSelectedOrganizationRoles((current) =>
      current.includes(role)
        ? current.filter((item) => item !== role)
        : [...current, role]
    );
  }

  async function saveUserChanges(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!editingUser) return;

    try {
      setSaving(true);
      setError("");
      setMessage("");

      // Update platform role when changed.
      if (selectedPlatformRole !== editingUser.platformRole) {
        const response = await fetch(
          `/api/super-admin/users/${encodeURIComponent(editingUser.id)}/platform-role`,
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              role: selectedPlatformRole,
            }),
          }
        );

        const result: ApiResponse<unknown> = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(
            getErrorMessage(result, "Unable to update platform role.")
          );
        }
      }

      const existingRoles = roleList(editingUser);

      // Remove organizational roles that were unchecked.
      for (const role of existingRoles) {
        if (!selectedOrganizationRoles.includes(role)) {
          const response = await fetch(
            `/api/super-admin/users/${encodeURIComponent(editingUser.id)}/organization-roles?role=${encodeURIComponent(role)}`,
            { method: "DELETE" }
          );

          const result: ApiResponse<unknown> = await response.json();

          if (!response.ok || !result.success) {
            throw new Error(
              getErrorMessage(result, `Unable to remove ${role}.`)
            );
          }
        }
      }

      // Add newly selected organizational roles.
      for (const role of selectedOrganizationRoles) {
        if (!existingRoles.includes(role)) {
          const body: {
            role: OrganizationRole;
            classListId?: string;
          } = { role };

          // Class assignment is optional for a new representative.
          if (role === "CLASS_REP" && selectedClassId) {
            body.classListId = selectedClassId;
          }

          const response = await fetch(
            `/api/super-admin/users/${encodeURIComponent(editingUser.id)}/organization-roles`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(body),
            }
          );

          const result: ApiResponse<unknown> = await response.json();

          if (!response.ok || !result.success) {
            throw new Error(
              getErrorMessage(result, `Unable to assign ${role}.`)
            );
          }
        }
      }

      setEditingUser(null);
      setMessage("User roles updated successfully.");
      await loadUsers();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update user roles."
      );
    } finally {
      setSaving(false);
    }
  }

  // --------------------------------------------------
  // Assistant management
  // --------------------------------------------------

  async function loadEligibleStudents(classId: string) {
    if (!classId) {
      setEligibleStudents([]);
      return;
    }

    try {
      setEligibleStudentsLoading(true);
      setError("");

      const response = await fetch(
        `/api/academics/class-lists/${encodeURIComponent(classId)}`,
        { cache: "no-store" }
      );

      const result: ApiResponse<{
        eligibleStudents?: EligibleStudent[];
      }> = await response.json();

      if (!response.ok || !result.success || !result.data) {
        throw new Error(
          getErrorMessage(result, "Unable to load eligible students.")
        );
      }

      setEligibleStudents(result.data.eligibleStudents ?? []);
    } catch (err) {
      setEligibleStudents([]);
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load eligible students."
      );
    } finally {
      setEligibleStudentsLoading(false);
    }
  }

  function openAppointAssistant() {
    setEditingAssistant(null);
    setAssistantToRevoke(null);
    setSelectedAssistantClassId("");
    setEligibleStudents([]);
    setSelectedAssistantUserId("");
    setSelectedPermissions([]);
    setError("");
    setMessage("");
    setShowAssistantModal(true);
  }

  function openEditAssistant(assistant: AssistantRecord) {
    setEditingAssistant(assistant);
    setSelectedAssistantClassId(assistantClassId(assistant));
    setSelectedPermissions(assistant.permissions ?? []);
    setSelectedAssistantUserId("");
    setEligibleStudents([]);
    setError("");
    setMessage("");
    setShowAssistantModal(true);
  }

  function closeAssistantModal() {
    if (saving) return;

    setShowAssistantModal(false);
    setEditingAssistant(null);
    setSelectedAssistantClassId("");
    setSelectedAssistantUserId("");
    setSelectedPermissions([]);
    setEligibleStudents([]);
    setError("");
  }

  function togglePermission(permission: AssistantPermission) {
    setSelectedPermissions((current) =>
      current.includes(permission)
        ? current.filter((item) => item !== permission)
        : [...current, permission]
    );
  }

  const availableStudents = useMemo(() => {
    const alreadyAppointed = new Set(
      assistants
        .filter(
          (assistant) =>
            assistant.isActive &&
            assistantClassId(assistant) === selectedAssistantClassId
        )
        .map((assistant) => assistant.user.id)
    );

    return eligibleStudents.filter(
      (student) =>
        student.eligibilityStatus !== "REVOKED" &&
        student.eligibilityStatus !== "INELIGIBLE" &&
        student.studentProfile?.status === "ACTIVE" &&
        Boolean(student.studentProfile.userId) &&
        !alreadyAppointed.has(student.studentProfile.userId)
    );
  }, [eligibleStudents, assistants, selectedAssistantClassId]);

  async function appointAssistant(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!selectedAssistantClassId || !selectedAssistantUserId) {
      setError("Select a class and an eligible student.");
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
        `/api/classes/${encodeURIComponent(selectedAssistantClassId)}/assistants`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            assistantUserId: selectedAssistantUserId,
            permissions: selectedPermissions,
          }),
        }
      );

      const result: ApiResponse<unknown> = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          getErrorMessage(result, "Unable to appoint assistant.")
        );
      }

      setShowAssistantModal(false);
      setMessage("Class assistant appointed successfully.");
      await loadAssistants();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to appoint assistant."
      );
    } finally {
      setSaving(false);
    }
  }

  async function updateAssistantPermissions(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (!editingAssistant) return;

    const classId = assistantClassId(editingAssistant);

    if (!classId) {
      setError("The assistant record does not contain a class ID.");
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
        `/api/classes/${encodeURIComponent(classId)}/assistants/${encodeURIComponent(editingAssistant.id)}/permissions`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            permissions: selectedPermissions,
          }),
        }
      );

      const result: ApiResponse<unknown> = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          getErrorMessage(result, "Unable to update assistant permissions.")
        );
      }

      setShowAssistantModal(false);
      setEditingAssistant(null);
      setMessage("Assistant permissions updated successfully.");
      await loadAssistants();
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

  async function revokeAssistant() {
    if (!assistantToRevoke) return;

    const classId = assistantClassId(assistantToRevoke);

    if (!classId) {
      setError("The assistant record does not contain a class ID.");
      return;
    }

    try {
      setRevoking(true);
      setError("");

      const response = await fetch(
        `/api/classes/${encodeURIComponent(classId)}/assistants/${encodeURIComponent(assistantToRevoke.id)}`,
        { method: "DELETE" }
      );

      const result: ApiResponse<unknown> = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          getErrorMessage(result, "Unable to revoke assistant.")
        );
      }

      setAssistantToRevoke(null);
      setMessage("Assistant appointment revoked successfully.");
      await loadAssistants();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to revoke assistant."
      );
    } finally {
      setRevoking(false);
    }
  }

  // --------------------------------------------------
  // Page
  // --------------------------------------------------

  return (
    <DashboardShell
      role="SUPER_ADMIN"
      title="Users & Roles"
      description="Manage platform accounts, organizational roles and class assistants."
      userName="Super Administrator"
    >
      <div className="mx-auto max-w-7xl space-y-6">
        {/* Heading */}
        <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#9274D5]">
              Platform administration
            </p>
            <h1 className="mt-1 text-2xl font-bold text-[#292469] sm:text-3xl">
              Users & Roles
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-gray-500">
              Manage user access, organizational responsibilities and
              delegated class administration.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setError("");
              setMessage("");
              if (activeTab === "users") void loadUsers();
              else void loadAssistants();
            }}
            disabled={usersLoading || assistantsLoading}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#DCD5ED] bg-white px-4 py-3 text-sm font-semibold text-[#51418D] transition hover:bg-[#F7F5FB] disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={
                usersLoading || assistantsLoading ? "animate-spin" : ""
              }
            />
            Refresh
          </button>
        </section>

        <SuccessNotice message={message} />
        <ErrorNotice message={error} />

        {/* Summary cards */}
        <section className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-[#E9E3F5] bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-gray-500">
                Users on this page
              </p>
              <span className="rounded-xl bg-[#F0ECFA] p-2.5 text-[#51418D]">
                <Users size={20} />
              </span>
            </div>
            <p className="mt-4 text-3xl font-bold text-[#292469]">
              {users.length}
            </p>
            <p className="mt-1 text-xs text-gray-400">
              {userTotal ? `${userTotal} matching accounts in total` : "Loaded user records"}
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
              Currently delegated access
            </p>
          </div>

          <div className="rounded-2xl border border-[#E9E3F5] bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-gray-500">
                Revoked appointments
              </p>
              <span className="rounded-xl bg-rose-50 p-2.5 text-rose-700">
                <Shield size={20} />
              </span>
            </div>
            <p className="mt-4 text-3xl font-bold text-rose-600">
              {inactiveAssistants.length}
            </p>
            <p className="mt-1 text-xs text-gray-400">
              Previous assistant appointments
            </p>
          </div>
        </section>

        {/* Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-[#E9E3F5]">
          <button
            type="button"
            onClick={() => {
              setActiveTab("users");
              setError("");
              setMessage("");
            }}
            className={`inline-flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition ${activeTab === "users"
                ? "border-[#51418D] text-[#292469]"
                : "border-transparent text-gray-500 hover:text-[#51418D]"
              }`}
          >
            <Users size={17} />
            Users & Roles
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab("assistants");
              setError("");
              setMessage("");
            }}
            className={`inline-flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition ${activeTab === "assistants"
                ? "border-[#51418D] text-[#292469]"
                : "border-transparent text-gray-500 hover:text-[#51418D]"
              }`}
          >
            <UserCog size={17} />
            Class Assistants
          </button>
        </div>

        {/* Users tab */}
        {activeTab === "users" && (
          <section className="overflow-hidden rounded-2xl border border-[#E9E3F5] bg-white shadow-sm">
            <div className="space-y-4 border-b border-[#F0EDF5] p-5">
              <div>
                <h2 className="text-lg font-bold text-[#292469]">
                  User directory
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Search accounts and manage their platform and organizational roles.
                </p>
              </div>

              <div className="grid gap-3 md:grid-cols-3">
                <div className="relative md:col-span-1">
                  <Search
                    size={17}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                  />
                  <input
                    type="search"
                    value={userSearch}
                    onChange={(event) => {
                      setUserSearch(event.target.value);
                      setUserPage(1);
                    }}
                    placeholder="Search name, email or registration..."
                    className="w-full rounded-xl border border-gray-200 bg-[#FCFBFE] py-3 pl-10 pr-4 text-sm outline-none transition focus:border-[#9274D5] focus:ring-2 focus:ring-[#9274D5]/15"
                  />
                </div>

                <select
                  value={platformFilter}
                  onChange={(event) => {
                    setPlatformFilter(event.target.value);
                    setUserPage(1);
                  }}
                  className="rounded-xl border border-gray-200 bg-[#FCFBFE] px-3 py-3 text-sm outline-none focus:border-[#9274D5]"
                >
                  <option value="">All platform roles</option>
                  {PLATFORM_ROLES.map((role) => (
                    <option key={role} value={role}>
                      {role.replaceAll("_", " ")}
                    </option>
                  ))}
                </select>

                <select
                  value={organizationFilter}
                  onChange={(event) => {
                    setOrganizationFilter(event.target.value);
                    setUserPage(1);
                  }}
                  className="rounded-xl border border-gray-200 bg-[#FCFBFE] px-3 py-3 text-sm outline-none focus:border-[#9274D5]"
                >
                  <option value="">All organizational roles</option>
                  {ORGANIZATION_ROLES.map((role) => (
                    <option key={role} value={role}>
                      {role.replaceAll("_", " ")}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {usersLoading ? (
              <div className="p-5">
                <LoadingState />
              </div>
            ) : users.length === 0 ? (
              <div className="p-10 text-center">
                <Users size={36} className="mx-auto text-[#B7ADD3]" />
                <p className="mt-3 font-semibold text-[#292469]">
                  No users found
                </p>
                <p className="mt-1 text-sm text-gray-500">
                  Try changing your search or filters.
                </p>
              </div>
            ) : (
              <>
                <div className="divide-y divide-[#F0EDF5]">
                  {users.map((user) => {
                    const roles = roleList(user);

                    return (
                      <div
                        key={user.id}
                        className="flex flex-col justify-between gap-4 p-5 transition hover:bg-[#FCFBFE] lg:flex-row lg:items-center"
                      >
                        <div className="flex min-w-0 items-start gap-3">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#F0ECFA] text-sm font-bold text-[#51418D]">
                            {getInitials(user.name || "U")}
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

                            <div className="mt-3 flex flex-wrap gap-2">
                              <span className="rounded-lg bg-[#292469] px-2.5 py-1 text-[11px] font-semibold text-white">
                                {user.platformRole.replaceAll("_", " ")}
                              </span>

                              {roles.length > 0 ? (
                                roles.map((role) => (
                                  <span
                                    key={role}
                                    className="rounded-lg bg-[#F0ECFA] px-2.5 py-1 text-[11px] font-semibold text-[#51418D]"
                                  >
                                    {role.replaceAll("_", " ")}
                                  </span>
                                ))
                              ) : (
                                <span className="rounded-lg bg-gray-100 px-2.5 py-1 text-[11px] font-medium text-gray-500">
                                  No organizational role
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => openUserEditor(user)}
                          className="inline-flex shrink-0 items-center justify-center gap-2 self-start rounded-xl border border-[#DCD5ED] px-4 py-2.5 text-xs font-semibold text-[#51418D] transition hover:bg-[#F3F0FA] lg:self-center"
                        >
                          <Pencil size={14} />
                          Manage roles
                        </button>
                      </div>
                    );
                  })}
                </div>

                <div className="flex flex-col justify-between gap-3 border-t border-[#F0EDF5] px-5 py-4 sm:flex-row sm:items-center">
                  <p className="text-xs text-gray-500">
                    Page {userPage} of {userTotalPages}
                    {userTotal ? ` · ${userTotal} users` : ""}
                  </p>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={userPage <= 1}
                      onClick={() => setUserPage((page) => page - 1)}
                      className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-600 disabled:opacity-40"
                    >
                      <ChevronLeft size={15} />
                      Previous
                    </button>

                    <button
                      type="button"
                      disabled={userPage >= userTotalPages}
                      onClick={() => setUserPage((page) => page + 1)}
                      className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-600 disabled:opacity-40"
                    >
                      Next
                      <ChevronRight size={15} />
                    </button>
                  </div>
                </div>
              </>
            )}
          </section>
        )}

        {/* Assistants tab */}
        {activeTab === "assistants" && (
          <section className="overflow-hidden rounded-2xl border border-[#E9E3F5] bg-white shadow-sm">
            <div className="space-y-4 border-b border-[#F0EDF5] p-5">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <h2 className="text-lg font-bold text-[#292469]">
                    Global class assistant directory
                  </h2>
                  <p className="mt-1 text-sm text-gray-500">
                    Manage assistant appointments across all academic classes.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={openAppointAssistant}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#292469] px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#40358B]"
                >
                  <UserPlus size={17} />
                  Appoint assistant
                </button>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="relative">
                  <Search
                    size={17}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                  />
                  <input
                    type="search"
                    value={assistantSearch}
                    onChange={(event) => setAssistantSearch(event.target.value)}
                    placeholder="Search assistants..."
                    className="w-full rounded-xl border border-gray-200 bg-[#FCFBFE] py-3 pl-10 pr-4 text-sm outline-none focus:border-[#9274D5]"
                  />
                </div>

                <select
                  value={assistantStatus}
                  onChange={(event) => setAssistantStatus(event.target.value)}
                  className="rounded-xl border border-gray-200 bg-[#FCFBFE] px-3 py-3 text-sm outline-none focus:border-[#9274D5]"
                >
                  <option value="ALL">All appointments</option>
                  <option value="ACTIVE">Active assistants</option>
                  <option value="REVOKED">Revoked assistants</option>
                </select>
              </div>
            </div>

            {assistantsLoading ? (
              <div className="p-5">
                <LoadingState />
              </div>
            ) : assistants.length === 0 ? (
              <div className="p-10 text-center">
                <UserCog size={36} className="mx-auto text-[#B7ADD3]" />
                <p className="mt-3 font-semibold text-[#292469]">
                  No assistant records found
                </p>
                <p className="mt-1 text-sm text-gray-500">
                  There are no appointments matching these filters.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[#F0EDF5]">
                {assistants.map((assistant) => (
                  <div
                    key={assistant.id}
                    className="flex flex-col justify-between gap-4 p-5 transition hover:bg-[#FCFBFE] lg:flex-row lg:items-start"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#F0ECFA] text-sm font-bold text-[#51418D]">
                        {getInitials(assistant.user.name || "A")}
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
                          {assistant.user.studentProfile?.eligibleStudent?.registrationNumber ||
                            assistant.user.email ||
                            "No additional details"}
                        </p>

                        <p className="mt-2 text-xs font-medium text-[#51418D]">
                          Class: {assistantClassLabel(assistant)}
                        </p>

                        <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-gray-400">
                          Permissions ({assistant.permissions?.length ?? 0})
                        </p>

                        <div className="mt-2 flex flex-wrap gap-2">
                          {(assistant.permissions ?? []).map((permission) => (
                            <span
                              key={permission}
                              className="rounded-lg bg-[#F0ECFA] px-2.5 py-1.5 text-xs font-medium text-[#51418D]"
                            >
                              {PERMISSION_OPTIONS.find(
                                (item) => item.value === permission
                              )?.label ?? permission}
                            </span>
                          ))}
                        </div>

                        <p className="mt-3 text-xs text-gray-400">
                          Appointed{" "}
                          {assistant.appointedAt
                            ? new Date(assistant.appointedAt).toLocaleDateString()
                            : "date unavailable"}
                          {assistant.appointedBy?.name
                            ? ` by ${assistant.appointedBy.name}`
                            : ""}
                        </p>
                      </div>
                    </div>

                    {assistant.isActive && (
                      <div className="flex shrink-0 flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => openEditAssistant(assistant)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCD5ED] px-3 py-2 text-xs font-semibold text-[#51418D] transition hover:bg-[#F3F0FA]"
                        >
                          <Pencil size={14} />
                          Edit permissions
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setError("");
                            setAssistantToRevoke(assistant);
                          }}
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
              Showing {assistants.length} assistant records ·{" "}
              {activeAssistants.length} active · {inactiveAssistants.length} revoked
            </div>
          </section>
        )}
      </div>

      {/* User role editor */}
      {editingUser && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-[#17132F]/60 p-4 backdrop-blur-sm">
          <section
            role="dialog"
            aria-modal="true"
            className="my-auto w-full max-w-xl rounded-2xl border border-[#E9E3F5] bg-white p-5 shadow-2xl sm:p-7"
          >
            <div className="mb-6 flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#9274D5]">
                  Account permissions
                </p>
                <h2 className="mt-1 text-xl font-bold text-[#292469]">
                  Manage user roles
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Update roles for {editingUser.name}.
                </p>
              </div>

              <button
                type="button"
                onClick={closeUserEditor}
                disabled={saving}
                aria-label="Close user editor"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F3F0FA] text-[#51418D] hover:bg-[#E9E3F5] disabled:opacity-50"
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={saveUserChanges} className="space-y-6">
              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Platform role
                </label>

                <select
                  value={selectedPlatformRole}
                  onChange={(event) =>
                    setSelectedPlatformRole(
                      event.target.value as PlatformRole
                    )
                  }
                  className="w-full rounded-xl border border-gray-200 bg-[#FCFBFE] px-4 py-3 text-sm outline-none focus:border-[#9274D5]"
                >
                  {PLATFORM_ROLES.map((role) => (
                    <option key={role} value={role}>
                      {role.replaceAll("_", " ")}
                    </option>
                  ))}
                </select>

                <p className="mt-2 text-xs text-gray-500">
                  Platform roles control access to administration areas.
                </p>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-gray-700">
                  Organizational roles
                </h3>
                <p className="mt-1 text-xs text-gray-500">
                  A user may have more than one organizational responsibility.
                </p>

                <div className="mt-3 space-y-2">
                  {ORGANIZATION_ROLES.map((role) => (
                    <label
                      key={role}
                      className="flex cursor-pointer items-center gap-3 rounded-xl border border-[#E9E3F5] p-3 transition hover:bg-[#FCFBFE]"
                    >
                      <input
                        type="checkbox"
                        checked={selectedOrganizationRoles.includes(role)}
                        onChange={() => toggleOrganizationRole(role)}
                        className="h-4 w-4 accent-[#292469]"
                      />
                      <span className="text-sm font-medium text-gray-700">
                        {role.replaceAll("_", " ")}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              {selectedOrganizationRoles.includes("CLASS_REP") &&
                !roleList(editingUser).includes("CLASS_REP") && (
                  <div className="rounded-xl border border-[#E9E3F5] bg-[#FCFBFE] p-4">
                    <label className="mb-2 block text-sm font-semibold text-gray-700">
                      Assign an existing class (optional)
                    </label>

                    <select
                      value={selectedClassId}
                      onChange={(event) =>
                        setSelectedClassId(event.target.value)
                      }
                      className="w-full rounded-xl border border-gray-200 bg-white px-3 py-3 text-sm outline-none focus:border-[#9274D5]"
                    >
                      <option value="">
                        No class assignment — allow the representative to create one
                      </option>

                      {classes.map((classItem) => (
                        <option key={classItem.id} value={classItem.id}>
                          {classLabel(classItem)}
                        </option>
                      ))}
                    </select>

                    <p className="mt-2 text-xs text-gray-500">
                      You do not need to create a class for a first-time representative.
                    </p>
                  </div>
                )}

              <div className="flex flex-col-reverse gap-3 border-t border-[#F0EDF5] pt-5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={closeUserEditor}
                  disabled={saving}
                  className="rounded-xl border border-gray-200 px-5 py-3 text-sm font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#292469] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#40358B] disabled:opacity-50"
                >
                  {saving ? (
                    <Loader2 size={17} className="animate-spin" />
                  ) : (
                    <CheckCircle2 size={17} />
                  )}
                  Save role changes
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {/* Assistant appointment / permission editor */}
      {showAssistantModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-[#17132F]/60 p-4 backdrop-blur-sm">
          <section
            role="dialog"
            aria-modal="true"
            className="my-auto w-full max-w-xl rounded-2xl border border-[#E9E3F5] bg-white p-5 shadow-2xl sm:p-7"
          >
            <div className="mb-6 flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#9274D5]">
                  Global class management
                </p>
                <h2 className="mt-1 text-xl font-bold text-[#292469]">
                  {editingAssistant
                    ? "Update assistant permissions"
                    : "Appoint class assistant"}
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  {editingAssistant
                    ? `Manage access for ${editingAssistant.user.name}.`
                    : "Choose a class and appoint one of its eligible students."}
                </p>
              </div>

              <button
                type="button"
                onClick={closeAssistantModal}
                disabled={saving}
                aria-label="Close assistant form"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F3F0FA] text-[#51418D] hover:bg-[#E9E3F5] disabled:opacity-50"
              >
                <X size={19} />
              </button>
            </div>

            <form
              onSubmit={
                editingAssistant
                  ? updateAssistantPermissions
                  : appointAssistant
              }
              className="space-y-5"
            >
              {!editingAssistant && (
                <>
                  <div>
                    <label className="mb-2 block text-sm font-semibold text-gray-700">
                      Select class
                    </label>

                    <select
                      value={selectedAssistantClassId}
                      onChange={(event) => {
                        const classId = event.target.value;
                        setSelectedAssistantClassId(classId);
                        setSelectedAssistantUserId("");
                        setEligibleStudents([]);
                        if (classId) void loadEligibleStudents(classId);
                      }}
                      required
                      className="w-full rounded-xl border border-gray-200 bg-[#FCFBFE] px-4 py-3 text-sm outline-none focus:border-[#9274D5]"
                    >
                      <option value="">Choose a class...</option>
                      {classes.map((classItem) => (
                        <option key={classItem.id} value={classItem.id}>
                          {classLabel(classItem)}
                        </option>
                      ))}
                    </select>
                  </div>

                  {selectedAssistantClassId && (
                    <div>
                      <label className="mb-2 block text-sm font-semibold text-gray-700">
                        Select eligible student
                      </label>

                      <select
                        value={selectedAssistantUserId}
                        onChange={(event) =>
                          setSelectedAssistantUserId(event.target.value)
                        }
                        required
                        disabled={eligibleStudentsLoading}
                        className="w-full rounded-xl border border-gray-200 bg-[#FCFBFE] px-4 py-3 text-sm outline-none focus:border-[#9274D5] disabled:opacity-50"
                      >
                        <option value="">
                          {eligibleStudentsLoading
                            ? "Loading eligible students..."
                            : "Choose a student..."}
                        </option>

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

                      {!eligibleStudentsLoading &&
                        availableStudents.length === 0 && (
                          <p className="mt-2 text-xs text-amber-700">
                            No eligible, unappointed students are available for this class.
                          </p>
                        )}
                    </div>
                  )}
                </>
              )}

              {editingAssistant && (
                <div className="rounded-xl bg-[#F7F5FB] p-4">
                  <p className="text-sm font-semibold text-gray-800">
                    {editingAssistant.user.name}
                  </p>
                  <p className="mt-1 text-xs text-gray-500">
                    {assistantClassLabel(editingAssistant)}
                  </p>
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

                <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
                  {PERMISSION_OPTIONS.map((permission) => (
                    <label
                      key={permission.value}
                      className="flex cursor-pointer items-start gap-3 rounded-xl border border-[#E9E3F5] p-3 transition hover:bg-[#FCFBFE]"
                    >
                      <input
                        type="checkbox"
                        checked={selectedPermissions.includes(permission.value)}
                        onChange={() => togglePermission(permission.value)}
                        className="mt-1 h-4 w-4 accent-[#292469]"
                      />

                      <span>
                        <span className="block text-sm font-semibold text-gray-700">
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

              <div className="flex flex-col-reverse gap-3 border-t border-[#F0EDF5] pt-5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={closeAssistantModal}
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
                    (!editingAssistant &&
                      (!selectedAssistantClassId ||
                        !selectedAssistantUserId ||
                        eligibleStudentsLoading))
                  }
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#292469] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#40358B] disabled:opacity-50"
                >
                  {saving ? (
                    <Loader2 size={17} className="animate-spin" />
                  ) : (
                    <CheckCircle2 size={17} />
                  )}
                  {editingAssistant ? "Save permissions" : "Appoint assistant"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {/* Revoke confirmation */}
      {assistantToRevoke && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-[#17132F]/60 p-4 backdrop-blur-sm">
          <section
            role="dialog"
            aria-modal="true"
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
              <Shield size={23} />
            </div>

            <h2 className="mt-4 text-lg font-bold text-[#292469]">
              Revoke assistant access?
            </h2>

            <p className="mt-2 text-sm leading-6 text-gray-500">
              This will revoke{" "}
              <strong>{assistantToRevoke.user.name}</strong>&apos;s assistant
              access for{" "}
              <strong>{assistantClassLabel(assistantToRevoke)}</strong>.
            </p>

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setAssistantToRevoke(null)}
                disabled={revoking}
                className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={() => void revokeAssistant()}
                disabled={revoking}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
              >
                {revoking && (
                  <Loader2 size={16} className="animate-spin" />
                )}
                Revoke access
              </button>
            </div>
          </section>
        </div>
      )}
    </DashboardShell>
  );
}
