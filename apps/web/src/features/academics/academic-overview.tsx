"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { getTodayTimetable, getClassTimetable } from "@/features/timetable/api";
import type { DayOfWeek, TimetableEntry } from "@/features/timetable/types";
import { useAuth } from "@/features/auth/auth-context";
import { getTodayExams, getClassExamTimetable } from "@/features/exams/api";
import type { ExamEntry } from "@/features/exams/types";
import { getMyClass } from "@/features/class-rep/api";
import VaporWelcome from "@/features/academics/vapor-welcome";
import type { ClassList } from "@/features/class-rep/types";

interface AcademicOverviewProps {
  studentName?: string;
  programmeName?: string;
  programmeCode?: string;
  academicYear?: string;
  yearOfStudy?: number;
  semester?: number;
}

interface ClassPreview {
  id: string;
  unitCode: string;
  unitName: string;
  startTime: string;
  endTime: string;
  venue: string | null;
  lecturer: string | null;
  displayStatus: TimetableEntry["displayStatus"];
  statusNote: string | null;
}

interface ExamPreview {
  id: string;
  unitCode: string;
  unitName: string;
  date: string;
  startTime: string;
  endTime: string;
  venue: string;
  status: ExamEntry["status"];
  statusNote: string | null;
}

const DAYS: DayOfWeek[] = [
  "MONDAY",
  "TUESDAY",
  "WEDNESDAY",
  "THURSDAY",
  "FRIDAY",
  "SATURDAY",
  "SUNDAY",
];

const DAY_LABELS: Record<DayOfWeek, string> = {
  MONDAY: "Monday",
  TUESDAY: "Tuesday",
  WEDNESDAY: "Wednesday",
  THURSDAY: "Thursday",
  FRIDAY: "Friday",
  SATURDAY: "Saturday",
  SUNDAY: "Sunday",
};

