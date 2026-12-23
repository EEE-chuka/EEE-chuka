import type { ReactNode } from "react";
import { ClassRepProvider } from "@/components/class-rep/class-rep-provider";

export default function ClassRepDashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <ClassRepProvider>
      {children}
    </ClassRepProvider>
  );
}