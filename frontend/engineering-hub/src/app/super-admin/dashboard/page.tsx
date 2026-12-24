
"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  BookOpen,
  Building2,
  CreditCard,
  GraduationCap,
  Package,
  RefreshCw,
  ShieldCheck,
  Users,
  Wrench,
} from "lucide-react";

import DashboardShell from "@/components/dashboard/dashboard-shell";

type DashboardOverview = {
  overview: {
    totalUsers: number;
    totalStudents: number;
    totalAdministrators: number;
  };
  academics: {
    totalFaculties: number;
    totalProgrammes: number;
    totalClassLists: number;
    totalUnits: number;
    totalResources: number;
    publishedResources: number;
  };
  marketplace: {
    totalProducts: number;
    publishedListings: number;
    pendingListings: number;
    awaitingPaymentListings: number;
  };
  payments: {
    totalTransactions: number;
    successfulTransactions: number;
    pendingTransactions: number;
    failedTransactions: number;
  };
  system: {
    maintenanceMode: boolean;
  };
};

type ApiResponse = {
  success: boolean;
  message?: string;
  data?: DashboardOverview;
};

const numberFormatter = new Intl.NumberFormat("en-KE");

function formatNumber(value: number) {
  return numberFormatter.format(value ?? 0);
}

function StatCard({
  label,
  value,
  description,
  icon: Icon,
}: {
  label: string;
  value: number;
  description: string;
  icon: React.ElementType;
}) {
  return (
    <article className="rounded-2xl border border-[#EEEAF5] bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-slate-500">{label}</p>
          <p className="mt-3 text-2xl font-bold tracking-tight text-[#292469] sm:text-3xl">
            {formatNumber(value)}
          </p>
          <p className="mt-2 text-[11px] text-slate-400">{description}</p>
        </div>

        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#F0ECFA] text-[#7657B8]">
          <Icon size={21} />
        </div>
      </div>
    </article>
  );
}

