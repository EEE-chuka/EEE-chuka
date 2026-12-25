
"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import type { ClassAcademicAvailability } from "@/components/dashboard/dashboard-navigation";

export type StudentClass = {
  id: string;
  yearOfStudy: number;
  semester: number;
  status: string;

  programme: {
    id: string;
    name: string;
    code: string;
  };

  academicYear: {
    id: string;
    name: string;
    startYear: number;
    endYear: number;
  };
};

export type StudentAccount = {
  id: string;
  name: string;
  email: string | null;
  platformRole: string;
  organizationRoles: string[];

  studentProfile: {
    id: string;
    status: string;

    eligibleStudent: {
      id: string;
      name: string;
      registrationNumber: string;
      eligibilityStatus: string;

      classList: StudentClass;
    };
  } | null;
};

type StudentContextValue = {
  student: StudentAccount | null;
  classData: StudentClass | null;
  isLoading: boolean;
  error: string;
  availability: ClassAcademicAvailability | null;
  refreshStudent: () => Promise<void>;
  refreshAvailability: (classListId?: string) => Promise<void>;
};

type ApiResponse<T> = {
  success: boolean;
  message?: string;
  data: T;
};

const StudentContext = createContext<
  StudentContextValue | undefined
>(undefined);

export function StudentProvider({
  children,
}: {
  children: ReactNode;
}) {
  const router = useRouter();

  const [student, setStudent] =
    useState<StudentAccount | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [availability, setAvailability] = useState<ClassAcademicAvailability | null>(null);

  const refreshAvailability = useCallback(async (classListId?: string) => {
    const targetClassId =
      classListId ??
      student?.studentProfile?.eligibleStudent?.classList.id;

    if (!targetClassId) {
      setAvailability(null);
      return;
    }

    const unavailableDefaults: ClassAcademicAvailability = {
      classListId: targetClassId,
      classTimetableEnabled: false,
      catTimetableEnabled: false,
      examTimetableEnabled: false,
      examCardsEnabled: false,
    };

    try {
      const response = await fetch(
        `/api/academics/availability/${encodeURIComponent(targetClassId)}`,
        { method: "GET", cache: "no-store" }
      );
      const result: ApiResponse<ClassAcademicAvailability> = await response.json();
      if (!response.ok || !result.success || !result.data) {
        setAvailability(unavailableDefaults);
        return;
      }
      setAvailability(result.data);
    } catch {
      // Fail closed: do not expose class services if availability cannot be confirmed.
      setAvailability(unavailableDefaults);
    }
  }, [student]);

  const refreshStudent = useCallback(async () => {
    try {
      setIsLoading(true);
      setError("");
      setAvailability(null);

      const response = await fetch("/api/auth/me", {
        method: "GET",
        cache: "no-store",
      });

      if (response.status === 401) {
        router.replace("/student/login");
        return;
      }

      if (!response.ok) {
        const result = await response.json().catch(() => null);

        throw new Error(
          result?.message || "Unable to retrieve your student account."
        );
      }

      const result: ApiResponse<StudentAccount> =
        await response.json();

      if (!result.success || !result.data) {
        throw new Error(
          result.message || "Unable to retrieve your student account."
        );
      }

      const account = result.data;

      // Make sure this account belongs to a student.
      if (!account.organizationRoles?.includes("STUDENT")) {
        router.replace("/");
        return;
      }

      // A student must have a profile and linked class information.
      if (
        !account.studentProfile?.eligibleStudent?.classList
      ) {
        setStudent(null);
        throw new Error(
          "Your student profile or class information could not be found. Please contact your class representative or administrator."
        );
      }

      await refreshAvailability(account.studentProfile.eligibleStudent.classList.id);
      setStudent(account);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to retrieve your student account."
      );
    } finally {
      setIsLoading(false);
    }
  }, [router, refreshAvailability]);

  useEffect(() => {
    let active = true;

    void Promise.resolve().then(() => {
      if (active) void refreshStudent();
    });

    return () => {
      active = false;
    };
  }, [refreshStudent]);

  const classData =
    student?.studentProfile?.eligibleStudent?.classList ?? null;

  const value = useMemo(
    () => ({
      student,
      classData,
      isLoading,
      error,
      availability,
      refreshStudent,
      refreshAvailability,
    }),
    [student, classData, isLoading, error, availability, refreshStudent, refreshAvailability]
  );

  return (
    <StudentContext.Provider value={value}>
      {children}
    </StudentContext.Provider>
  );
}

export function useOptionalStudent() {
  return useContext(StudentContext);
}

export function useStudent() {
  const context = useContext(StudentContext);

  if (!context) {
    throw new Error(
      "useStudent must be used inside a StudentProvider."
    );
  }

  return context;
}
