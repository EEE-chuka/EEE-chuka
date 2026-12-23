
import type { ReactNode } from "react";
import { StudentProvider } from "@/components/student/student-provider";

export default function StudentDashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <StudentProvider>
      {children}
    </StudentProvider>
  );
}
