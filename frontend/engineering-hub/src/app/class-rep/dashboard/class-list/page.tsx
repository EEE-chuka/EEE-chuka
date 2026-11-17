"use client";

import Link from "next/link";
import {
  ArrowUpRight,
  BookOpen,
  Building2,
  CalendarDays,
  CalendarRange,
  CheckCircle2,
  ClipboardList,
  FileText,
  FolderOpen,
  GraduationCap,
  RefreshCw,
  Users,
} from "lucide-react";

import DashboardShell from "@/components/dashboard/dashboard-shell";
import { useClassRep } from "@/components/class-rep/class-rep-provider";

function ClassPageSkeleton() {
  return (
    <div className="mx-auto max-w-7xl animate-pulse space-y-6">
      <div className="space-y-3">
        <div className="h-3 w-36 rounded bg-gray-200" />
        <div className="h-8 w-64 rounded bg-gray-200" />
        <div className="h-4 w-80 max-w-full rounded bg-gray-100" />
      </div>

      <div className="h-48 rounded-2xl bg-[#292469]" />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[1, 2, 3].map((item) => (
          <div
            key={item}
            className="h-28 rounded-2xl border border-gray-100 bg-white"
          />
        ))}
      </div>

      <div className="h-64 rounded-2xl border border-gray-100 bg-white" />
    </div>
  );
}

