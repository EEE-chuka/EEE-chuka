"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/features/auth/auth-context";
import { getMyClass } from "@/features/class-rep/api";
import type { ClassList } from "@/features/class-rep/types";
import ClassRepScheduleManagement from "@/features/class-rep/class-rep-schedule-management";

export default function ClassRepTimetablePage() {
  const router = useRouter();
  const { user, loading: authLoading, isAuthenticated } = useAuth();

  const [classList, setClassList] = useState<ClassList | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (authLoading) return;

    if (!isAuthenticated || !user) {
      router.replace("/auth/student/login");
      return;
    }

    const hasAccess =
      user.organizationRoles?.includes("CLASS_REP") ||
      user.platformRole === "SUPER_ADMIN";

    if (!hasAccess) {
      router.replace("/academics");
      return;
    }

    let cancelled = false;

    async function loadAssignedClass() {
      setLoading(true);
      setError("");

      try {
        const assignedClass = await getMyClass();

        if (cancelled) return;

        if (!assignedClass) {
          router.replace("/academics/class-register");
          return;
        }

        setClassList(assignedClass);
      } catch (err) {
        if (cancelled) return;

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load your assigned class.",
        );
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadAssignedClass();

    return () => {
      cancelled = true;
    };
  }, [authLoading, isAuthenticated, user, router]);

  if (authLoading || loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <p className="text-sm text-slate-500">
          Loading your class timetable...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <section className="rounded-2xl border border-red-200 bg-red-50 p-6">
        <h1 className="text-lg font-semibold text-red-900">
          Unable to load timetable
        </h1>
        <p className="mt-2 text-sm text-red-700">{error}</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-4 rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800"
        >
          Try again
        </button>
      </section>
    );
  }

  if (!classList) return null;

  return (
    <ClassRepScheduleManagement classListId={classList.id} mode="timetable" />
  );
}
