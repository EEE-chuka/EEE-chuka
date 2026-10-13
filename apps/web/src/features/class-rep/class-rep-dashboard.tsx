
"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/features/auth/auth-context";
import ClassRepScheduleManagement from "./class-rep-schedule-management";

import {
  addEligibleStudent,
  getClassExamCards,
  getClassList,
  getMyClass,
  getExamCardDownloadUrl,
  uploadClassList,
} from "./api";

import type { ClassList, ExamCard } from "./types";

type Tab =
  | "overview"
  | "class-list"
  | "exam-cards"
  | "timetable"
  | "exams";
type ExamFilter = "ALL" | "SUBMITTED" | "NOT_SUBMITTED";

export default function ClassRepDashboard() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [classLists, setClassLists] = useState<ClassList[]>([]);
  const [selectedClassId, setSelectedClassId] = useState("");
  const [selectedClass, setSelectedClass] = useState<ClassList | null>(null);
  const [examCards, setExamCards] = useState<ExamCard[]>([]);

  const [activeTab, setActiveTab] = useState<Tab>("overview");
  const [examFilter, setExamFilter] = useState<ExamFilter>("ALL");
  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [classLoading, setClassLoading] = useState(false);
  const [examLoading, setExamLoading] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [addingStudent, setAddingStudent] = useState(false);

  const [studentName, setStudentName] = useState("");
  const [registrationNumber, setRegistrationNumber] = useState("");
  const [message, setMessage] = useState<string | null>(null);

  const isClassRep =
    user?.organizationRoles?.includes("CLASS_REP") ||
    user?.platformRole === "SUPER_ADMIN";

  const loadClassDetails = useCallback(async (classListId: string) => {
    try {
      setClassLoading(true);
      setError(null);

      const classList = await getClassList(classListId);
      setSelectedClass(classList);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load the class list."
      );
    } finally {
      setClassLoading(false);
    }
  }, []);

  

