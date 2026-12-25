

export type DashboardRole =
  | "CLASS_REP"
  | "ADMIN"
  | "SUPER_ADMIN"
  | "STUDENT";

export type ClassAssistantPermission =
  | "VIEW_CLASS"
  | "MANAGE_STUDENTS"
  | "MANAGE_UNITS"
  | "MANAGE_TIMETABLE"
  | "MANAGE_EXAMS"
  | "MANAGE_RESOURCES"
  | "VIEW_EXAM_CARDS"
  | "MANAGE_ASSISTANTS";

export type ClassAcademicAvailability = {
  classListId: string;
  classTimetableEnabled: boolean;
  catTimetableEnabled: boolean;
  examTimetableEnabled: boolean;
  examCardsEnabled: boolean;
};

export type DashboardNavItem = {
  label: string;
  href: string;
  icon: string;
  requiredPermission?: ClassAssistantPermission;
  mainRepresentativeOnly?: boolean;
};

export const dashboardNavigation: Record<
  DashboardRole,
  DashboardNavItem[]
> = {
  CLASS_REP: [
    {
      label: "Overview",
      href: "/class-rep/dashboard",
      icon: "layout-dashboard",
      requiredPermission: "VIEW_CLASS",
    },
    {
      label: "Availability",
      href: "/class-rep/dashboard/availability",
      icon: "settings",
      mainRepresentativeOnly: true,
    },
    {
      label: "My Class",
      href: "/class-rep/dashboard/class-list",
      icon: "users",
      requiredPermission: "VIEW_CLASS",
    },
    {
      label: "Students",
      href: "/class-rep/dashboard/students",
      icon: "users",
      requiredPermission: "MANAGE_STUDENTS",
    },
    {
      label: "Timetable",
      href: "/class-rep/dashboard/timetable",
      icon: "calendar-days",
      requiredPermission: "MANAGE_TIMETABLE",
    },
    {
      label: "Units",
      href: "/class-rep/dashboard/units",
      icon: "book-open",
      requiredPermission: "MANAGE_UNITS",
    },
    {
      label: "Exam Timetable",
      href: "/class-rep/dashboard/exams",
      icon: "clipboard-list",
      requiredPermission: "MANAGE_EXAMS",
    },
    {
      label: "Resources",
      href: "/class-rep/dashboard/resources",
      icon: "folder-open",
      requiredPermission: "MANAGE_RESOURCES",
    },
    {
      label: "Exam Cards",
      href: "/class-rep/dashboard/exam-cards",
      icon: "file-text",
      requiredPermission: "VIEW_EXAM_CARDS",
    },
    {
      label: "Assistants",
      href: "/class-rep/dashboard/assistants",
      icon: "user-cog",
      mainRepresentativeOnly: true,
    },
  ],

  ADMIN: [
    {
      label: "Overview",
      href: "/admin/dashboard",
      icon: "layout-dashboard",
    },
    {
      label: "Students",
      href: "/admin/dashboard/students",
      icon: "users",
    },
    {
      label: "Academics",
      href: "/admin/dashboard/academics",
      icon: "book-open",
    },
    {
      label: "Departments",
      href: "/admin/dashboard/departments",
      icon: "building-2",
    },
    {
      label: "Resources",
      href: "/admin/dashboard/resources",
      icon: "folder-open",
    },
    {
      label: "Announcements",
      href: "/admin/dashboard/announcements",
      icon: "megaphone",
    },
  ],

  SUPER_ADMIN: [
    {
      label: "Overview",
      href: "/super-admin/dashboard",
      icon: "layout-dashboard",
    },
    {
  label: "Hero Slides",
  href: "/super-admin/dashboard/hero-slides",
  icon: "megaphone",
},
    {
      label: "Users",
      href: "/super-admin/dashboard/users",
      icon: "users",
    },
    {
      label: "Administrators",
      href: "/super-admin/dashboard/administrators",
      icon: "shield-check",
    },
    {
      label: "Departments",
      href: "/super-admin/dashboard/departments",
      icon: "building-2",
    },
    {
      label: "System Settings",
      href: "/super-admin/dashboard/settings",
      icon: "settings",
    },
    {
      label: "Audit Logs",
      href: "/super-admin/dashboard/audit-logs",
      icon: "history",
    },
  ],

  STUDENT: [
    {
      label: "Overview",
      href: "/student/dashboard",
      icon: "layout-dashboard",
    },
    {
      label: "My Timetable",
      href: "/student/dashboard/timetable",
      icon: "calendar-days",
    },
    {
      label: "My Units",
      href: "/student/dashboard/units",
      icon: "book-open",
    },
    {
      label: "Exam Timetable",
      href: "/student/dashboard/exams",
      icon: "clipboard-list",
    },
    {
      label: "Resources",
      href: "/student/dashboard/resources",
      icon: "folder-open",
    },
    {
      label: "Exam Cards",
      href: "/student/dashboard/exam-cards",
      icon: "file-text",
    },
  ],
};

export function getDashboardNavigation(
  role: DashboardRole,
  options?: {
    permissions?: ClassAssistantPermission[];
    isMainRepresentative?: boolean;
    availability?: ClassAcademicAvailability | null;
  }
): DashboardNavItem[] {
  const navigation = dashboardNavigation[role];

  if (role === "STUDENT") {
    const availability = options?.availability;
    return navigation.filter((item) => {
      if (item.href.endsWith("/timetable")) return Boolean(availability?.classTimetableEnabled);
      if (item.href.endsWith("/exams")) return Boolean(availability?.catTimetableEnabled || availability?.examTimetableEnabled);
      if (item.href.endsWith("/exam-cards")) return Boolean(availability?.examCardsEnabled);
      return true;
    });
  }

  if (role !== "CLASS_REP") {
    return navigation;
  }

  const permissions = options?.permissions ?? [];
  const isMainRepresentative = options?.isMainRepresentative ?? false;

  if (isMainRepresentative) {
    return navigation;
  }

  return navigation.filter((item) => {
    if (item.mainRepresentativeOnly) {
      return false;
    }

    if (!item.requiredPermission) {
      return true;
    }

    return permissions.includes(item.requiredPermission);
  });
}

export const dashboardRoleLabels: Record<DashboardRole, string> = {
  CLASS_REP: "Class Representative",
  ADMIN: "Administrator",
  SUPER_ADMIN: "Super Administrator",
  STUDENT: "Student",
};
