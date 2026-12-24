
"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import {
  Users,
  UserPlus,
  Upload,
  Search,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  X,
  FileSpreadsheet,
  Download,
  GraduationCap,
  Loader2,
  Pencil,
  Trash2,
} from "lucide-react";

import DashboardShell from "@/components/dashboard/dashboard-shell";
import { useClassRep } from "@/components/class-rep/class-rep-provider";

type EligibleStudent = {
  id: string;
  name: string;
  registrationNumber: string;
  classListId: string;
  eligibilityStatus?: string;
  createdAt?: string;
};

type ClassListDetails = {
  id: string;
  eligibleStudents?: EligibleStudent[];
};

type ApiResponse<T> = {
  success: boolean;
  message?: string;
  error?: {
    message?: string;
  };
  data?: T;
};

function getErrorMessage(
  result: ApiResponse<unknown>,
  fallback: string
) {
  return result.error?.message || result.message || fallback;
}

function StudentSkeleton() {
  return (
    <div className="animate-pulse space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[1, 2, 3].map((item) => (
          <div
            key={item}
            className="h-28 rounded-2xl border border-gray-100 bg-white"
          />
        ))}
      </div>

      <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white">
        <div className="h-20 border-b border-gray-100 bg-gray-50" />

        {Array.from({ length: 5 }).map((_, index) => (
          <div
            key={index}
            className="flex items-center gap-5 border-b border-gray-100 p-5"
          >
            <div className="h-9 w-9 rounded-full bg-gray-100" />
            <div className="flex-1 space-y-2">
              <div className="h-3 w-1/3 rounded bg-gray-100" />
              <div className="h-3 w-1/4 rounded bg-gray-100" />
            </div>
            <div className="h-6 w-20 rounded-full bg-gray-100" />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function StudentsPage() {
  const router = useRouter();

  const {
    classData,
    isLoading: classLoading,
    error: classError,
  } = useClassRep();

  const fileInputRef = useRef<HTMLInputElement>(null);

  const [students, setStudents] = useState<EligibleStudent[]>([]);
  const [loadingStudents, setLoadingStudents] = useState(true);

  const [search, setSearch] = useState("");

  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingStudent, setEditingStudent] =
    useState<EligibleStudent | null>(null);
  const [editName, setEditName] = useState("");
  const [editRegistrationNumber, setEditRegistrationNumber] =
    useState("");
  const [savingEdit, setSavingEdit] = useState(false);
  const [studentToRemove, setStudentToRemove] =
    useState<EligibleStudent | null>(null);
  const [deletingStudentId, setDeletingStudentId] = useState<string | null>(
    null
  );

  const [name, setName] = useState("");
  const [registrationNumber, setRegistrationNumber] = useState("");

  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // Load only the student records for the class already provided
  // by the shared Class Rep context.
  const loadStudents = useCallback(
    async (classId: string, signal?: AbortSignal) => {
      try {
        setLoadingStudents(true);
        setError("");

        const response = await fetch(
          `/api/academics/class-lists/${encodeURIComponent(classId)}`,
          {
            method: "GET",
            cache: "no-store",
            signal,
          }
        );

        const result: ApiResponse<ClassListDetails> =
          await response.json();

        if (!response.ok || !result.success || !result.data) {
          if (response.status === 401) {
            router.replace("/login");
            return;
          }

          if (response.status === 403) {
            throw new Error(
              getErrorMessage(
                result,
                "You do not have permission to view these student records."
              )
            );
          }

          throw new Error(
            getErrorMessage(
              result,
              "Unable to load student records."
            )
          );
        }

        setStudents(result.data.eligibleStudents ?? []);
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load student records."
        );
      } finally {
        if (!signal?.aborted) {
          setLoadingStudents(false);
        }
      }
    },
    [router]
  );

  useEffect(() => {
    if (classLoading || classError || !classData?.id) return;

    const controller = new AbortController();

    // The loader owns the asynchronous loading and error state updates.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadStudents(classData.id, controller.signal);

    return () => controller.abort();
  }, [classLoading, classError, classData, loadStudents]);

  // Search by student name or registration number.
  const filteredStudents = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return students;

    return students.filter((student) => {
      return (
        student.name.toLowerCase().includes(query) ||
        student.registrationNumber.toLowerCase().includes(query)
      );
    });
  }, [students, search]);

  const displayError = classError || error;
  const isPageLoading = classLoading || (Boolean(classData?.id) && loadingStudents);

  const eligibleCount = students.filter(
    (student) =>
      !student.eligibilityStatus ||
      student.eligibilityStatus === "ELIGIBLE"
  ).length;

  const revokedCount = students.filter(
    (student) => student.eligibilityStatus === "REVOKED"
  ).length;

  function openAddModal() {
    setName("");
    setRegistrationNumber("");
    setError("");
    setMessage("");
    setShowAddModal(true);
  }

  function closeAddModal() {
    if (submitting) return;

    setShowAddModal(false);
    setError("");
  }

  // Add one eligible student.
  async function handleAddStudent(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (!classData?.id) {
      setError("Your registered class could not be found.");
      return;
    }

    const cleanName = name.trim();
    const cleanRegistrationNumber =
      registrationNumber.trim().toUpperCase();

    if (cleanName.length < 2) {
      setError("Please enter the student's full name.");
      return;
    }

    if (!cleanRegistrationNumber) {
      setError("Please enter the registration number.");
      return;
    }

    try {
      setSubmitting(true);
      setError("");
      setMessage("");

      const response = await fetch(
        `/api/academics/class-lists/${encodeURIComponent(
          classData.id
        )}/eligible-students`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            name: cleanName,
            registrationNumber: cleanRegistrationNumber,
          }),
        }
      );

      const result: ApiResponse<EligibleStudent> =
        await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          getErrorMessage(result, "Unable to add student.")
        );
      }

      setShowAddModal(false);
      setName("");
      setRegistrationNumber("");

      setMessage("Student added successfully.");

      await loadStudents(classData.id);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to add student."
      );
    } finally {
      setSubmitting(false);
    }
  }
  // Open the edit form for an eligible student.
  function openEditModal(student: EligibleStudent) {
    setEditingStudent(student);
    setEditName(student.name);
    setEditRegistrationNumber(student.registrationNumber);
    setError("");
    setMessage("");
    setShowEditModal(true);
  }

  function closeEditModal() {
    if (savingEdit) return;
    setShowEditModal(false);
    setEditingStudent(null);
    setError("");
  }

  // Update an eligible student's details.
  async function handleUpdateStudent(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (!editingStudent) return;

    const cleanName = editName.trim();
    const cleanRegistrationNumber =
      editRegistrationNumber.trim().toUpperCase();

    if (cleanName.length < 2) {
      setError("Please enter the student's full name.");
      return;
    }

    if (!cleanRegistrationNumber) {
      setError("Please enter the registration number.");
      return;
    }

    try {
      setSavingEdit(true);
      setError("");
      setMessage("");

      const response = await fetch(
        `/api/academics/eligible-students/${encodeURIComponent(
          editingStudent.id
        )}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: cleanName,
            registrationNumber: cleanRegistrationNumber,
          }),
        }
      );

      const result: ApiResponse<EligibleStudent> =
        await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          getErrorMessage(result, "Unable to update student.")
        );
      }

      setShowEditModal(false);
      setEditingStudent(null);
      setMessage("Student details updated successfully.");

      if (classData?.id) {
        await loadStudents(classData.id);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update student."
      );
    } finally {
      setSavingEdit(false);
    }
  }

  // Remove a student immediately; the backend handles deletion or
  // revocation/deactivation depending on whether the student has onboarded.
  async function handleRemoveStudent() {
    if (!studentToRemove) return;

    const student = studentToRemove;

    try {
      setDeletingStudentId(student.id);
      setError("");
      setMessage("");

      const response = await fetch(
        `/api/academics/eligible-students/${encodeURIComponent(student.id)}`,
        { method: "DELETE" }
      );

      const result: ApiResponse<{ action?: string }> =
        await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          getErrorMessage(result, "Unable to remove student.")
        );
      }

      setStudentToRemove(null);
      setMessage(
        result.message || `${student.name} was removed from your class.`
      );

      if (classData?.id) {
        await loadStudents(classData.id);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to remove student."
      );
    } finally {
      setDeletingStudentId(null);
    }
  }

  // Upload a CSV or XLSX file.
  async function handleUpload(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (!classData?.id) {
      setError("Your registered class could not be found.");
      return;
    }

    if (!selectedFile) {
      setError("Please select a CSV or XLSX file.");
      return;
    }

    const extension = selectedFile.name
      .substring(selectedFile.name.lastIndexOf("."))
      .toLowerCase();

    if (![".csv", ".xlsx"].includes(extension)) {
      setError("Only CSV and XLSX files are supported.");
      return;
    }

    if (selectedFile.size > 5 * 1024 * 1024) {
      setError("The file must not exceed 5 MB.");
      return;
    }

    try {
      setUploading(true);
      setError("");
      setMessage("");

      const formData = new FormData();
      formData.append("file", selectedFile);

      const response = await fetch(
        `/api/academics/class-lists/${encodeURIComponent(
          classData.id
        )}/eligible-students/upload`,
        {
          method: "POST",
          body: formData,
        }
      );

      const result: ApiResponse<{ count: number }> =
        await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          getErrorMessage(result, "Student upload failed.")
        );
      }

      const count = result.data?.count;

      setMessage(
        typeof count === "number"
          ? `${count} students uploaded successfully.`
          : "Student upload completed successfully."
      );

      setSelectedFile(null);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      await loadStudents(classData.id);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to upload students."
      );
    } finally {
      setUploading(false);
    }
  }

  // Download a sample CSV with the required column names.
  function downloadSampleCsv() {
    const csv = "registrationNumber,name\nEEE/001/2026,John Doe\nEEE/002/2026,Jane Doe";

    const blob = new Blob([csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "eligible-students-template.csv";

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);
  }

  return (
    <DashboardShell
      role="CLASS_REP"
      title="Students"
      description="Manage eligible students in your academic class."
      userName="Class Representative"
    >
      <div className="mx-auto max-w-7xl space-y-6">

        {/* PAGE HEADER */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[#9274D5]">
              Class management
            </p>

            <h1 className="mt-1 text-2xl font-bold text-[#292469] sm:text-3xl">
              Students
            </h1>

            <p className="mt-2 text-sm text-gray-500">
              Manage the official list of students eligible for your class.
            </p>
          </div>

          <button
            type="button"
            onClick={openAddModal}
            disabled={!classData || classLoading}
            className="flex items-center justify-center gap-2 rounded-xl bg-[#292469] px-5 py-3 text-sm font-semibold text-white shadow-md transition hover:bg-[#40358B] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <UserPlus size={18} />
            Add student
          </button>
        </div>

        {/* CLASS INFORMATION */}
        {classData && (
          <section className="rounded-2xl border border-[#E9E3F5] bg-white p-5 shadow-sm">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                  Registered class
                </p>

                <h2 className="mt-1 text-lg font-bold text-[#292469]">
                  {classData.programme?.name ?? "Academic Programme"}
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  {classData.programme?.code ?? ""}
                  {classData.programme?.faculty?.name
                    ? ` • ${classData.programme.faculty.name}`
                    : ""}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <span className="rounded-lg bg-[#F0ECFA] px-3 py-2 text-xs font-semibold text-[#51418D]">
                  Year {classData.yearOfStudy}
                </span>

                <span className="rounded-lg bg-[#F0ECFA] px-3 py-2 text-xs font-semibold text-[#51418D]">
                  Semester {classData.semester}
                </span>

                {classData.academicYear?.name && (
                  <span className="rounded-lg bg-[#F0ECFA] px-3 py-2 text-xs font-semibold text-[#51418D]">
                    {classData.academicYear.name}
                  </span>
                )}
              </div>
            </div>
          </section>
        )}

        {/* FEEDBACK */}
        {message && (
          <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
            <p>{message}</p>
          </div>
        )}

        {displayError && !showAddModal && (
          <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            <p>{displayError}</p>
          </div>
        )}

        {/* LOADING */}
        {isPageLoading ? (
          <StudentSkeleton />
        ) : (
          <>
            {!classData ? (
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-8 text-center">
                <GraduationCap
                  size={36}
                  className="mx-auto text-amber-700"
                />

                <h2 className="mt-3 font-semibold text-amber-900">
                  No registered class found
                </h2>

                <p className="mt-2 text-sm text-amber-800">
                  Register your class before managing eligible students.
                </p>
              </div>
            ) : (
              <>
                {/* SUMMARY CARDS */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="rounded-2xl border border-[#E9E3F5] bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium text-gray-500">
                        Total students
                      </p>

                      <span className="rounded-xl bg-[#F0ECFA] p-2.5 text-[#51418D]">
                        <Users size={20} />
                      </span>
                    </div>

                    <p className="mt-4 text-3xl font-bold text-[#292469]">
                      {students.length}
                    </p>

                    <p className="mt-1 text-xs text-gray-400">
                      Registered student records
                    </p>
                  </div>

                  <div className="rounded-2xl border border-[#E9E3F5] bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium text-gray-500">
                        Eligible
                      </p>

                      <span className="rounded-xl bg-emerald-50 p-2.5 text-emerald-700">
                        <CheckCircle2 size={20} />
                      </span>
                    </div>

                    <p className="mt-4 text-3xl font-bold text-emerald-700">
                      {eligibleCount}
                    </p>

                    <p className="mt-1 text-xs text-gray-400">
                      Active eligibility records
                    </p>
                  </div>

                  <div className="rounded-2xl border border-[#E9E3F5] bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium text-gray-500">
                        Revoked
                      </p>

                      <span className="rounded-xl bg-rose-50 p-2.5 text-rose-700">
                        <AlertCircle size={20} />
                      </span>
                    </div>

                    <p className="mt-4 text-3xl font-bold text-rose-600">
                      {revokedCount}
                    </p>

                    <p className="mt-1 text-xs text-gray-400">
                      Revoked eligibility records
                    </p>
                  </div>
                </div>
                {/* BULK UPLOAD */}
                <section className="rounded-2xl border border-[#E9E3F5] bg-white p-5 shadow-sm sm:p-6">
                  <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
                    <div className="max-w-xl">
                      <div className="flex items-center gap-3">
                        <span className="rounded-xl bg-[#F0ECFA] p-2.5 text-[#51418D]">
                          <FileSpreadsheet size={21} />
                        </span>

                        <h2 className="text-lg font-bold text-[#292469]">
                          Bulk student upload
                        </h2>
                      </div>

                      <p className="mt-3 text-sm leading-6 text-gray-500">
                        Upload your class list using a CSV or Excel file.
                        The system will validate registration numbers and
                        reject duplicate records.
                      </p>

                      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-gray-500">
                        <span>Accepted: CSV, XLSX</span>
                        <span>Maximum size: 5 MB</span>
                        <span>Required columns: registrationNumber, name</span>
                      </div>

                      <button
                        type="button"
                        onClick={downloadSampleCsv}
                        className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-[#51418D] hover:text-[#292469]"
                      >
                        <Download size={16} />
                        Download sample CSV
                      </button>
                    </div>

                    <form
                      onSubmit={handleUpload}
                      className="w-full space-y-3 lg:max-w-md"
                    >
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept=".csv,.xlsx"
                        onChange={(event) =>
                          setSelectedFile(
                            event.target.files?.[0] ?? null
                          )
                        }
                        className="block w-full rounded-xl border border-dashed border-[#CFC4E8] bg-[#FAF8FD] p-3 text-xs text-gray-600 file:mr-3 file:rounded-lg file:border-0 file:bg-[#EAE4F7] file:px-3 file:py-2 file:text-xs file:font-semibold file:text-[#51418D]"
                      />

                      {selectedFile && (
                        <p className="break-all text-xs text-gray-500">
                          Selected: {selectedFile.name}
                        </p>
                      )}

                      <button
                        type="submit"
                        disabled={
                          uploading ||
                          !selectedFile ||
                          !classData
                        }
                        className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#292469] px-5 py-3 text-sm font-semibold text-[#292469] transition hover:bg-[#F3F0FA] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {uploading ? (
                          <>
                            <Loader2
                              size={17}
                              className="animate-spin"
                            />
                            Uploading students...
                          </>
                        ) : (
                          <>
                            <Upload size={17} />
                            Upload student list
                          </>
                        )}
                      </button>
                    </form>
                  </div>
                </section>

                {/* STUDENT RECORDS */}
                <section className="overflow-hidden rounded-2xl border border-[#E9E3F5] bg-white shadow-sm">
                  <div className="flex flex-col justify-between gap-4 border-b border-[#F0EDF5] p-5 sm:flex-row sm:items-center">
                    <div>
                      <h2 className="text-lg font-bold text-[#292469]">
                        Student records
                      </h2>

                      <p className="mt-1 text-sm text-gray-500">
                        Search and review students in your class list.
                      </p>
                    </div>

                    <div className="flex w-full gap-2 sm:max-w-md">
                      <div className="relative min-w-0 flex-1">
                        <Search
                          size={17}
                          className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                        />

                        <input
                          type="text"
                          value={search}
                          onChange={(event) =>
                            setSearch(event.target.value)
                          }
                          placeholder="Search name or registration number..."
                          className="w-full rounded-xl border border-gray-200 bg-[#FCFBFE] py-3 pl-10 pr-4 text-sm outline-none transition focus:border-[#9274D5] focus:ring-2 focus:ring-[#9274D5]/15"
                        />
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          if (classData?.id) {
                            void loadStudents(classData.id);
                          }
                        }}
                        disabled={loadingStudents}
                        title="Refresh student list"
                        aria-label="Refresh student list"
                        className="flex items-center justify-center rounded-xl border border-gray-200 px-3 text-[#51418D] transition hover:bg-[#F7F5FB] disabled:opacity-50"
                      >
                        <RefreshCw
                          size={18}
                          className={
                            loadingStudents ? "animate-spin" : ""
                          }
                        />
                      </button>
                    </div>
                  </div>

                  {filteredStudents.length === 0 ? (
                    <div className="p-10 text-center">
                      <Users
                        size={36}
                        className="mx-auto text-[#B7ADD3]"
                      />

                      <p className="mt-3 font-semibold text-[#292469]">
                        {search
                          ? "No matching students"
                          : "No students added yet"}
                      </p>

                      <p className="mt-1 text-sm text-gray-500">
                        {search
                          ? "Try another name or registration number."
                          : "Add students individually or upload a class list."}
                      </p>
                    </div>
                  ) : (
                    <>
                      {/* DESKTOP TABLE */}
                      <div className="hidden overflow-x-auto md:block">
                        <table className="w-full text-left text-sm">
                          <thead className="bg-[#F8F6FC] text-xs uppercase tracking-wider text-gray-500">
                            <tr>
                              <th className="px-6 py-4">#</th>
                              <th className="px-6 py-4">
                                Student name
                              </th>
                              <th className="px-6 py-4">
                                Registration number
                              </th>
                              <th className="px-6 py-4">
                                Eligibility
                              </th>
                              <th className="px-6 py-4 text-right">
                                Actions
                              </th>
                            </tr>
                          </thead>

                          <tbody className="divide-y divide-[#F0EDF5]">
                            {filteredStudents.map(
                              (student, index) => {
                                const isEligible =
                                  !student.eligibilityStatus ||
                                  student.eligibilityStatus ===
                                  "ELIGIBLE";

                                return (
                                  <tr
                                    key={student.id}
                                    className="transition hover:bg-[#FCFBFE]"
                                  >
                                    <td className="px-6 py-4 text-gray-400">
                                      {index + 1}
                                    </td>

                                    <td className="px-6 py-4 font-semibold text-gray-800">
                                      {student.name}
                                    </td>

                                    <td className="px-6 py-4 text-gray-600">
                                      {student.registrationNumber}
                                    </td>

                                    <td className="px-6 py-4">
                                      <span
                                        className={`rounded-full px-3 py-1 text-xs font-semibold ${isEligible
                                            ? "bg-emerald-50 text-emerald-700"
                                            : "bg-rose-50 text-rose-700"
                                          }`}
                                      >
                                        {student.eligibilityStatus ??
                                          "ELIGIBLE"}
                                      </span>
                                    </td>
                                    <td className="px-6 py-4">
                                      {isEligible ? (
                                        <div className="flex justify-end gap-2">
                                          <button
                                            type="button"
                                            onClick={() => openEditModal(student)}
                                            title="Edit student"
                                            aria-label={`Edit ${student.name}`}
                                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCD5ED] px-3 py-2 text-xs font-semibold text-[#51418D] transition hover:bg-[#F3F0FA]"
                                          >
                                            <Pencil size={14} />
                                            Edit
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => setStudentToRemove(student)}
                                            disabled={deletingStudentId === student.id}
                                            title="Remove student"
                                            aria-label={`Remove ${student.name}`}
                                            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-50 disabled:opacity-50"
                                          >
                                            {deletingStudentId === student.id ? (
                                              <Loader2 size={14} className="animate-spin" />
                                            ) : (
                                              <Trash2 size={14} />
                                            )}
                                            Remove
                                          </button>
                                        </div>
                                      ) : (
                                        <span className="block text-right text-xs text-gray-400">
                                          No actions available
                                        </span>
                                      )}
                                    </td>
                                  </tr>
                                );
                              }
                            )}
                          </tbody>
                        </table>
                      </div>
                      {/* MOBILE LIST */}
                      <div className="space-y-3 p-4 md:hidden">
                        {filteredStudents.map(
                          (student, index) => {
                            const isEligible =
                              !student.eligibilityStatus ||
                              student.eligibilityStatus ===
                              "ELIGIBLE";

                            return (
                              <div
                                key={student.id}
                                className="rounded-xl border border-[#F0EDF5] p-4"
                              >
                                <div className="flex items-start justify-between gap-3">
                                  <div className="flex min-w-0 items-center gap-3">
                                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F0ECFA] font-bold text-[#51418D]">
                                      {student.name
                                        .charAt(0)
                                        .toUpperCase()}
                                    </div>

                                    <div className="min-w-0">
                                      <p className="truncate font-semibold text-gray-800">
                                        {student.name}
                                      </p>

                                      <p className="mt-1 break-all text-xs text-gray-500">
                                        {student.registrationNumber}
                                      </p>
                                    </div>
                                  </div>

                                  <span className="shrink-0 text-xs text-gray-400">
                                    #{index + 1}
                                  </span>
                                </div>

                                <div className="mt-4 border-t border-gray-100 pt-3">
                                  <span
                                    className={`rounded-full px-3 py-1 text-xs font-semibold ${isEligible
                                        ? "bg-emerald-50 text-emerald-700"
                                        : "bg-rose-50 text-rose-700"
                                      }`}
                                  >
                                    {student.eligibilityStatus ??
                                      "ELIGIBLE"}
                                  </span>
                                </div>
                                {isEligible && (
                                  <div className="mt-3 flex gap-2">
                                    <button
                                      type="button"
                                      onClick={() => openEditModal(student)}
                                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-[#DCD5ED] px-3 py-2.5 text-xs font-semibold text-[#51418D] hover:bg-[#F3F0FA]"
                                    >
                                      <Pencil size={14} />
                                      Edit
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setStudentToRemove(student)}
                                      disabled={deletingStudentId === student.id}
                                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-rose-200 px-3 py-2.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                                    >
                                      <Trash2 size={14} />
                                      Remove
                                    </button>
                                  </div>
                                )}
                              </div>
                            );
                          }
                        )}
                      </div>
                    </>
                  )}

                  <div className="border-t border-[#F0EDF5] px-5 py-4 text-xs text-gray-400">
                    Showing {filteredStudents.length} of{" "}
                    {students.length} student records
                  </div>
                </section>
              </>
            )}
          </>
        )}
      </div>

      {/* EDIT STUDENT MODAL */}
      {showEditModal && editingStudent && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-[#17132F]/60 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeEditModal();
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-student-title"
            className="my-auto w-full max-w-lg rounded-2xl border border-[#E9E3F5] bg-white p-5 shadow-2xl sm:p-7"
          >
            <div className="mb-6 flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#9274D5]">
                  Class management
                </p>
                <h2 id="edit-student-title" className="mt-1 text-xl font-bold text-[#292469]">
                  Edit student details
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Update the student&apos;s class-list information.
                </p>
              </div>
              <button
                type="button"
                onClick={closeEditModal}
                disabled={savingEdit}
                aria-label="Close edit student form"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F3F0FA] text-[#51418D] hover:bg-[#E9E3F5] disabled:opacity-50"
              >
                <X size={19} />
              </button>
            </div>

            {error && (
              <div className="mb-5 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                <AlertCircle size={17} className="mt-0.5 shrink-0" />
                {error}
              </div>
            )}

            <form onSubmit={handleUpdateStudent} className="space-y-5">
              <div>
                <label htmlFor="edit-student-name" className="mb-2 block text-sm font-semibold text-gray-700">
                  Student full name
                </label>
                <input
                  id="edit-student-name"
                  type="text"
                  value={editName}
                  onChange={(event) => setEditName(event.target.value)}
                  required
                  minLength={2}
                  className="w-full rounded-xl border border-gray-200 bg-[#FCFBFE] px-4 py-3 text-sm outline-none focus:border-[#9274D5] focus:ring-2 focus:ring-[#9274D5]/15"
                />
              </div>

              <div>
                <label htmlFor="edit-student-registration-number" className="mb-2 block text-sm font-semibold text-gray-700">
                  Registration number
                </label>
                <input
                  id="edit-student-registration-number"
                  type="text"
                  value={editRegistrationNumber}
                  onChange={(event) => setEditRegistrationNumber(event.target.value.toUpperCase())}
                  required
                  className="w-full rounded-xl border border-gray-200 bg-[#FCFBFE] px-4 py-3 text-sm uppercase outline-none focus:border-[#9274D5] focus:ring-2 focus:ring-[#9274D5]/15"
                />
                <p className="mt-2 text-xs text-gray-500">
                  Registration numbers for students who have already onboarded cannot be changed by a class representative.
                </p>
              </div>

              <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
                <button type="button" onClick={closeEditModal} disabled={savingEdit} className="rounded-xl border border-gray-200 px-5 py-3 text-sm font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-50">
                  Cancel
                </button>
                <button type="submit" disabled={savingEdit} className="flex items-center justify-center gap-2 rounded-xl bg-[#292469] px-6 py-3 text-sm font-semibold text-white shadow-md hover:bg-[#40358B] disabled:cursor-not-allowed disabled:opacity-50">
                  {savingEdit ? <Loader2 size={17} className="animate-spin" /> : <CheckCircle2 size={17} />}
                  {savingEdit ? "Saving changes..." : "Save changes"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {/* REMOVE STUDENT CONFIRMATION */}
      {studentToRemove && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-[#17132F]/60 p-4 backdrop-blur-sm">
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="remove-student-title"
            className="w-full max-w-md rounded-2xl border border-[#E9E3F5] bg-white p-6 shadow-2xl"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-700">
              <Trash2 size={22} />
            </div>
            <h2 id="remove-student-title" className="mt-4 text-lg font-bold text-[#292469]">
              Remove student?
            </h2>
            <p className="mt-2 text-sm leading-6 text-gray-600">
              You are about to remove <strong>{studentToRemove.name}</strong> ({studentToRemove.registrationNumber}) from your class.
            </p>
            <p className="mt-2 text-xs leading-5 text-gray-500">
              This takes effect immediately. If the student has an account, their student profile will be deactivated while their platform account and history are retained. No administrator approval is required.
            </p>
            {error && (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                <AlertCircle size={17} className="mt-0.5 shrink-0" />
                {error}
              </div>
            )}
            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => {
                  if (!deletingStudentId) {
                    setStudentToRemove(null);
                    setError("");
                  }
                }}
                disabled={Boolean(deletingStudentId)}
                className="rounded-xl border border-gray-200 px-5 py-3 text-sm font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleRemoveStudent()}
                disabled={Boolean(deletingStudentId)}
                className="flex items-center justify-center gap-2 rounded-xl bg-rose-600 px-5 py-3 text-sm font-semibold text-white hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {deletingStudentId ? <Loader2 size={17} className="animate-spin" /> : <Trash2 size={17} />}
                {deletingStudentId ? "Removing..." : "Remove student"}
              </button>
            </div>
          </section>
        </div>
      )}

      {/* ADD STUDENT MODAL */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-[#17132F]/60 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeAddModal();
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-student-title"
            className="my-auto w-full max-w-lg rounded-2xl border border-[#E9E3F5] bg-white p-5 shadow-2xl sm:p-7"
          >
            <div className="mb-6 flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#9274D5]">
                  Class management
                </p>

                <h2
                  id="add-student-title"
                  className="mt-1 text-xl font-bold text-[#292469]"
                >
                  Add eligible student
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  Enter the student&apos;s official details.
                </p>
              </div>

              <button
                type="button"
                onClick={closeAddModal}
                disabled={submitting}
                aria-label="Close add student form"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F3F0FA] text-[#51418D] transition hover:bg-[#E9E3F5] disabled:opacity-50"
              >
                <X size={19} />
              </button>
            </div>

            {error && (
              <div className="mb-5 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                <AlertCircle size={17} className="mt-0.5 shrink-0" />
                {error}
              </div>
            )}

            <form
              onSubmit={handleAddStudent}
              className="space-y-5"
            >
              <div>
                <label
                  htmlFor="student-name"
                  className="mb-2 block text-sm font-semibold text-gray-700"
                >
                  Student full name
                </label>

                <input
                  id="student-name"
                  type="text"
                  value={name}
                  onChange={(event) =>
                    setName(event.target.value)
                  }
                  required
                  minLength={2}
                  placeholder="Enter full name"
                  className="w-full rounded-xl border border-gray-200 bg-[#FCFBFE] px-4 py-3 text-sm outline-none transition focus:border-[#9274D5] focus:ring-2 focus:ring-[#9274D5]/15"
                />
              </div>

              <div>
                <label
                  htmlFor="student-registration-number"
                  className="mb-2 block text-sm font-semibold text-gray-700"
                >
                  Registration number
                </label>

                <input
                  id="student-registration-number"
                  type="text"
                  value={registrationNumber}
                  onChange={(event) =>
                    setRegistrationNumber(
                      event.target.value.toUpperCase()
                    )
                  }
                  required
                  placeholder="e.g. EEE/001/2026"
                  className="w-full rounded-xl border border-gray-200 bg-[#FCFBFE] px-4 py-3 text-sm uppercase outline-none transition focus:border-[#9274D5] focus:ring-2 focus:ring-[#9274D5]/15"
                />
              </div>

              <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={closeAddModal}
                  disabled={submitting}
                  className="rounded-xl border border-gray-200 px-5 py-3 text-sm font-semibold text-gray-600 transition hover:bg-gray-50 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={submitting || !classData}
                  className="flex items-center justify-center gap-2 rounded-xl bg-[#292469] px-6 py-3 text-sm font-semibold text-white shadow-md transition hover:bg-[#40358B] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {submitting ? (
                    <>
                      <Loader2
                        size={17}
                        className="animate-spin"
                      />
                      Saving student...
                    </>
                  ) : (
                    <>
                      <UserPlus size={17} />
                      Save student
                    </>
                  )}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </DashboardShell>
  );
}