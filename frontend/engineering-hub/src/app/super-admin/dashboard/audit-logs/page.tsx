
"use client";

import { useCallback, useEffect, useState } from "react";
import {
  History,
  RefreshCw,
  Search,
  ChevronLeft,
  ChevronRight,
  Settings2,
  User,
  CalendarDays,
  AlertCircle,
  Activity,
  ShieldCheck,
} from "lucide-react";

import DashboardShell from "@/components/dashboard/dashboard-shell";

type Tab = "settings" | "activity";

type SettingKey =
  | "marketplace.advertisement_fee"
  | "marketplace.listing_duration_days"
  | "marketplace.inquiry_unlock_fee"
  | "elections.advertisement_fee"
  | "platform.maintenance_mode";

type SettingChange = {
  id: string;
  settingKey: SettingKey;
  oldValue: unknown;
  newValue: unknown;
  reason: string | null;
  createdAt: string;
  changedBy: {
    id: string;
    name: string | null;
    email: string | null;
  } | null;
};

type AuditLog = {
  id: string;
  action: string;
  entityType: string;
  entityId: string | null;
  description: string;
  metadata: unknown;
  createdAt: string;
  actor: {
    id: string;
    name: string | null;
    email: string | null;
  } | null;
};

type Pagination = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

type ApiResponse<T> = {
  success: boolean;
  message?: string;
  data?: {
    items: T[];
    pagination: Pagination;
  };
};

const SETTING_OPTIONS: { value: SettingKey; label: string }[] = [
  {
    value: "marketplace.advertisement_fee",
    label: "Marketplace advertisement fee",
  },
  {
    value: "marketplace.listing_duration_days",
    label: "Marketplace listing duration",
  },
  {
    value: "marketplace.inquiry_unlock_fee",
    label: "Inquiry unlock fee",
  },
  {
    value: "elections.advertisement_fee",
    label: "Election advertisement fee",
  },
  {
    value: "platform.maintenance_mode",
    label: "Maintenance mode",
  },
];

const ACTION_OPTIONS = [
  // User and role management
  "USER_ROLE_UPDATED",
  "ADMIN_PROMOTED",
  "PLATFORM_ROLE_UPDATED",
  "ORGANIZATION_ROLE_ASSIGNED",
  "ORGANIZATION_ROLE_REMOVED",

  // Class assistant management
  "CLASS_REP_ASSIGNED",
  "CLASS_ASSISTANT_APPOINTED",
  "CLASS_ASSISTANT_REAPPOINTED",
  "CLASS_ASSISTANT_PERMISSIONS_UPDATED",
  "CLASS_ASSISTANT_REVOKED",

  // Academic administration
  "FACULTY_CREATED",
  "PROGRAMME_CREATED",
  "ACADEMIC_YEAR_CREATED",
  "ACADEMIC_YEAR_UPDATED",

  // Student eligibility and records
  "ELIGIBILITY_REMOVAL_APPROVED",
  "ELIGIBILITY_REMOVAL_REJECTED",
  "ELIGIBLE_STUDENT_CREATED",
  "ELIGIBLE_STUDENTS_BULK_UPLOADED",
  "ELIGIBLE_STUDENT_UPDATED",
  "ELIGIBLE_STUDENT_DELETED",
  "ELIGIBLE_STUDENT_REVOKED",
  "STUDENT_STATUS_UPDATED",

  // Homepage management
  "HERO_SLIDE_CREATED",
  "HERO_SLIDE_UPDATED",
  "HERO_SLIDE_DELETED",

  // Units management
  "UNIT_CREATED",
  "UNIT_UPDATED",
  "UNIT_DELETED",

  // Timetable management
  "TIMETABLE_ENTRY_CREATED",
  "TIMETABLE_ENTRY_UPDATED",
  "TIMETABLE_ENTRY_DELETED",

  // Examination management
  "EXAM_ENTRY_CREATED",
  "EXAM_ENTRY_UPDATED",
  "EXAM_ENTRY_DELETED",

  // Academic resource management
"RESOURCE_CREATED",
"RESOURCE_PUBLISHED",
"RESOURCE_UNPUBLISHED",
"RESOURCE_TEXT_UPDATED",
"RESOURCE_ORIGINAL_FILE_DELETED",
"RESOURCE_DELETED",

"MARKETPLACE_PRODUCT_CREATED",
"MARKETPLACE_PRODUCT_UPDATED",
"MARKETPLACE_PRODUCT_DELETED",

"MARKETPLACE_AD_PAYMENT_INITIATED",
"MARKETPLACE_AD_PAYMENT_FAILED",
"MARKETPLACE_AD_PAYMENT_CONFIRMED",
"MARKETPLACE_PRODUCT_PUBLISHED",

"INQUIRY_PAYMENT_INITIATED",
"INQUIRY_PAYMENT_FAILED",
"INQUIRY_PAYMENT_CONFIRMED",
"INQUIRY_CONTACT_UNLOCKED",

"INQUIRY_CREATED",
"INQUIRY_CLOSED",
"INQUIRY_CONTACT_ACCESSED",

"MARKETPLACE_SELLER_CONTACT_CLICKED",
];