function formatStatus(status: string) {
  return status
    .replace(/_/g, " ")
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export default function ClassListPage() {
  const {
    classData,
    isLoading,
    error,
    refreshClass,
  } = useClassRep();

  if (isLoading) {
    return (
      <DashboardShell
        role="CLASS_REP"
        title="My Class"
        description="View your registered academic class."
        userName="Class Representative"
      >
        <ClassPageSkeleton />
      </DashboardShell>
    );
  }

  if (error) {
    return (
      <DashboardShell
        role="CLASS_REP"
        title="My Class"
        description="View your registered academic class."
        userName="Class Representative"
      >
        <div className="mx-auto max-w-3xl rounded-2xl border border-rose-200 bg-white p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600">
            <Users size={23} />
          </div>

          <h2 className="mt-4 text-lg font-bold text-[#292469]">
            Unable to load your class
          </h2>

          <p className="mt-2 text-sm text-gray-500">
            {error}
          </p>

          <button
            type="button"
            onClick={() => void refreshClass()}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#292469] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#40358B]"
          >
            <RefreshCw size={16} />
            Try again
          </button>
        </div>
      </DashboardShell>
    );
  }

  if (!classData) {
    return (
      <DashboardShell
        role="CLASS_REP"
        title="My Class"
        description="View your registered academic class."
        userName="Class Representative"
      >
        <div className="mx-auto max-w-3xl rounded-2xl border border-[#E9E3F5] bg-white p-8 text-center">
          <GraduationCap
            size={40}
            className="mx-auto text-[#9274D5]"
          />

          <h2 className="mt-4 text-lg font-bold text-[#292469]">
            No class registered
          </h2>

          <p className="mt-2 text-sm text-gray-500">
            You need to register your academic class before
            accessing its details.
          </p>

          <Link
            href="/class-rep/register"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#292469] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#40358B]"
          >
            Register my class
            <ArrowUpRight size={16} />
          </Link>
        </div>
      </DashboardShell>
    );
  }

  const quickActions = [
    {
      title: "Manage Students",
      description: "View, add, edit and remove eligible students.",
      href: "/class-rep/dashboard/students",
      icon: Users,
      iconStyle: "bg-purple-50 text-purple-700",
    },
    {
      title: "Class Timetable",
      description: "View and manage your class timetable.",
      href: "/class-rep/dashboard/timetable",
      icon: CalendarDays,
      iconStyle: "bg-blue-50 text-blue-700",
    },
    {
      title: "Class Units",
      description: "Manage academic units for your class.",
      href: "/class-rep/dashboard/units",
      icon: BookOpen,
      iconStyle: "bg-emerald-50 text-emerald-700",
    },
    {
      title: "Exam Timetable",
      description: "View and manage examination schedules.",
      href: "/class-rep/dashboard/exams",
      icon: ClipboardList,
      iconStyle: "bg-amber-50 text-amber-700",
    },
    {
      title: "Learning Resources",
      description: "Manage notes, assignments and learning materials.",
      href: "/class-rep/dashboard/resources",
      icon: FolderOpen,
      iconStyle: "bg-pink-50 text-pink-700",
    },
    {
      title: "Exam Cards",
      description: "Review student examination card submissions.",
      href: "/class-rep/dashboard/exam-cards",
      icon: FileText,
      iconStyle: "bg-indigo-50 text-indigo-700",
    },
  ];

  return (
    <DashboardShell
      role="CLASS_REP"
      title="My Class"
      description="View your registered academic class and its details."
      userName="Class Representative"
    >
      <div className="mx-auto max-w-7xl space-y-6">

        {/* PAGE HEADER */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#9274D5]">
              Class representative workspace
            </p>

            <h1 className="mt-1 text-2xl font-bold text-[#292469] sm:text-3xl">
              My Class
            </h1>

            <p className="mt-2 text-sm text-gray-500">
              Your registered programme, academic details and class
              management shortcuts.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void refreshClass()}
            className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-[#DCD5ED] bg-white px-4 py-3 text-sm font-semibold text-[#51418D] transition hover:bg-[#F5F2FA]"
          >
            <RefreshCw size={16} />
            Refresh details
          </button>
        </div>

        {/* CLASS OVERVIEW */}
        <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#292469] via-[#40358B] to-[#7256B7] p-5 text-white shadow-md sm:p-7">
          <div className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full border-[24px] border-white/5" />

          <div className="pointer-events-none absolute -bottom-20 right-24 h-40 w-40 rounded-full border-[20px] border-white/5" />

          <div className="relative z-10">
            <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="rounded-lg bg-white/15 p-2">
                    <GraduationCap size={20} />
                  </span>

                  <p className="text-xs font-bold uppercase tracking-[0.18em] text-white/70">
                    Registered programme
                  </p>
                </div>

                <h2 className="mt-4 max-w-2xl text-xl font-bold leading-snug sm:text-2xl">
                  {classData.programme.name}
                </h2>

                <p className="mt-2 text-sm text-white/70">
                  {classData.programme.code}
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-xs font-semibold">
                    <CheckCircle2 size={13} />
                    {formatStatus(classData.status)}
                  </span>

                  <span className="rounded-full bg-white/15 px-3 py-1.5 text-xs font-medium">
                    {classData.academicYear.name}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 sm:gap-3">
                <div className="min-w-[75px] rounded-xl border border-white/10 bg-white/10 px-3 py-4 text-center backdrop-blur-sm">
                  <p className="text-[9px] font-semibold uppercase tracking-wide text-white/60">
                    Year
                  </p>

                  <p className="mt-2 text-2xl font-bold">
                    {classData.yearOfStudy}
                  </p>
                </div>

                <div className="min-w-[75px] rounded-xl border border-white/10 bg-white/10 px-3 py-4 text-center backdrop-blur-sm">
                  <p className="text-[9px] font-semibold uppercase tracking-wide text-white/60">
                    Semester
                  </p>

                  <p className="mt-2 text-2xl font-bold">
                    {classData.semester}
                  </p>
                </div>

                <div className="min-w-[75px] rounded-xl border border-white/10 bg-white/10 px-3 py-4 text-center backdrop-blur-sm">
                  <p className="text-[9px] font-semibold uppercase tracking-wide text-white/60">
                    Students
                  </p>

                  <p className="mt-2 text-2xl font-bold">
                    {classData.totalStudentRecords}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* CLASS STATISTICS */}
        <section>
          <div className="mb-4">
            <h2 className="text-base font-bold text-[#292469]">
              Class statistics
            </h2>

            <p className="mt-1 text-xs text-gray-500">
              Overview of your class records.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-[#E9E3F5] bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-gray-500">
                  Total student records
                </p>

                <span className="rounded-xl bg-[#F0ECFA] p-2.5 text-[#51418D]">
                  <Users size={20} />
                </span>
              </div>

              <p className="mt-4 text-3xl font-extrabold text-[#292469]">
                {classData.totalStudentRecords}
              </p>

              <p className="mt-1 text-xs text-gray-400">
                Students on your class list
              </p>
            </div>

            <div className="rounded-2xl border border-[#E9E3F5] bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-gray-500">
                  Eligible students
                </p>

                <span className="rounded-xl bg-emerald-50 p-2.5 text-emerald-700">
                  <CheckCircle2 size={20} />
                </span>
              </div>

              <p className="mt-4 text-3xl font-extrabold text-emerald-700">
                {classData.eligibleStudentCount}
              </p>

              <p className="mt-1 text-xs text-gray-400">
                Active eligible student records
              </p>
            </div>

            <div className="rounded-2xl border border-[#E9E3F5] bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-gray-500">
                  Academic semester
                </p>

                <span className="rounded-xl bg-blue-50 p-2.5 text-blue-700">
                  <CalendarDays size={20} />
                </span>
              </div>

              <p className="mt-4 text-3xl font-extrabold text-[#292469]">
                {classData.semester}
              </p>

              <p className="mt-1 text-xs text-gray-400">
                Year of study {classData.yearOfStudy}
              </p>
            </div>
          </div>
        </section>

        {/* CLASS DETAILS */}
        <section className="overflow-hidden rounded-2xl border border-[#E9E3F5] bg-white shadow-sm">
          <div className="border-b border-[#F0EDF5] px-5 py-5 sm:px-6">
            <div className="flex items-center gap-3">
              <span className="rounded-xl bg-[#F0ECFA] p-2.5 text-[#51418D]">
                <Building2 size={20} />
              </span>

              <div>
                <h2 className="font-bold text-[#292469]">
                  Academic information
                </h2>

                <p className="mt-1 text-xs text-gray-500">
                  Details associated with your registered class.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 p-5 sm:grid-cols-2 sm:p-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">
                Programme
              </p>

              <p className="mt-2 font-semibold text-gray-800">
                {classData.programme.name}
              </p>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">
                Programme code
              </p>

              <p className="mt-2 font-semibold text-gray-800">
                {classData.programme.code}
              </p>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">
                Faculty
              </p>

              <p className="mt-2 font-semibold text-gray-800">
                {classData.programme.faculty.name}
              </p>

              <p className="mt-1 text-xs text-gray-500">
                {classData.programme.faculty.code}
              </p>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">
                Academic year
              </p>

              <div className="mt-2 flex items-center gap-2 font-semibold text-gray-800">
                <CalendarRange size={17} className="text-[#9274D5]" />
                {classData.academicYear.name}
              </div>

              <p className="mt-1 text-xs text-gray-500">
                {classData.academicYear.startYear} –{" "}
                {classData.academicYear.endYear}
              </p>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">
                Year of study
              </p>

              <p className="mt-2 font-semibold text-gray-800">
                Year {classData.yearOfStudy}
              </p>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">
                Semester
              </p>

              <p className="mt-2 font-semibold text-gray-800">
                Semester {classData.semester}
              </p>
            </div>
          </div>
        </section>

        {/* QUICK ACTIONS */}
        <section>
          <div className="mb-4">
            <h2 className="text-base font-bold text-[#292469]">
              Class management
            </h2>

            <p className="mt-1 text-xs text-gray-500">
              Access the tools available for managing your class.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {quickActions.map((action) => {
              const Icon = action.icon;

              return (
                <Link
                  key={action.href}
                  href={action.href}
                  className="group flex items-start gap-4 rounded-2xl border border-[#E9E3F5] bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:border-[#CFC3E9] hover:shadow-md"
                >
                  <span
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${action.iconStyle}`}
                  >
                    <Icon size={21} />
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-bold text-[#292469]">
                        {action.title}
                      </h3>

                      <ArrowUpRight
                        size={17}
                        className="shrink-0 text-gray-400 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#9274D5]"
                      />
                    </div>

                    <p className="mt-2 text-xs leading-5 text-gray-500">
                      {action.description}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      </div>
    </DashboardShell>
  );
}