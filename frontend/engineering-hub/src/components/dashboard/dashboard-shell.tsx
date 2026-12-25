
"use client";

import { useState } from "react";
import type { ReactNode } from "react";

import DashboardSidebar from "./sidebar/dashboard-sidebar";
import DashboardNavbar from "./navbar/dashboard-navbar";
import DashboardFooter from "./footer/dashboard-footer";

import {
  dashboardRoleLabels,
  type DashboardRole,
} from "./dashboard-navigation";

import { useOptionalClassRep } from "../class-rep/class-rep-provider";
import { useOptionalStudent } from "../student/student-provider";

type DashboardShellProps = {
  role: DashboardRole;
  title: string;
  description?: string;
  userName?: string;
  children: ReactNode;
};

export default function DashboardShell({
  role,
  title,
  description,
  userName,
  children,
}: DashboardShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const classRepContext = useOptionalClassRep();
  const studentContext = useOptionalStudent();
  const classData = classRepContext?.classData;

  return (
    <div className="min-h-screen bg-[#E8E0F5] p-0 sm:p-3 lg:p-5">
      <div className="relative mx-auto min-h-screen max-w-[1800px] overflow-hidden bg-white shadow-xl sm:min-h-[calc(100vh-24px)] sm:rounded-2xl lg:min-h-[calc(100vh-40px)]">

        <DashboardSidebar
          role={role}
          mobileOpen={mobileOpen}
          onClose={() => setMobileOpen(false)}
          permissions={classData?.permissions ?? []}
          isMainRepresentative={classData?.isMainRepresentative ?? false}
          availability={studentContext?.availability ?? null}
        />

        <div className="min-h-screen lg:pl-[250px]">

          {/* Fixed navbar */}
          <DashboardNavbar
            title={title}
            description={description}
            userName={userName}
            roleLabel={dashboardRoleLabels[role]}
            onMenuClick={() => setMobileOpen(true)}
          />

          {/* Scrollable page content */}
          <div className="flex min-h-screen flex-col pt-[82px]">
            <main className="flex-1 bg-[#F9F8FC] px-3 py-5 sm:px-5 sm:py-6 lg:px-8 lg:py-8">
              {children}
            </main>

            <DashboardFooter />
          </div>
        </div>
      </div>
    </div>
  );
}

