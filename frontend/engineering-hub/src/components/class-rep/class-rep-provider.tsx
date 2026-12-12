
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

export type ClassAssistantPermission =
  | "VIEW_CLASS"
  | "MANAGE_STUDENTS"
  | "MANAGE_UNITS"
  | "MANAGE_TIMETABLE"
  | "MANAGE_EXAMS"
  | "MANAGE_RESOURCES"
  | "VIEW_EXAM_CARDS"
  | "MANAGE_ASSISTANTS";

export type ClassRepClass = {
  id: string;
  yearOfStudy: number;
  semester: number;
  status: string;
  eligibleStudentCount: number;
  totalStudentRecords: number;

  // Class leadership and delegated access
  isMainRepresentative: boolean;
  isAssistant: boolean;
  permissions: ClassAssistantPermission[];

  programme: {
    id: string;
    name: string;
    code: string;
    faculty: {
      id: string;
      name: string;
      code: string;
    };
  };

  academicYear: {
    id: string;
    name: string;
    startYear: number;
    endYear: number;
  };
};

type ClassRepContextValue = {
  classData: ClassRepClass | null;
  isLoading: boolean;
  error: string;
  refreshClass: () => Promise<void>;
};

type ApiResponse<T> = {
  success: boolean;
  message?: string;
  data: T;
};

const ClassRepContext = createContext<ClassRepContextValue | undefined>(
  undefined
);

export function ClassRepProvider({
  children,
}: {
  children: ReactNode;
}) {
  const router = useRouter();

  const [classData, setClassData] = useState<ClassRepClass | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const refreshClass = useCallback(async () => {
    try {
      setIsLoading(true);
      setError("");

      const response = await fetch("/api/academics/my-class/overview", {
        method: "GET",
        cache: "no-store",
      });

      if (response.status === 401 || response.status === 403) {
        router.replace("/login");
        return;
      }

      const result: ApiResponse<ClassRepClass | null> =
        await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to retrieve your class information."
        );
      }

      if (!result.data) {
        setClassData(null);
        router.replace("/class-rep/register");
        return;
      }

      setClassData(result.data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to retrieve your class information."
      );
    } finally {
      setIsLoading(false);
    }
  }, [router]);

  useEffect(() => {
    let active = true;

    void Promise.resolve().then(() => {
      if (active) void refreshClass();
    });

    return () => {
      active = false;
    };
  }, [refreshClass]);

  const value = useMemo(
    () => ({
      classData,
      isLoading,
      error,
      refreshClass,
    }),
    [classData, isLoading, error, refreshClass]
  );

  return (
    <ClassRepContext.Provider value={value}>
      {children}
    </ClassRepContext.Provider>
  );
}

export function useClassRep() {
  const context = useContext(ClassRepContext);

  if (!context) {
    throw new Error(
      "useClassRep must be used inside a ClassRepProvider."
    );
  }

  return context;
}
export function useOptionalClassRep() {
  return useContext(ClassRepContext);
}
