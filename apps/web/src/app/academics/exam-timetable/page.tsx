"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/features/auth/auth-context";
import { getAcademicClassId } from "@/features/academics/get-academic-class";
import ExamTimetablePage from "@/features/exams/exam-timetable-page";

export default function Page() {
  const { user, loading } = useAuth();
  const [classListId, setClassListId] = useState<string | undefined>();
  const [classResolved, setClassResolved] = useState(false);

  useEffect(() => {
    if (loading) return;

    let cancelled = false;

    async function resolveClass() {
      setClassResolved(false);

      try {
        const id = await getAcademicClassId(user);

        if (!cancelled) {
          setClassListId(id ?? undefined);
        }
      } catch (error) {
        console.error("Failed to resolve academic class:", error);

        if (!cancelled) {
          setClassListId(undefined);
        }
      } finally {
        if (!cancelled) {
          setClassResolved(true);
        }
      }
    }

    void resolveClass();

    return () => {
      cancelled = true;
    };
  }, [user, loading]);

  if (loading || !classResolved) {
    return (
      <main className="mx-auto max-w-7xl px-4 py-12 text-center text-slate-600">
        Loading your exam timetable...
      </main>
    );
  }

  if (!classListId) {
    return (
      <main className="mx-auto max-w-7xl px-4 py-12 text-center">
        <h1 className="text-xl font-bold text-slate-900">
          Exam timetable unavailable
        </h1>
        <p className="mt-2 text-slate-600">
          We could not determine your academic class. Please check your student
          profile or contact your class representative.
        </p>
      </main>
    );
  }

  return <ExamTimetablePage classListId={classListId} />;
}