function SectionHeading({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div>
      <h2 className="text-base font-bold text-[#292469]">{title}</h2>
      <p className="mt-1 text-xs text-slate-500">{description}</p>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-7" aria-busy="true">
      <div className="h-36 animate-pulse rounded-2xl bg-slate-200" />

      {[1, 2, 3].map((section) => (
        <section key={section} className="space-y-4">
          <div className="h-5 w-40 animate-pulse rounded bg-slate-200" />
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-28 animate-pulse rounded-2xl bg-slate-200"
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

export default function SuperAdminDashboardPage() {
  const [overview, setOverview] = useState<DashboardOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadOverview = useCallback(async (signal?: AbortSignal) => {
    try {
      setError("");

      const response = await fetch(
        "/api/super-admin/dashboard/overview",
        {
          method: "GET",
          cache: "no-store",
          signal,
        }
      );

      const result = (await response.json()) as ApiResponse;

      if (!response.ok || !result.success || !result.data) {
        throw new Error(
          result.message || "Unable to load dashboard overview."
        );
      }

      if (!signal?.aborted) {
        setOverview(result.data);
      }
    } catch (err) {
      if (signal?.aborted) return;

      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while loading the dashboard."
      );
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    // Defer the initial request so state updates occur outside the effect body.
    const timeoutId = window.setTimeout(() => {
      void loadOverview(controller.signal);
    }, 0);

    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [loadOverview]);

  async function handleRefresh() {
    setRefreshing(true);
    await loadOverview();
  }

  return (
    <DashboardShell
      role="SUPER_ADMIN"
      title="Super Admin Overview"
      description="Central management and platform performance"
      userName="Super Administrator"
    >
      <div className="mx-auto max-w-[1500px] space-y-8">
        {/* Page heading */}
        <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#9274D5]">
              Engineering Hub Control Centre
            </p>

            <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#292469] sm:text-3xl">
              Platform Overview
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              Monitor users, academics, marketplace activity and payments
              from one central dashboard.
            </p>
          </div>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={loading || refreshing}
            className="inline-flex min-h-10 items-center justify-center gap-2 self-start rounded-xl border border-[#E6E0F0] bg-white px-4 text-xs font-semibold text-[#292469] transition hover:bg-[#F5F2FB] disabled:cursor-not-allowed disabled:opacity-60 sm:self-center"
          >
            <RefreshCw
              size={15}
              className={refreshing ? "animate-spin" : ""}
            />
            Refresh overview
          </button>
        </section>

        {loading ? (
          <DashboardSkeleton />
        ) : error ? (
          <section className="rounded-2xl border border-red-200 bg-white p-6">
            <div className="flex items-start gap-3">
              <Activity className="mt-0.5 text-red-600" size={20} />

              <div>
                <h2 className="font-bold text-red-700">
                  Dashboard could not be loaded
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
        ) : overview ? (
          <>
            {/* Platform overview */}
            <section className="rounded-2xl bg-gradient-to-br from-[#292469] to-[#51439A] p-5 text-white shadow-sm sm:p-7">
              <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
                <div>
                  <div className="flex items-center gap-2 text-white/70">
                    <ShieldCheck size={17} />
                    <span className="text-[11px] font-semibold uppercase tracking-wider">
                      Super Admin Control Centre
                    </span>
                  </div>

                  <h2 className="mt-3 text-xl font-bold sm:text-2xl">
                    Welcome to Engineering Hub
                  </h2>

                  <p className="mt-2 max-w-xl text-xs leading-6 text-white/70">
                    Your central workspace for monitoring and managing
                    the entire platform.
                  </p>
                </div>

                <div className="rounded-xl border border-white/15 bg-white/10 px-4 py-3">
                  <p className="text-[10px] font-medium text-white/65">
                    Platform status
                  </p>
                  <div className="mt-2 flex items-center gap-2">
                    <span
                      className={`h-2.5 w-2.5 rounded-full ${overview.system.maintenanceMode
                          ? "bg-amber-400"
                          : "bg-emerald-400"
                        }`}
                    />
                    <span className="text-sm font-bold">
                      {overview.system.maintenanceMode
                        ? "Maintenance mode"
                        : "Operational"}
                    </span>
                  </div>
                </div>
              </div>
            </section>

            {/* Users */}
            <section className="space-y-4">
              <SectionHeading
                title="Platform users"
                description="A snapshot of registered accounts and platform administrators."
              />

              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                <StatCard
                  label="Total users"
                  value={overview.overview.totalUsers}
                  description="All registered platform accounts"
                  icon={Users}
                />

                <StatCard
                  label="Students"
                  value={overview.overview.totalStudents}
                  description="Registered student profiles"
                  icon={GraduationCap}
                />

                <StatCard
                  label="Administrators"
                  value={overview.overview.totalAdministrators}
                  description="Admins and Super Admins"
                  icon={ShieldCheck}
                />
              </div>
            </section>

            {/* Academics */}
            <section className="space-y-4">
              <SectionHeading
                title="Academic management"
                description="Monitor the academic structure and learning resources."
              />

              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                <StatCard
                  label="Faculties"
                  value={overview.academics.totalFaculties}
                  description="Registered faculties"
                  icon={Building2}
                />

                <StatCard
                  label="Programmes"
                  value={overview.academics.totalProgrammes}
                  description="Academic programmes"
                  icon={GraduationCap}
                />

                <StatCard
                  label="Class lists"
                  value={overview.academics.totalClassLists}
                  description="Created academic class lists"
                  icon={Users}
                />

                <StatCard
                  label="Units"
                  value={overview.academics.totalUnits}
                  description="Registered academic units"
                  icon={BookOpen}
                />

                <StatCard
                  label="Total resources"
                  value={overview.academics.totalResources}
                  description="Uploaded academic resources"
                  icon={BookOpen}
                />

                <StatCard
                  label="Published resources"
                  value={overview.academics.publishedResources}
                  description="Resources available to students"
                  icon={BookOpen}
                />
              </div>
            </section>

            {/* Marketplace */}
            <section className="space-y-4">
              <SectionHeading
                title="Marketplace"
                description="Monitor product listings and their publication status."
              />

              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard
                  label="Total products"
                  value={overview.marketplace.totalProducts}
                  description="All marketplace products"
                  icon={Package}
                />

                <StatCard
                  label="Published listings"
                  value={overview.marketplace.publishedListings}
                  description="Visible marketplace listings"
                  icon={Package}
                />

                <StatCard
                  label="Pending review"
                  value={overview.marketplace.pendingListings}
                  description="Awaiting listing review"
                  icon={Activity}
                />

                <StatCard
                  label="Awaiting payment"
                  value={overview.marketplace.awaitingPaymentListings}
                  description="Listings awaiting payment"
                  icon={CreditCard}
                />
              </div>
            </section>

            {/* Payments */}
            <section className="space-y-4">
              <SectionHeading
                title="Payments"
                description="A combined snapshot of marketplace-related payment records."
              />

              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard
                  label="Total transactions"
                  value={overview.payments.totalTransactions}
                  description="Advertisement and inquiry payments"
                  icon={CreditCard}
                />

                <StatCard
                  label="Successful"
                  value={overview.payments.successfulTransactions}
                  description="Confirmed transactions"
                  icon={CreditCard}
                />

                <StatCard
                  label="Pending"
                  value={overview.payments.pendingTransactions}
                  description="Transactions awaiting confirmation"
                  icon={Activity}
                />

                <StatCard
                  label="Failed"
                  value={overview.payments.failedTransactions}
                  description="Failed payment records"
                  icon={CreditCard}
                />
              </div>
            </section>

            {/* System */}
            <section className="rounded-2xl border border-[#EEEAF5] bg-white p-5">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F0ECFA] text-[#7657B8]">
                  <Wrench size={19} />
                </div>

                <div>
                  <h2 className="text-sm font-bold text-[#292469]">
                    System status
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Maintenance mode is currently{" "}
                    <strong>
                      {overview.system.maintenanceMode ? "enabled" : "disabled"}
                    </strong>.
                  </p>
                </div>
              </div>
            </section>
          </>
        ) : null}
      </div>
    </DashboardShell>
  );
}
