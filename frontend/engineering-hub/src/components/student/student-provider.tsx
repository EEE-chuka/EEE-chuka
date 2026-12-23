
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
  refreshStudent: () => Promise<void>;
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

  const refreshStudent = useCallback(async () => {
    try {
      setIsLoading(true);
      setError("");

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
  }, [router]);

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
      refreshStudent,
    }),
    [student, classData, isLoading, error, refreshStudent]
  );

  return (
    <StudentContext.Provider value={value}>
      {children}
    </StudentContext.Provider>
  );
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