function getSettingLabel(key: SettingKey) {
  return SETTING_OPTIONS.find((item) => item.value === key)?.label ?? key;
}

function formatValue(value: unknown): string {
  if (value === null || value === undefined) return "Not set";

  if (typeof value === "boolean") {
    return value ? "Enabled" : "Disabled";
  }

  if (typeof value === "string" || typeof value === "number") {
    return String(value);
  }

  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat("en-KE", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function formatAction(value: string) {
  return value
    .toLowerCase()
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function formatEntity(value: string) {
  return value
    .replace(/_/g, " ")
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function LoadingSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true">
      <div className="h-14 animate-pulse rounded-xl bg-slate-200" />
      {[1, 2, 3, 4].map((item) => (
        <div
          key={item}
          className="h-28 animate-pulse rounded-2xl bg-slate-200"
        />
      ))}
    </div>
  );
}

function PaginationControls({
  pagination,
  loading,
  onPageChange,
}: {
  pagination: Pagination;
  loading: boolean;
  onPageChange: (page: number) => void;
}) {
  return (
    <section className="flex flex-col justify-between gap-3 rounded-2xl border border-[#EEEAF5] bg-white p-4 sm:flex-row sm:items-center">
      <p className="text-xs text-slate-500">
        Page{" "}
        <strong className="text-[#292469]">{pagination.page}</strong> of{" "}
        <strong className="text-[#292469]">
          {pagination.totalPages}
        </strong>
        {" · "}
        {pagination.total.toLocaleString("en-KE")} total records
      </p>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onPageChange(pagination.page - 1)}
          disabled={pagination.page <= 1 || loading}
          className="inline-flex h-9 items-center gap-1 rounded-lg border border-[#E6E0F0] px-3 text-xs font-semibold text-[#292469] hover:bg-[#F5F2FB] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronLeft size={15} />
          Previous
        </button>

        <button
          type="button"
          onClick={() => onPageChange(pagination.page + 1)}
          disabled={
            pagination.page >= pagination.totalPages || loading
          }
          className="inline-flex h-9 items-center gap-1 rounded-lg border border-[#E6E0F0] px-3 text-xs font-semibold text-[#292469] hover:bg-[#F5F2FB] disabled:cursor-not-allowed disabled:opacity-40"
        >
          Next
          <ChevronRight size={15} />
        </button>
      </div>
    </section>
  );
}

export default function SuperAdminAuditLogsPage() {
  const [activeTab, setActiveTab] = useState<Tab>("settings");

  // System settings history state
  const [settingItems, setSettingItems] = useState<SettingChange[]>([]);
  const [settingPagination, setSettingPagination] = useState<Pagination>({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
  });
  const [selectedSetting, setSelectedSetting] = useState("");

  // General platform activity state
  const [activityItems, setActivityItems] = useState<AuditLog[]>([]);
  const [activityPagination, setActivityPagination] = useState<Pagination>({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
  });
  const [selectedAction, setSelectedAction] = useState("");
  const [selectedEntity, setSelectedEntity] = useState("");

  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadSettingsHistory = useCallback(
    async (page = 1, signal?: AbortSignal) => {
      try {
        // Defer the loading-state update so callers can safely invoke this
        // async loader from an effect without a synchronous effect update.
        await Promise.resolve();
        if (signal?.aborted) return;

        setLoading(true);
        setError("");

        const params = new URLSearchParams({
          page: String(page),
          limit: "20",
        });

        if (selectedSetting) {
          params.set("settingKey", selectedSetting);
        }

        const response = await fetch(
          `/api/settings/history?${params.toString()}`,
          {
            cache: "no-store",
            signal,
          }
        );

        const result =
          (await response.json()) as ApiResponse<SettingChange>;

        if (!response.ok || !result.success || !result.data) {
          throw new Error(
            result.message || "Unable to load settings history."
          );
        }

        if (!signal?.aborted) {
          setSettingItems(result.data.items);
          setSettingPagination(result.data.pagination);
        }
      } catch (err) {
        if (signal?.aborted) return;

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load settings history."
        );
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [selectedSetting]
  );

  const loadPlatformActivity = useCallback(
    async (page = 1, signal?: AbortSignal) => {
      try {
        // Defer the loading-state update so callers can safely invoke this
        // async loader from an effect without a synchronous effect update.
        await Promise.resolve();
        if (signal?.aborted) return;

        setLoading(true);
        setError("");

        const params = new URLSearchParams({
          page: String(page),
          limit: "20",
        });

        if (selectedAction) {
          params.set("action", selectedAction);
        }

        if (selectedEntity) {
          params.set("entityType", selectedEntity);
        }

        const response = await fetch(
          `/api/audit-logs?${params.toString()}`,
          {
            cache: "no-store",
            signal,
          }
        );

        const result = (await response.json()) as ApiResponse<AuditLog>;

        if (!response.ok || !result.success || !result.data) {
          throw new Error(
            result.message || "Unable to load platform activity."
          );
        }

        if (!signal?.aborted) {
          setActivityItems(result.data.items);
          setActivityPagination(result.data.pagination);
        }
      } catch (err) {
        if (signal?.aborted) return;

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load platform activity."
        );
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [selectedAction, selectedEntity]
  );

  useEffect(() => {
    const controller = new AbortController();

    // Defer the loader invocation so React's effect does not synchronously
    // trigger state updates through the loader's initial setLoading call.
    const timeoutId = window.setTimeout(() => {
      if (activeTab === "settings") {
        void loadSettingsHistory(1, controller.signal);
      } else {
        void loadPlatformActivity(1, controller.signal);
      }
    }, 0);

    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [
    activeTab,
    loadSettingsHistory,
    loadPlatformActivity,
  ]);

  async function handleRefresh() {
    setRefreshing(true);

    if (activeTab === "settings") {
      await loadSettingsHistory(settingPagination.page);
    } else {
      await loadPlatformActivity(activityPagination.page);
    }
  }

  function changeTab(tab: Tab) {
    setActiveTab(tab);
    setLoading(true);
    setError("");
  }

  function changeSettingFilter(value: string) {
    setSelectedSetting(value);
    setSettingPagination((current) => ({
      ...current,
      page: 1,
    }));
  }

  function changeActionFilter(value: string) {
    setSelectedAction(value);
    setActivityPagination((current) => ({
      ...current,
      page: 1,
    }));
  }

  function changeEntityFilter(value: string) {
    setSelectedEntity(value);
    setActivityPagination((current) => ({
      ...current,
      page: 1,
    }));
  }

  function changeSettingsPage(page: number) {
    if (
      page < 1 ||
      (settingPagination.totalPages > 0 &&
        page > settingPagination.totalPages)
    ) {
      return;
    }

    setLoading(true);
    void loadSettingsHistory(page);
  }

  function changeActivityPage(page: number) {
    if (
      page < 1 ||
      (activityPagination.totalPages > 0 &&
        page > activityPagination.totalPages)
    ) {
      return;
    }

    setLoading(true);
    void loadPlatformActivity(page);
  }

  const currentTotal =
    activeTab === "settings"
      ? settingPagination.total
      : activityPagination.total;

  const currentItems =
    activeTab === "settings" ? settingItems : activityItems;

  return (
    <DashboardShell
      role="SUPER_ADMIN"
      title="Audit Logs"
      description="Review system changes and platform administration activity"
      userName="Super Administrator"
    >
      <div className="mx-auto max-w-[1500px] space-y-7">
        {/* Heading */}
        <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#9274D5]">
              Platform Administration
            </p>

            <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#292469] sm:text-3xl">
              Audit Logs
            </h1>

            <p className="mt-2 max-w-2xl text-sm text-slate-500">
              Review important platform changes, identify who performed
              them and see when they occurred.
            </p>
          </div>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={loading || refreshing}
            className="inline-flex min-h-10 items-center justify-center gap-2 self-start rounded-xl border border-[#E6E0F0] bg-white px-4 text-xs font-semibold text-[#292469] transition hover:bg-[#F5F2FB] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw
              size={15}
              className={refreshing ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </section>

        {/* Summary */}
        <section className="grid gap-4 sm:grid-cols-2">
          <article className="rounded-2xl border border-[#EEEAF5] bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-slate-500">
                  Total records in current section
                </p>
                <p className="mt-2 text-3xl font-bold text-[#292469]">
                  {currentTotal.toLocaleString("en-KE")}
                </p>
              </div>

              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F0ECFA] text-[#7657B8]">
                <History size={21} />
              </div>
            </div>
          </article>

          <article className="rounded-2xl border border-[#EEEAF5] bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-slate-500">
                  Records on current page
                </p>
                <p className="mt-2 text-3xl font-bold text-[#292469]">
                  {currentItems.length}
                </p>
              </div>

              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F0ECFA] text-[#7657B8]">
                {activeTab === "settings" ? (
                  <Settings2 size={21} />
                ) : (
                  <Activity size={21} />
                )}
              </div>
            </div>
          </article>
        </section>

        {/* Tabs */}
        <section className="flex flex-wrap gap-2 rounded-2xl border border-[#EEEAF5] bg-white p-2 shadow-sm">
          <button
            type="button"
            onClick={() => changeTab("settings")}
            className={`inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl px-4 text-xs font-bold transition sm:flex-none ${
              activeTab === "settings"
                ? "bg-[#292469] text-white shadow-sm"
                : "text-slate-500 hover:bg-[#F5F2FB] hover:text-[#292469]"
            }`}
          >
            <Settings2 size={16} />
            System Settings History
          </button>

          <button
            type="button"
            onClick={() => changeTab("activity")}
            className={`inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl px-4 text-xs font-bold transition sm:flex-none ${
              activeTab === "activity"
                ? "bg-[#292469] text-white shadow-sm"
                : "text-slate-500 hover:bg-[#F5F2FB] hover:text-[#292469]"
            }`}
          >
            <ShieldCheck size={16} />
            Platform Activity
          </button>
        </section>

        {/* Filters */}
        <section className="rounded-2xl border border-[#EEEAF5] bg-white p-4 shadow-sm sm:p-5">
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#292469]">
              <Search size={17} />
              Filter records
            </div>

            {activeTab === "settings" ? (
              <select
                value={selectedSetting}
                onChange={(event) =>
                  changeSettingFilter(event.target.value)
                }
                className="min-h-11 w-full rounded-xl border border-[#E6E0F0] bg-white px-3 text-sm text-slate-700 outline-none focus:border-[#7657B8] sm:max-w-md"
              >
                <option value="">All setting changes</option>

                {SETTING_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                <select
                  value={selectedAction}
                  onChange={(event) =>
                    changeActionFilter(event.target.value)
                  }
                  className="min-h-11 w-full rounded-xl border border-[#E6E0F0] bg-white px-3 text-sm text-slate-700 outline-none focus:border-[#7657B8]"
                >
                  <option value="">All actions</option>

                  {ACTION_OPTIONS.map((action) => (
                    <option key={action} value={action}>
                      {formatAction(action)}
                    </option>
                  ))}
                </select>

                <input
                  value={selectedEntity}
                  onChange={(event) =>
                    changeEntityFilter(event.target.value)
                  }
                  placeholder="Filter by entity type..."
                  className="min-h-11 w-full rounded-xl border border-[#E6E0F0] bg-white px-3 text-sm text-slate-700 outline-none placeholder:text-slate-400 focus:border-[#7657B8]"
                />
              </div>
            )}
          </div>
        </section>

        {/* Loading */}
        {loading ? (
          <LoadingSkeleton />
        ) : error ? (
          <section className="rounded-2xl border border-red-200 bg-white p-6">
            <div className="flex items-start gap-3">
              <AlertCircle
                className="mt-0.5 shrink-0 text-red-600"
                size={20}
              />

              <div>
                <h2 className="font-bold text-red-700">
                  Audit records could not be loaded
                </h2>

                <p className="mt-2 text-sm text-slate-600">{error}</p>

                <button
                  type="button"
                  onClick={handleRefresh}
                  disabled={refreshing}
                  className="mt-4 rounded-lg bg-[#292469] px-4 py-2 text-xs font-semibold text-white disabled:opacity-60"
                >
                  Try again
                </button>
              </div>
            </div>
          </section>
        ) : activeTab === "settings" ? (
          /* System Settings History */
          settingItems.length === 0 ? (
            <section className="rounded-2xl border border-dashed border-[#DCD4EB] bg-white px-5 py-14 text-center">
              <History
                size={25}
                className="mx-auto text-[#7657B8]"
              />
              <h2 className="mt-4 text-sm font-bold text-[#292469]">
                No setting changes recorded
              </h2>
              <p className="mx-auto mt-2 max-w-md text-xs leading-5 text-slate-500">
                Changes made to system settings will appear here when
                they are recorded by the platform.
              </p>
            </section>
          ) : (
            <>
              <section className="space-y-4">
                {settingItems.map((item) => (
                  <article
                    key={item.id}
                    className="rounded-2xl border border-[#EEEAF5] bg-white p-5 shadow-sm transition hover:shadow-md"
                  >
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                      <div className="flex items-start gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F0ECFA] text-[#7657B8]">
                          <Settings2 size={19} />
                        </div>

                        <div>
                          <h3 className="text-sm font-bold text-[#292469]">
                            {getSettingLabel(item.settingKey)}
                          </h3>
                          <p className="mt-1 break-all text-[11px] text-slate-400">
                            {item.settingKey}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 text-[11px] text-slate-500">
                        <CalendarDays size={14} />
                        {formatDate(item.createdAt)}
                      </div>
                    </div>

                    <div className="mt-5 grid gap-3 sm:grid-cols-2">
                      <div className="rounded-xl bg-slate-50 p-4">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          Previous value
                        </p>
                        <p className="mt-2 break-all text-sm font-semibold text-slate-600">
                          {formatValue(item.oldValue)}
                        </p>
                      </div>

                      <div className="rounded-xl border border-[#E9E3F5] bg-[#F8F6FC] p-4">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#9274D5]">
                          New value
                        </p>
                        <p className="mt-2 break-all text-sm font-bold text-[#292469]">
                          {formatValue(item.newValue)}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <User size={15} className="shrink-0" />
                        <span>
                          Changed by:{" "}
                          <strong className="font-semibold text-slate-700">
                            {item.changedBy?.name ||
                              item.changedBy?.email ||
                              "Unknown user"}
                          </strong>
                        </span>
                      </div>

                      {item.reason && (
                        <p className="text-xs text-slate-500 sm:max-w-[55%] sm:text-right">
                          <strong className="text-slate-600">
                            Reason:
                          </strong>{" "}
                          {item.reason}
                        </p>
                      )}
                    </div>
                  </article>
                ))}
              </section>

              <PaginationControls
                pagination={settingPagination}
                loading={loading}
                onPageChange={changeSettingsPage}
              />
            </>
          )
        ) : (
          /* General Platform Activity */
          activityItems.length === 0 ? (
            <section className="rounded-2xl border border-dashed border-[#DCD4EB] bg-white px-5 py-14 text-center">
              <Activity
                size={25}
                className="mx-auto text-[#7657B8]"
              />
              <h2 className="mt-4 text-sm font-bold text-[#292469]">
                No platform activity recorded
              </h2>
              <p className="mx-auto mt-2 max-w-md text-xs leading-5 text-slate-500">
                Administrative actions will appear here once they are
                connected to the general audit logger.
              </p>
            </section>
          ) : (
            <>
              <section className="space-y-4">
                {activityItems.map((item) => (
                  <article
                    key={item.id}
                    className="rounded-2xl border border-[#EEEAF5] bg-white p-5 shadow-sm transition hover:shadow-md"
                  >
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                      <div className="flex items-start gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F0ECFA] text-[#7657B8]">
                          <Activity size={19} />
                        </div>

                        <div>
                          <h3 className="text-sm font-bold text-[#292469]">
                            {formatAction(item.action)}
                          </h3>
                          <p className="mt-1 text-[11px] text-slate-400">
                            {formatEntity(item.entityType)}
                            {item.entityId ? ` · ${item.entityId}` : ""}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 text-[11px] text-slate-500">
                        <CalendarDays size={14} />
                        {formatDate(item.createdAt)}
                      </div>
                    </div>

                    <p className="mt-4 text-sm leading-6 text-slate-600">
                      {item.description}
                    </p>

                    {item.metadata !== null &&
                      item.metadata !== undefined && (
                        <details className="mt-4 rounded-xl bg-slate-50 p-3">
                          <summary className="cursor-pointer text-xs font-semibold text-[#292469]">
                            View additional details
                          </summary>
                          <pre className="mt-3 overflow-x-auto whitespace-pre-wrap break-all text-[11px] leading-5 text-slate-600">
                            {JSON.stringify(item.metadata, null, 2)}
                          </pre>
                        </details>
                      )}

                    <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-4 text-xs text-slate-500">
                      <User size={15} className="shrink-0" />
                      <span>
                        Performed by:{" "}
                        <strong className="font-semibold text-slate-700">
                          {item.actor?.name ||
                            item.actor?.email ||
                            "Unknown user"}
                        </strong>
                      </span>
                    </div>
                  </article>
                ))}
              </section>

              <PaginationControls
                pagination={activityPagination}
                loading={loading}
                onPageChange={changeActivityPage}
              />
            </>
          )
        )}
      </div>
    </DashboardShell>
  );
}