useEffect(() => {
  if (authLoading || !isClassRep) {
    return;
  }

  let cancelled = false;

  async function loadAssignedClass() {
    try {
      setError(null);

      // Load only the class assigned to this representative.
      const myClass = await getMyClass();

      if (cancelled) {
        return;
      }

      // No assigned class: send the representative to registration.
      if (!myClass) {
        router.replace("/academics/class-register");
        return;
      }

      setClassLists([myClass]);
      setSelectedClassId(myClass.id);
      setSelectedClass(myClass);
      setExamCards([]);
    } catch (err: unknown) {
      if (!cancelled) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load your assigned class. Please try again.",
        );
      }
    } finally {
      if (!cancelled) {
        setLoading(false);
      }
    }
  }

  void loadAssignedClass();

  return () => {
    cancelled = true;
  };
}, [authLoading, isClassRep, router]);



  const loadExamCards = useCallback(async (classListId: string) => {
    try {
      setExamLoading(true);
      setError(null);

      const cards = await getClassExamCards(classListId);
      setExamCards(cards);
    } catch (err) {
      setExamCards([]);
      setError(
        err instanceof Error ? err.message : "Unable to load exam cards."
      );
    } finally {
      setExamLoading(false);
    }
  }, []);

  const handleClassChange = async (
    event: ChangeEvent<HTMLSelectElement>
  ) => {
    const classListId = event.target.value;

    setSelectedClassId(classListId);
    setSelectedClass(null);
    setExamCards([]);
    setSearch("");
    setError(null);
    setMessage(null);

    if (!classListId) {
      return;
    }

    await loadClassDetails(classListId);

    if (activeTab === "exam-cards") {
      await loadExamCards(classListId);
    }
  };

  const handleUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const file = input.files?.[0];

    if (!file || !selectedClassId) {
      return;
    }

    const extension = file.name.split(".").pop()?.toLowerCase();

    if (extension !== "csv" && extension !== "xlsx") {
      setError("Please upload a CSV or XLSX file.");
      input.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("The class-list file must not exceed 5 MB.");
      input.value = "";
      return;
    }

    try {
      setUploading(true);
      setError(null);
      setMessage(null);

      await uploadClassList(selectedClassId, file);

      setMessage("Class list uploaded successfully.");
      await loadClassDetails(selectedClassId);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Class-list upload failed."
      );
    } finally {
      setUploading(false);
      input.value = "";
    }
  };

  const handleAddStudent = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!selectedClassId) {
      return;
    }

    if (!studentName.trim() || !registrationNumber.trim()) {
      setError("Enter both the student's name and registration number.");
      return;
    }

    try {
      setAddingStudent(true);
      setError(null);
      setMessage(null);

      await addEligibleStudent(
        selectedClassId,
        studentName.trim(),
        registrationNumber.trim()
      );

      setStudentName("");
      setRegistrationNumber("");
      setMessage("Student added to the class list.");

      await loadClassDetails(selectedClassId);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to add the student."
      );
    } finally {
      setAddingStudent(false);
    }
  };

  const handleDownload = async (examCardId: string) => {
    try {
      setError(null);

      const url = await getExamCardDownloadUrl(examCardId);
      window.open(url, "_blank", "noopener,noreferrer");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to download the exam card."
      );
    }
  };

  const openExamCards = () => {
    setActiveTab("exam-cards");

    if (selectedClassId) {
      void loadExamCards(selectedClassId);
    }
  };

  const students = useMemo(
    () => selectedClass?.eligibleStudents ?? [],
    [selectedClass]
  );

  const submittedRegistrationNumbers = useMemo(() => {
    return new Set(
      examCards
        .filter(
          (card) =>
            card.status === "SUBMITTED" || card.status === "PROCESSED"
        )
        .map(
          (card) =>
            card.student?.registrationNumber ?? card.registrationNumber
        )
        .filter(
          (registration): registration is string => Boolean(registration)
        )
    );
  }, [examCards]);

  const filteredStudents = useMemo(() => {
    const query = search.trim().toLowerCase();

    return students.filter((student) => {
      return (
        !query ||
        student.name.toLowerCase().includes(query) ||
        student.registrationNumber.toLowerCase().includes(query)
      );
    });
  }, [students, search]);

  const examRows = useMemo(() => {
    const query = search.trim().toLowerCase();

    return students
      .map((student) => {
        const card =
          examCards.find((candidate) => {
            const registration =
              candidate.student?.registrationNumber ??
              candidate.registrationNumber;

            return registration === student.registrationNumber;
          }) ?? null;

        const submitted =
          card !== null &&
          (card.status === "SUBMITTED" || card.status === "PROCESSED");

        return { student, card, submitted };
      })
      .filter(({ student, submitted }) => {
        const matchesSearch =
          !query ||
          student.name.toLowerCase().includes(query) ||
          student.registrationNumber.toLowerCase().includes(query);

        const matchesFilter =
          examFilter === "ALL" ||
          (examFilter === "SUBMITTED" && submitted) ||
          (examFilter === "NOT_SUBMITTED" && !submitted);

        return matchesSearch && matchesFilter;
      });
  }, [students, examCards, examFilter, search]);

  const totalStudents = students.length;

  const submittedCount = students.filter((student) =>
    submittedRegistrationNumbers.has(student.registrationNumber)
  ).length;

  const notSubmittedCount = Math.max(totalStudents - submittedCount, 0);

  if (authLoading || loading) {
    return (
      <main className="min-h-screen bg-[#F5F8FC]">
        <div className="mx-auto max-w-7xl px-6 py-16">
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm">
            <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-[#29258F]" />
            <p className="mt-4 text-sm text-slate-500">
              Loading class representative dashboard...
            </p>
          </div>
        </div>
      </main>
    );
  }

  if (!isClassRep) {
    return (
      <main className="min-h-screen bg-[#F5F8FC]">
        <div className="mx-auto max-w-3xl px-6 py-20">
          <div className="rounded-2xl border border-red-100 bg-white p-10 text-center shadow-sm">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-600">
              !
            </div>

            <h1 className="mt-5 text-2xl font-bold text-[#172033]">
              Class Representative Access Required
            </h1>

            <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-slate-500">
              This area is available only to users assigned the CLASS_REP
              organization role.
            </p>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#F5F8FC]">
      <section className="bg-[#29258F] text-white">
        <div className="mx-auto max-w-7xl px-6 py-10 lg:px-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.18em] text-indigo-200">
                Class Management
              </p>

              <h1 className="mt-2 text-3xl font-bold tracking-tight lg:text-4xl">
                Class Representative Dashboard
              </h1>

              <p className="mt-3 max-w-2xl text-sm leading-6 text-indigo-100">
                Manage your assigned class list and monitor student exam-card
                submissions.
              </p>
            </div>

            <div className="rounded-xl border border-white/15 bg-white/10 px-5 py-4 backdrop-blur">
              <p className="text-xs uppercase tracking-wider text-indigo-200">
                Representative
              </p>
              <p className="mt-1 font-semibold">{user?.name}</p>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-6 py-8 lg:px-8">
        {error && (
          <div className="mb-6 flex items-start justify-between gap-4 rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
            <span>{error}</span>
            <button
              type="button"
              onClick={() => setError(null)}
              className="font-bold"
              aria-label="Dismiss error"
            >
              ×
            </button>
          </div>
        )}

        {message && (
          <div className="mb-6 flex items-start justify-between gap-4 rounded-xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-sm text-emerald-700">
            <span>{message}</span>
            <button
              type="button"
              onClick={() => setMessage(null)}
              className="font-bold"
              aria-label="Dismiss message"
            >
              ×
            </button>
          </div>
        )}

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#29258F]">
                Assigned Class
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Select the class you are currently managing.
              </p>
            </div>

            <select
              aria-label="Select assigned class"
              value={selectedClassId}
              onChange={(event) => void handleClassChange(event)}
              className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-700 outline-none transition focus:border-[#29258F] focus:ring-2 focus:ring-[#29258F]/10"
            >
              {classLists.length === 0 ? (
                <option value="">No class lists available</option>
              ) : (
                classLists.map((classList) => (
                  <option key={classList.id} value={classList.id}>
                    {`Year ${classList.yearOfStudy ?? "—"} · Semester ${classList.semester ?? "—"}`}
                  </option>
                ))
              )}
            </select>
          </div>
        </section>

        <nav className="mt-6 flex gap-2 overflow-x-auto border-b border-slate-200">
          {(
            [
              ["overview", "Overview"],
              ["class-list", "Class List"],
              ["exam-cards", "Exam Cards"],
              ["timetable", "Class Timetable"],
              ["exams", "Exam Timetable"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => {
                setActiveTab(value);

                if (value === "exam-cards" && selectedClassId) {
                  void loadExamCards(selectedClassId);
                }
              }}
              className={`whitespace-nowrap border-b-2 px-4 py-3 text-sm font-semibold transition ${
                activeTab === value
                  ? "border-[#29258F] text-[#29258F]"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              {label}
            </button>
          ))}
        </nav>

        {activeTab === "overview" && (
          <section className="mt-8">
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard
                label="Students"
                value={totalStudents}
                description="Eligible students"
              />
              <StatCard
                label="Submitted"
                value={submittedCount}
                description="Exam cards received"
              />
              <StatCard
                label="Not Submitted"
                value={notSubmittedCount}
                description="Students still pending"
              />
              <StatCard
                label="Class Lists"
                value={classLists.length}
                description="Lists available to you"
              />
            </div>

            <div className="mt-8 grid gap-6 lg:grid-cols-2">
              <ActionCard
                title="Manage Class List"
                description="View students, add an individual student, or upload a CSV/XLSX class list."
                button="Open Class List"
                onClick={() => setActiveTab("class-list")}
              />
              <ActionCard
                title="Track Exam Cards"
                description="Review submitted cards, identify pending students, and download submissions."
                button="Open Exam Cards"
                onClick={openExamCards}
              />
            </div>
          </section>
        )}

        {activeTab === "class-list" && (
          <section className="mt-8 space-y-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <h2 className="text-xl font-bold text-[#172033]">
                    Class List
                  </h2>
                  <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-500">
                    Upload a CSV or XLSX file containing{" "}
                    <strong>registrationNumber</strong> and{" "}
                    <strong>name</strong> columns.
                  </p>
                </div>

                <label className="inline-flex cursor-pointer items-center justify-center rounded-lg bg-[#29258F] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#201d72]">
                  {uploading ? "Uploading..." : "Upload Class List"}
                  <input
                    type="file"
                    accept=".csv,.xlsx"
                    className="hidden"
                    disabled={uploading || !selectedClassId}
                    onChange={(event) => void handleUpload(event)}
                  />
                </label>
              </div>

              <div className="mt-5 rounded-xl bg-[#F5F8FC] p-4 text-xs leading-5 text-slate-500">
                Accepted files: CSV or XLSX. Maximum size: 5 MB. Required
                columns: <strong>registrationNumber</strong> and{" "}
                <strong>name</strong>.
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="text-lg font-bold text-[#172033]">Add Student</h3>
              <p className="mt-1 text-sm text-slate-500">
                Add one eligible student directly to this class list.
              </p>

              <form
                onSubmit={(event) => void handleAddStudent(event)}
                className="mt-5 grid gap-4 md:grid-cols-[1fr_1fr_auto]"
              >
                <input
                  type="text"
                  required
                  value={studentName}
                  onChange={(event) => setStudentName(event.target.value)}
                  placeholder="Student name"
                  className="rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-[#29258F] focus:ring-2 focus:ring-[#29258F]/10"
                />
                <input
                  type="text"
                  required
                  value={registrationNumber}
                  onChange={(event) =>
                    setRegistrationNumber(event.target.value)
                  }
                  placeholder="Registration number"
                  className="rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-[#29258F] focus:ring-2 focus:ring-[#29258F]/10"
                />
                <button
                  type="submit"
                  disabled={addingStudent || !selectedClassId}
                  className="rounded-lg bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {addingStudent ? "Adding..." : "Add Student"}
                </button>
              </form>
            </div>

            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="flex flex-col gap-4 border-b border-slate-200 p-6 md:flex-row md:items-center md:justify-between">
                <div>
                  <h3 className="text-lg font-bold text-[#172033]">
                    Students
                  </h3>
                  <p className="mt-1 text-sm text-slate-500">
                    {totalStudents} eligible student
                    {totalStudents === 1 ? "" : "s"}
                  </p>
                </div>

                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search name or registration..."
                  className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-[#29258F] focus:ring-2 focus:ring-[#29258F]/10 md:w-80"
                />
              </div>

              {classLoading ? (
                <div className="p-10 text-center text-sm text-slate-500">
                  Loading class list...
                </div>
              ) : filteredStudents.length === 0 ? (
                <div className="p-10 text-center">
                  <p className="font-semibold text-slate-700">
                    No students found
                  </p>
                  <p className="mt-1 text-sm text-slate-500">
                    The class list does not contain any matching students.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[650px]">
                    <thead>
                      <tr className="bg-[#F5F8FC] text-left text-xs uppercase tracking-wider text-slate-500">
                        <th className="px-6 py-4">#</th>
                        <th className="px-6 py-4">Student</th>
                        <th className="px-6 py-4">Registration Number</th>
                        <th className="px-6 py-4">Exam Card</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredStudents.map((student, index) => (
                        <tr key={student.id} className="hover:bg-slate-50">
                          <td className="px-6 py-4 text-sm text-slate-400">
                            {index + 1}
                          </td>
                          <td className="px-6 py-4">
                            <p className="font-semibold text-slate-800">
                              {student.name}
                            </p>
                          </td>
                          <td className="px-6 py-4 font-mono text-sm text-slate-600">
                            {student.registrationNumber}
                          </td>
                          <td className="px-6 py-4">
                            <StatusBadge
                              submitted={submittedRegistrationNumbers.has(
                                student.registrationNumber
                              )}
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>
        )}

        {activeTab === "exam-cards" && (
          <section className="mt-8 space-y-6">
            <div className="grid gap-5 sm:grid-cols-3">
              <StatCard
                label="All Students"
                value={totalStudents}
                description="Students in class"
              />
              <StatCard
                label="Submitted"
                value={submittedCount}
                description="Exam cards received"
              />
              <StatCard
                label="Not Submitted"
                value={notSubmittedCount}
                description="Still pending"
              />
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      ["ALL", "All"],
                      ["SUBMITTED", "Submitted"],
                      ["NOT_SUBMITTED", "Not Submitted"],
                    ] as const
                  ).map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setExamFilter(value)}
                      className={`rounded-lg px-4 py-2.5 text-sm font-semibold transition ${
                        examFilter === value
                          ? "bg-[#29258F] text-white"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search student..."
                  className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-[#29258F] focus:ring-2 focus:ring-[#29258F]/10 lg:w-80"
                />
              </div>
            </div>

            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              {examLoading ? (
                <div className="p-10 text-center text-sm text-slate-500">
                  Loading exam-card submissions...
                </div>
              ) : examRows.length === 0 ? (
                <div className="p-10 text-center">
                  <p className="font-semibold text-slate-700">
                    No students found
                  </p>
                  <p className="mt-1 text-sm text-slate-500">
                    No students match the current filter.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[760px]">
                    <thead>
                      <tr className="bg-[#F5F8FC] text-left text-xs uppercase tracking-wider text-slate-500">
                        <th className="px-6 py-4">Student</th>
                        <th className="px-6 py-4">Registration</th>
                        <th className="px-6 py-4">Status</th>
                        <th className="px-6 py-4">Submitted</th>
                        <th className="px-6 py-4 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {examRows.map(({ student, card, submitted }) => (
                        <tr key={student.id} className="hover:bg-slate-50">
                          <td className="px-6 py-4">
                            <p className="font-semibold text-slate-800">
                              {student.name}
                            </p>
                          </td>
                          <td className="px-6 py-4 font-mono text-sm text-slate-600">
                            {student.registrationNumber}
                          </td>
                          <td className="px-6 py-4">
                            <StatusBadge submitted={submitted} />
                          </td>
                          <td className="px-6 py-4 text-sm text-slate-500">
                            {submitted && card?.createdAt
                              ? new Date(card.createdAt).toLocaleString()
                              : "—"}
                          </td>
                          <td className="px-6 py-4 text-right">
                            {submitted && card ? (
                              <button
                                type="button"
                                onClick={() => void handleDownload(card.id)}
                                className="rounded-lg bg-[#29258F] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#201d72]"
                              >
                                Download
                              </button>
                            ) : (
                              <span className="text-sm text-slate-400">
                                Awaiting submission
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>
        )}
        {activeTab === "timetable" && (
          <ClassRepScheduleManagement
            classListId={selectedClassId}
            mode="timetable"
          />
        )}

        {activeTab === "exams" && (
          <ClassRepScheduleManagement
            classListId={selectedClassId}
            mode="exams"
          />
        )}
      </div>
    </main>
  );
}

function StatCard({
  label,
  value,
  description,
}: {
  label: string;
  value: number;
  description: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <p className="text-sm font-medium text-slate-500">{label}</p>
      <p className="mt-2 text-3xl font-bold tracking-tight text-[#172033]">
        {value}
      </p>
      <p className="mt-1 text-xs text-slate-400">{description}</p>
    </div>
  );
}

function ActionCard({
  title,
  description,
  button,
  onClick,
}: {
  title: string;
  description: string;
  button: string;
  onClick: () => void;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h3 className="text-lg font-bold text-[#172033]">{title}</h3>
      <p className="mt-2 text-sm leading-6 text-slate-500">{description}</p>
      <button
        type="button"
        onClick={onClick}
        className="mt-5 rounded-lg bg-[#29258F] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#201d72]"
      >
        {button}
      </button>
    </div>
  );
}

function StatusBadge({ submitted }: { submitted: boolean }) {
  return submitted ? (
    <span className="inline-flex rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
      Submitted
    </span>
  ) : (
    <span className="inline-flex rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700">
      Not Submitted
    </span>
  );
}