export default function AcademicOverview({
  studentName = "Student",
  programmeName: programmeNameProp,
  programmeCode: programmeCodeProp,
  academicYear: academicYearProp,
  yearOfStudy: yearOfStudyProp,
  semester: semesterProp,
}: AcademicOverviewProps) {
  const { user, loading, sessionError } = useAuth();
  const [showWelcome, setShowWelcome] = useState(true);

  const finishWelcome = useCallback(() => {
    setShowWelcome(false);
  }, []);

  const isClassRep = user?.organizationRoles?.includes("CLASS_REP") ?? false;

  const studentClass = user?.studentProfile?.eligibleStudent?.classList;

  const [assignedClassId, setAssignedClassId] = useState<string | null>(null);
  const [assignedClassLoading, setAssignedClassLoading] = useState(false);
  const [assignedClassError, setAssignedClassError] = useState<string | null>(
    null,
  );

  useEffect(() => {
    if (loading || !isClassRep) {
      setAssignedClassId(null);
      setAssignedClassError(null);
      setAssignedClassLoading(false);
      return;
    }

    let cancelled = false;

    async function loadAssignedClass() {
      setAssignedClassLoading(true);
      setAssignedClassError(null);

      try {
        const assignedClass = await getMyClass();

        if (!cancelled) {
          setAssignedClassId(assignedClass?.id ?? null);
        }
      } catch (error) {
        if (!cancelled) {
          setAssignedClassError(
            error instanceof Error
              ? error.message
              : "Unable to load your assigned class.",
          );
          setAssignedClassId(null);
        }
      } finally {
        if (!cancelled) {
          setAssignedClassLoading(false);
        }
      }
    }

    void loadAssignedClass();

    return () => {
      cancelled = true;
    };
  }, [loading, isClassRep]);

  const classListId = isClassRep ? assignedClassId : studentClass?.id;

  const resolvedProgrammeName =
    studentClass?.programme?.name ?? programmeNameProp;

  const resolvedProgrammeCode =
    studentClass?.programme?.code ?? programmeCodeProp;

  const resolvedAcademicYear =
    studentClass?.academicYear?.name ?? academicYearProp;

  const resolvedYearOfStudy = studentClass?.yearOfStudy ?? yearOfStudyProp;

  const resolvedSemester = studentClass?.semester ?? semesterProp;

  const [todayClasses, setTodayClasses] = useState<ClassPreview[]>([]);
  const [weeklyClasses, setWeeklyClasses] = useState<TimetableEntry[]>([]);
  const [weeklyLoading, setWeeklyLoading] = useState(false);
  const [weeklyError, setWeeklyError] = useState<string | null>(null);
  const [classesLoading, setClassesLoading] = useState(true);
  const [classesError, setClassesError] = useState<string | null>(null);
  const [upcomingExams, setUpcomingExams] = useState<ExamPreview[]>([]);
  const [examsLoading, setExamsLoading] = useState(true);
  const [examsError, setExamsError] = useState<string | null>(null);

  useEffect(() => {
    if (
      loading ||
      classesLoading ||
      classesError ||
      todayClasses.length > 0 ||
      !classListId
    ) {
      return;
    }

    const id = classListId;

    let cancelled = false;

    async function loadWeeklyTimetable() {
      try {
        setWeeklyLoading(true);
        setWeeklyError(null);

        const entries = await getClassTimetable(id);

        if (!cancelled) {
          setWeeklyClasses(entries);
        }
      } catch (error) {
        if (!cancelled) {
          setWeeklyError(
            error instanceof Error
              ? error.message
              : "Unable to load your weekly timetable.",
          );
        }
      } finally {
        if (!cancelled) {
          setWeeklyLoading(false);
        }
      }
    }

    void loadWeeklyTimetable();

    return () => {
      cancelled = true;
    };
  }, [loading, classesLoading, classesError, todayClasses.length, classListId]);

  useEffect(() => {
    let cancelled = false;

    async function loadTodayClasses() {
      try {
        setClassesLoading(true);
        setClassesError(null);

        let entries: TimetableEntry[];

        if (isClassRep) {
          if (!classListId) {
            setTodayClasses([]);
            return;
          }

          const classEntries = await getClassTimetable(classListId);

          const dayNames: DayOfWeek[] = [
            "SUNDAY",
            "MONDAY",
            "TUESDAY",
            "WEDNESDAY",
            "THURSDAY",
            "FRIDAY",
            "SATURDAY",
          ];

          const today = dayNames[new Date().getDay()];

          entries = classEntries.filter((entry) => entry.dayOfWeek === today);
        } else {
          entries = await getTodayTimetable();
        }

        if (cancelled) return;

        const mappedClasses: ClassPreview[] = entries
          .map((entry) => ({
            id: entry.id,
            unitCode: entry.unit.code,
            unitName: entry.unit.name,
            startTime: entry.startTime,
            endTime: entry.endTime,
            venue: entry.venue,
            lecturer: entry.lecturer,
            displayStatus: entry.displayStatus,
            statusNote: entry.statusNote,
          }))
          .sort((a, b) => a.startTime.localeCompare(b.startTime));

        setTodayClasses(mappedClasses);
      } catch (error) {
        if (cancelled) return;

        setClassesError(
          error instanceof Error
            ? error.message
            : "Unable to load today's timetable.",
        );
      } finally {
        if (!cancelled) {
          setClassesLoading(false);
        }
      }
    }

    void loadTodayClasses();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadTodayExams() {
      try {
        setExamsLoading(true);
        setExamsError(null);

        let entries: ExamEntry[];

        if (isClassRep) {
          if (!classListId) {
            setUpcomingExams([]);
            return;
          }

          const classExams = await getClassExamTimetable(classListId);
          const today = new Date();

          entries = classExams.filter((exam) => {
            const examDate = new Date(exam.examDate);

            return (
              !Number.isNaN(examDate.getTime()) &&
              examDate.getFullYear() === today.getFullYear() &&
              examDate.getMonth() === today.getMonth() &&
              examDate.getDate() === today.getDate()
            );
          });
        } else {
          entries = await getTodayExams();
        }

        if (cancelled) return;

        const mappedExams: ExamPreview[] = entries.map((exam) => ({
          id: exam.id,
          unitCode: exam.unit.code,
          unitName: exam.unit.name,
          date: exam.examDate,
          startTime: exam.startTime,
          endTime: exam.endTime,
          venue: exam.venue,
          status: exam.status,
          statusNote: exam.statusNote,
        }));

        setUpcomingExams(mappedExams);
      } catch (error) {
        if (cancelled) return;

        setExamsError(
          error instanceof Error
            ? error.message
            : "Unable to load today's exams.",
        );
      } finally {
        if (!cancelled) {
          setExamsLoading(false);
        }
      }
    }

    void loadTodayExams();

    return () => {
      cancelled = true;
    };
  }, [isClassRep, classListId]);

  const fullName = user?.name?.trim() || studentName;

  const displayedName = fullName.split(/\s+/)[0] || "Student";
  const greeting = useMemo(() => {
    const hour = new Date().getHours();

    if (hour >= 5 && hour < 12) return "Good morning";
    if (hour >= 12 && hour < 18) return "Good afternoon";

    return "Good evening";
  }, []);

  const academicLevel =
    resolvedYearOfStudy && resolvedSemester
      ? `Year ${resolvedYearOfStudy} • Semester ${resolvedSemester}`
      : null;

  const nextClass = todayClasses[0] ?? null;
  const nextExam = upcomingExams[0] ?? null;

  const hasTodayClasses = todayClasses.length > 0;
  const hasUpcomingExams = upcomingExams.length > 0;
  const groupedWeeklyClasses = useMemo(() => {
    const grouped: Record<DayOfWeek, TimetableEntry[]> = {
      MONDAY: [],
      TUESDAY: [],
      WEDNESDAY: [],
      THURSDAY: [],
      FRIDAY: [],
      SATURDAY: [],
      SUNDAY: [],
    };

    for (const entry of weeklyClasses) {
      grouped[entry.dayOfWeek].push(entry);
    }

    for (const day of DAYS) {
      grouped[day].sort((a, b) => a.startTime.localeCompare(b.startTime));
    }

    return grouped;
  }, [weeklyClasses]);

  const visibleWeekdays = DAYS.filter(
    (day) => groupedWeeklyClasses[day].length > 0,
  );

  if (showWelcome) {
    return <VaporWelcome name={displayedName} onComplete={finishWelcome} />;
  }

  return (
    <main className="min-h-screen bg-[#F5F8FC]">
      {/* =====================================================
          PERSONAL HEADER
      ====================================================== */}
      <section className="relative overflow-hidden bg-[#29258F] px-6 py-14 text-white md:py-18">
        <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#6C7EEA]/20 blur-3xl" />

        <div className="absolute -bottom-32 left-1/3 h-72 w-72 rounded-full bg-[#38BDF8]/10 blur-3xl" />

        <div className="relative mx-auto max-w-7xl">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#38BDF8]">
            Academic Overview
          </p>

          <h1 className="mt-4 text-4xl font-bold tracking-tight md:text-5xl">
            {greeting}, {displayedName}
          </h1>

          <p className="mt-4 max-w-2xl text-base leading-7 text-white/75 md:text-lg">
            Here&apos;s what&apos;s happening with your academics today.
          </p>

          {(resolvedProgrammeName ||
            resolvedProgrammeCode ||
            resolvedAcademicYear ||
            academicLevel) && (
            <div className="mt-8 flex flex-wrap items-center gap-3">
              {resolvedProgrammeCode && (
                <span className="rounded-full bg-white/10 px-4 py-2 text-sm font-semibold backdrop-blur">
                  {resolvedProgrammeCode}
                </span>
              )}

              {resolvedAcademicYear && (
                <span className="rounded-full bg-white/10 px-4 py-2 text-sm font-semibold backdrop-blur">
                  {resolvedAcademicYear}
                </span>
              )}

              {academicLevel && (
                <span className="rounded-full bg-white/10 px-4 py-2 text-sm font-semibold backdrop-blur">
                  {academicLevel}
                </span>
              )}
            </div>
          )}

          {resolvedProgrammeName && (
            <h2 className="mt-6 max-w-4xl text-xl font-semibold leading-relaxed md:text-2xl">
              {resolvedProgrammeName}
            </h2>
          )}
        </div>
      </section>
      {loading && (
        <div
          className="rounded-2xl border border-[#E3E8F2] bg-white p-5 text-sm text-[#172033]/65"
          role="status"
        >
          Loading your academic profile...
        </div>
      )}

      {!loading && sessionError && (
        <div
          className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900"
          role="alert"
        >
          We couldn&apos;t refresh your session. Some academic information may
          be unavailable. Please sign in again if the problem persists.
        </div>
      )}

      <section className="px-6 py-10 md:py-14">
        <div className="mx-auto max-w-7xl space-y-10">
          {/* =================================================
            TODAY'S CLASSES / WEEKLY TIMETABLE
        ================================================== */}
          <section>
            {hasTodayClasses ? (
              <>
                <SectionHeading
                  eyebrow="Today"
                  title="Today's classes"
                  description="Your scheduled classes for today."
                />

                <div className="grid gap-4">
                  {todayClasses.map((classItem) => (
                    <ClassCard key={classItem.id} classItem={classItem} />
                  ))}
                </div>
              </>
            ) : (
              <>
                <SectionHeading
                  eyebrow="Weekly schedule"
                  title="Your weekly timetable"
                  description="No classes are scheduled for today. Here's your timetable for the rest of the week."
                />

                {classesLoading || weeklyLoading ? (
                  <div
                    className="rounded-2xl border border-[#E3E8F2] bg-white p-6 text-sm text-[#172033]/65"
                    role="status"
                  >
                    Loading your weekly timetable...
                  </div>
                ) : assignedClassError || classesError || weeklyError ? (
                  <div
                    className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-800"
                    role="alert"
                  >
                    {assignedClassError || classesError || weeklyError}
                  </div>
                ) : !classListId ? (
                  <div className="rounded-2xl border border-[#E3E8F2] bg-white p-6">
                    <h3 className="font-semibold text-[#172033]">
                      No class assigned yet
                    </h3>
                    <p className="mt-2 text-sm leading-6 text-[#172033]/60">
                      Your weekly timetable will appear here once your student
                      profile is linked to a class.
                    </p>
                  </div>
                ) : weeklyClasses.length > 0 ? (
                  <div className="space-y-8">
                    {visibleWeekdays.map((day) => (
                      <section key={day}>
                        <div className="mb-4 flex items-center gap-4">
                          <h3 className="text-xl font-bold text-[#172033]">
                            {DAY_LABELS[day]}
                          </h3>

                          <div className="h-px flex-1 bg-[#E3E8F2]" />

                          <span className="text-sm text-[#172033]/45">
                            {groupedWeeklyClasses[day].length}{" "}
                            {groupedWeeklyClasses[day].length === 1
                              ? "class"
                              : "classes"}
                          </span>
                        </div>

                        <div className="grid gap-4">
                          {groupedWeeklyClasses[day].map((entry) => (
                            <ClassCard
                              key={entry.id}
                              classItem={{
                                id: entry.id,
                                unitCode: entry.unit.code,
                                unitName: entry.unit.name,
                                startTime: entry.startTime,
                                endTime: entry.endTime,
                                venue: entry.venue,
                                lecturer: entry.lecturer,
                                displayStatus: entry.displayStatus,
                                statusNote: entry.statusNote,
                              }}
                            />
                          ))}
                        </div>
                      </section>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-2xl border border-[#E3E8F2] bg-white p-6">
                    <h3 className="font-semibold text-[#172033]">
                      No timetable entries yet
                    </h3>
                    <p className="mt-2 text-sm leading-6 text-[#172033]/60">
                      Your class does not have any timetable entries available.
                    </p>
                    <Link
                      href="/academics/timetable"
                      className="mt-4 inline-flex font-semibold text-[#29258F] hover:text-[#6C7EEA]"
                    >
                      View full timetable →
                    </Link>
                  </div>
                )}

                <Link
                  href="/academics/timetable"
                  className="mt-5 inline-flex font-semibold text-[#29258F] hover:text-[#6C7EEA]"
                >
                  Open full timetable →
                </Link>
              </>
            )}
          </section>

          {/* =================================================
              NEXT CLASS / NEXT EXAM
          ================================================== */}
          {(nextClass || nextExam) && (
            <section className="grid gap-5 md:grid-cols-2">
              {nextClass && <NextClassCard classItem={nextClass} />}

              <div className="space-y-3">
                {examsLoading ? (
                  <div
                    className="rounded-2xl border border-[#E3E8F2] bg-white p-6 text-sm text-[#172033]/65"
                    role="status"
                  >
                    Loading today&apos;s exams...
                  </div>
                ) : examsError ? (
                  <div
                    className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-800"
                    role="alert"
                  >
                    {examsError}
                  </div>
                ) : nextExam ? (
                  <NextExamCard exam={nextExam} />
                ) : (
                  <div className="rounded-2xl border border-[#E3E8F2] bg-white p-6">
                    <h3 className="font-semibold text-[#172033]">
                      No exams scheduled today
                    </h3>
                    <p className="mt-2 text-sm leading-6 text-[#172033]/60">
                      You have no exams listed for today. Check the full exam
                      timetable for upcoming examinations.
                    </p>
                    <Link
                      href="/academics/exam-timetable"
                      className="mt-4 inline-flex font-semibold text-[#29258F] hover:text-[#6C7EEA]"
                    >
                      View exam timetable →
                    </Link>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* =================================================
              EMPTY DASHBOARD STATE
          ================================================== */}
          {!classesLoading &&
            !classesError &&
            !examsLoading &&
            !examsError &&
            !hasTodayClasses &&
            !nextClass &&
            !nextExam &&
            !hasUpcomingExams && (
              <section>
                <div className="rounded-3xl border border-[#E3E8F2] bg-white p-8 shadow-sm md:p-10">
                  <div className="max-w-2xl">
                    <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EEF0FF] text-xl text-[#29258F]">
                      ✦
                    </span>

                    <h2 className="mt-5 text-2xl font-bold text-[#172033]">
                      Your academic space is ready
                    </h2>

                    <p className="mt-3 leading-7 text-[#172033]/60">
                      Your timetable, exams and other academic information will
                      appear here as they become available.
                    </p>
                  </div>
                </div>
              </section>
            )}
        </div>
      </section>
    </main>
  );
}

/* ============================================================
   SECTION HEADING
============================================================ */

function SectionHeading({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description?: string;
}) {
  return (
    <div className="mb-5">
      <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[#6C7EEA]">
        {eyebrow}
      </p>

      <h2 className="mt-1 text-2xl font-bold text-[#172033] md:text-3xl">
        {title}
      </h2>

      {description && (
        <p className="mt-2 max-w-2xl text-sm leading-6 text-[#172033]/60">
          {description}
        </p>
      )}
    </div>
  );
}

/* ============================================================
   CLASS CARD
============================================================ */

function ClassCard({ classItem }: { classItem: ClassPreview }) {
  return (
    <article className="group rounded-2xl border border-[#E3E8F2] bg-white p-5 shadow-sm transition hover:border-[#6C7EEA] hover:shadow-md md:p-6">
      <div className="flex flex-col gap-5 md:flex-row md:items-center">
        <div className="min-w-32">
          <p className="text-sm font-semibold text-[#6C7EEA]">
            {classItem.startTime}
          </p>

          <p className="mt-1 text-sm text-[#172033]/45">{classItem.endTime}</p>
        </div>

        <div className="hidden h-12 w-px bg-[#E3E8F2] md:block" />

        <div className="flex-1">
          <p className="text-sm font-bold text-[#29258F]">
            {classItem.unitCode}
          </p>

          <h3 className="mt-1 text-lg font-bold text-[#172033]">
            {classItem.unitName}
          </h3>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-[#EEF0FF] px-3 py-1 text-xs font-semibold text-[#29258F]">
              {classItem.displayStatus.replace(/_/g, " ")}
            </span>

            {classItem.statusNote && (
              <span className="text-sm text-[#172033]/60">
                {classItem.statusNote}
              </span>
            )}
          </div>

          {(classItem.venue || classItem.lecturer) && (
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-[#172033]/55">
              {classItem.venue && <span>{classItem.venue}</span>}
              {classItem.lecturer && <span>{classItem.lecturer}</span>}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}

/* ============================================================
   NEXT CLASS
============================================================ */

function NextClassCard({ classItem }: { classItem: ClassPreview }) {
  return (
    <div className="rounded-2xl bg-[#29258F] p-6 text-white shadow-sm md:p-7">
      <p className="text-sm font-semibold uppercase tracking-[0.14em] text-[#38BDF8]">
        Next class
      </p>

      <div className="mt-5">
        <p className="text-3xl font-bold">{classItem.startTime}</p>

        <p className="mt-2 text-lg font-semibold">{classItem.unitName}</p>

        <p className="mt-1 text-sm text-white/65">{classItem.unitCode}</p>

        {classItem.venue && (
          <p className="mt-4 text-sm text-white/75">{classItem.venue}</p>
        )}
      </div>
    </div>
  );
}

/* ============================================================
   NEXT EXAM
============================================================ */

function NextExamCard({ exam }: { exam: ExamPreview }) {
  const examDate = new Date(exam.date);

  const formattedDate = Number.isNaN(examDate.getTime())
    ? exam.date
    : examDate.toLocaleDateString("en-KE", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      });

  const statusStyles: Record<ExamEntry["status"], string> = {
    SCHEDULED: "bg-blue-100 text-blue-800",
    CANCELLED: "bg-red-100 text-red-800",
    BOUNCED: "bg-amber-100 text-amber-800",
    RESCHEDULED: "bg-violet-100 text-violet-800",
  };

  return (
    <div className="rounded-2xl border border-[#E3E8F2] bg-white p-6 shadow-sm md:p-7">
      <p className="text-sm font-semibold uppercase tracking-[0.14em] text-[#6C7EEA]">
        Exam scheduled today
      </p>

      <div className="mt-5">
        <span
          className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${statusStyles[exam.status]}`}
        >
          {exam.status.replace(/_/g, " ")}
        </span>

        <p className="mt-4 text-lg font-semibold text-[#172033]">
          {formattedDate}
        </p>

        <h3 className="mt-2 text-xl font-bold text-[#172033]">
          {exam.unitName}
        </h3>

        <p className="mt-1 text-sm text-[#172033]/55">{exam.unitCode}</p>

        <p className="mt-4 text-sm font-medium text-[#29258F]">
          {exam.startTime} – {exam.endTime}
        </p>

        <p className="mt-2 text-sm text-[#172033]/65">{exam.venue}</p>

        {exam.statusNote && (
          <p className="mt-3 rounded-lg bg-[#F5F8FC] p-3 text-sm text-[#172033]/70">
            {exam.statusNote}
          </p>
        )}
      </div>
    </div>
  );
}
