"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/features/auth/auth-context";
import {
  addEligibleStudent,
  getMyClass,
  removeEligibleStudent,
  updateEligibleStudent,
  uploadClassList,
} from "@/features/class-rep/api";
import type { ClassList, EligibleStudent } from "@/features/class-rep/types";

export default function ClassRepClassListPage() {
  const router = useRouter();
  const { user, loading: authLoading, isAuthenticated } = useAuth();

  const hasAccess =
    user?.organizationRoles?.includes("CLASS_REP") ||
    user?.platformRole === "SUPER_ADMIN";

  const [classList, setClassList] = useState<ClassList | null>(null);
  const [students, setStudents] = useState<EligibleStudent[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);

  const [search, setSearch] = useState("");
  const [showAddForm, setShowAddForm] = useState(false);
  const [studentName, setStudentName] = useState("");
  const [registrationNumber, setRegistrationNumber] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const [addingStudent, setAddingStudent] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  // Edit student
  const [editingStudent, setEditingStudent] = useState<EligibleStudent | null>(
    null,
  );
  const [editName, setEditName] = useState("");
  const [editRegistrationNumber, setEditRegistrationNumber] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  // Remove student
  const [removalTarget, setRemovalTarget] = useState<EligibleStudent | null>(
    null,
  );
  const [removalReason, setRemovalReason] = useState("");
  const [removingStudent, setRemovingStudent] = useState(false);

  // Students whose removal requests are awaiting review during this session
  const [pendingRemovalIds, setPendingRemovalIds] = useState<string[]>([]);

  const loadClass = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const assignedClass = await getMyClass();

      if (!assignedClass) {
        setClassList(null);
        setStudents([]);
        router.replace("/academics/class-register");
        return;
      }

      setClassList(assignedClass);
      setStudents(assignedClass.eligibleStudents ?? []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load the class register.",
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    if (authLoading) return;

    if (!isAuthenticated || !user) {
      router.replace("/auth/student/login");
      return;
    }

    if (!hasAccess) {
      router.replace("/academics");
      return;
    }

    const timeoutId = setTimeout(() => {
      void loadClass();
    }, 0);

    return () => clearTimeout(timeoutId);
  }, [
    authLoading,
    isAuthenticated,
    user,
    hasAccess,
    loadClass,
    refreshKey,
    router,
  ]);

  const filteredStudents = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return students;

    return students.filter(
      (student) =>
        student.name.toLowerCase().includes(query) ||
        student.registrationNumber.toLowerCase().includes(query),
    );
  }, [students, search]);

  async function handleAddStudent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!classList) {
      setError("Your assigned class is not available.");
      return;
    }

    const name = studentName.trim();
    const regNumber = registrationNumber.trim();

    if (!name || !regNumber) {
      setError("Enter the student's name and registration number.");
      return;
    }

    try {
      setAddingStudent(true);
      setError(null);
      setMessage(null);

      const newStudent = await addEligibleStudent(
        classList.id,
        name,
        regNumber,
      );

      setStudents((current) => {
        const exists = current.some((student) => student.id === newStudent.id);

        return exists ? current : [...current, newStudent];
      });

      setStudentName("");
      setRegistrationNumber("");
      setShowAddForm(false);
      setMessage(`${name} was added to the class register.`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to add this student.",
      );
    } finally {
      setAddingStudent(false);
    }
  }

  function handleStartEdit(student: EligibleStudent) {
    setEditingStudent(student);
    setEditName(student.name);
    setEditRegistrationNumber(student.registrationNumber);

    // Close any removal dialog and clear previous feedback.
    setRemovalTarget(null);
    setRemovalReason("");
    setError(null);
    setMessage(null);
  }

  function handleStartRemoval(student: EligibleStudent) {
    setRemovalTarget(student);
    setRemovalReason("");

    // Only one dialog should be open at a time.
    setEditingStudent(null);
    setError(null);
    setMessage(null);
  }

  async function handleSaveEdit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!editingStudent) return;

    const name = editName.trim();
    const regNumber = editRegistrationNumber.trim();

    if (!name || !regNumber) {
      setError("Enter the student's name and registration number.");
      return;
    }

    const updates: { name?: string; registrationNumber?: string } = {};

    if (name !== editingStudent.name) {
      updates.name = name;
    }

    if (regNumber !== editingStudent.registrationNumber) {
      updates.registrationNumber = regNumber;
    }

    if (Object.keys(updates).length === 0) {
      setEditingStudent(null);
      setMessage("No changes were made to the student's details.");
      return;
    }

    try {
      setSavingEdit(true);
      setError(null);
      setMessage(null);

      const updatedStudent = await updateEligibleStudent(
        editingStudent.id,
        updates,
      );

      setStudents((current) =>
        current.map((student) =>
          student.id === updatedStudent.id ? updatedStudent : student,
        ),
      );

      setEditingStudent(null);
      setMessage(`${updatedStudent.name} was updated successfully.`);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update the student's details.",
      );
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleConfirmRemoval() {
    if (!removalTarget) return;

    const student = removalTarget;

    try {
      setRemovingStudent(true);
      setError(null);
      setMessage(null);

      const result = await removeEligibleStudent(student.id, removalReason);

      if (result.action === "DELETED") {
        setStudents((current) =>
          current.filter((item) => item.id !== student.id),
        );

        setPendingRemovalIds((current) =>
          current.filter((id) => id !== student.id),
        );

        setMessage(`${student.name} was removed from the class register.`);
      } else if (result.action === "REQUESTED") {
        // Keep this student in the register until an administrator reviews
        // the request. A request is not the same as a completed deletion.
        setPendingRemovalIds((current) =>
          current.includes(student.id) ? current : [...current, student.id],
        );

        setMessage(
          `A removal request for ${student.name} was submitted. ` +
            "The student remains in the register until an administrator reviews it.",
        );
      }

      setRemovalTarget(null);
      setRemovalReason("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to process the removal request.",
      );
    } finally {
      setRemovingStudent(false);
    }
  }

  async function handleUpload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!classList || !selectedFile) {
      setError("Choose a CSV or Excel file before uploading.");
      return;
    }

    const allowedExtensions = [".csv", ".xlsx"];
    const lowerName = selectedFile.name.toLowerCase();
    const hasValidExtension = allowedExtensions.some((extension) =>
      lowerName.endsWith(extension),
    );

    if (!hasValidExtension) {
      setError("Choose a .csv or .xlsx file.");
      return;
    }

    if (selectedFile.size > 5 * 1024 * 1024) {
      setError("The file must not exceed 5 MB.");
      return;
    }

    try {
      setUploading(true);
      setError(null);
      setMessage(null);

      await uploadClassList(classList.id, selectedFile);

      setSelectedFile(null);
      setMessage(
        "The class list was uploaded. Refresh the register to see the latest students.",
      );

      setRefreshKey((current) => current + 1);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to upload the class list.",
      );
    } finally {
      setUploading(false);
    }
  }

  if (authLoading || loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <div className="text-center">
          <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-indigo-100 border-t-[#29258F]" />
          <p className="mt-4 text-sm text-slate-500">
            Loading your class register...
          </p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !hasAccess || !classList) {
    return null;
  }

  return (
    <main className="space-y-7">
      <section className="overflow-hidden rounded-2xl bg-gradient-to-br from-[#29258F] via-[#4544B6] to-[#6C7EEA] p-6 text-white shadow-sm sm:p-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-200">
              Class administration
            </p>

            <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
              Class List
            </h1>

            <p className="mt-3 max-w-2xl text-sm leading-6 text-indigo-100">
              Manage the eligible students registered under your assigned class.
              Add students individually or upload a prepared class list.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setShowAddForm((current) => !current);
              setError(null);
              setMessage(null);
            }}
            className="shrink-0 rounded-xl bg-white px-5 py-3 text-sm font-bold text-[#29258F] transition hover:bg-indigo-50"
          >
            {showAddForm ? "Close form" : "+ Add student"}
          </button>
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className="flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          <p>{error}</p>
          <button
            type="button"
            onClick={() => setError(null)}
            aria-label="Dismiss error"
            className="font-bold"
          >
            ×
          </button>
        </div>
      )}

      {message && (
        <div
          role="status"
          className="flex items-start justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700"
        >
          <p>{message}</p>
          <button
            type="button"
            onClick={() => setMessage(null)}
            aria-label="Dismiss message"
            className="font-bold"
          >
            ×
          </button>
        </div>
      )}

      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-medium text-slate-500">
            Eligible students
          </p>
          <p className="mt-3 text-3xl font-bold text-[#29258F]">
            {students.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Students in the loaded register
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-medium text-slate-500">Search results</p>
          <p className="mt-3 text-3xl font-bold text-[#0EA5A8]">
            {filteredStudents.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">Matching students</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-medium text-slate-500">Programme</p>
          <p className="mt-3 text-lg font-bold text-slate-800">
            {classList.programme?.code ||
              classList.programme?.name ||
              "Not available"}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {classList.yearOfStudy
              ? `Year ${classList.yearOfStudy}`
              : "Year not available"}
            {classList.semester ? ` · Semester ${classList.semester}` : ""}
          </p>
        </div>
      </section>

      {showAddForm && (
        <section className="rounded-2xl border border-indigo-100 bg-white p-6 shadow-sm sm:p-7">
          <h2 className="text-xl font-bold text-[#172033]">
            Register an individual student
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Use the student&rsquo;s official name and registration number.
          </p>

          <form
            onSubmit={(event) => void handleAddStudent(event)}
            className="mt-6"
          >
            <div className="grid gap-5 sm:grid-cols-2">
              <label className="block text-sm font-semibold text-slate-700">
                Student name
                <input
                  required
                  value={studentName}
                  onChange={(event) => setStudentName(event.target.value)}
                  placeholder="e.g. Jane Wanjiku"
                  className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 font-normal outline-none transition focus:border-[#29258F] focus:ring-4 focus:ring-indigo-100"
                />
              </label>

              <label className="block text-sm font-semibold text-slate-700">
                Registration number
                <input
                  required
                  value={registrationNumber}
                  onChange={(event) =>
                    setRegistrationNumber(event.target.value)
                  }
                  placeholder="e.g. EEE/001/24"
                  className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 font-normal outline-none transition focus:border-[#29258F] focus:ring-4 focus:ring-indigo-100"
                />
              </label>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={addingStudent}
                className="rounded-xl bg-[#29258F] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#201d72] disabled:opacity-60"
              >
                {addingStudent ? "Adding student..." : "Register student"}
              </button>

              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                disabled={addingStudent}
                className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7">
        <div>
          <h2 className="text-lg font-bold text-[#172033]">
            Import a class list
          </h2>
          <p className="mt-1 text-sm leading-6 text-slate-500">
            Upload a CSV or Excel spreadsheet. The file must contain the columns{" "}
            <span className="font-semibold">registrationNumber</span> and{" "}
            <span className="font-semibold">name</span>, and must not exceed 5
            MB.
          </p>
        </div>

        <form
          onSubmit={(event) => void handleUpload(event)}
          className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-end"
        >
          <label className="block flex-1 text-sm font-semibold text-slate-700">
            Class list file
            <input
              type="file"
              accept=".csv,.xlsx"
              onChange={(event) =>
                setSelectedFile(event.target.files?.[0] ?? null)
              }
              className="mt-2 block w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm font-normal file:mr-4 file:rounded-lg file:border-0 file:bg-indigo-50 file:px-3 file:py-2 file:font-semibold file:text-[#29258F]"
            />
          </label>

          <button
            type="submit"
            disabled={uploading || !selectedFile}
            className="rounded-xl bg-[#29258F] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#201d72] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {uploading ? "Uploading..." : "Upload class list"}
          </button>
        </form>

        {selectedFile && (
          <p className="mt-3 text-xs text-slate-500">
            Selected: {selectedFile.name} ·{" "}
            {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
          </p>
        )}
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div>
            <h2 className="text-lg font-bold text-[#172033]">
              Eligible student register
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Search and review the students returned for your assigned class.
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search name or registration..."
              aria-label="Search students"
              className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-[#29258F] focus:ring-4 focus:ring-indigo-100 sm:w-64"
            />

            <button
              type="button"
              onClick={() => setRefreshKey((current) => current + 1)}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Refresh
            </button>
          </div>
        </div>

        {students.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-2xl font-bold text-[#29258F]">
              +
            </div>
            <h3 className="mt-4 font-bold text-slate-800">
              No eligible students found
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
              Add a student individually or upload your class list to populate
              the register.
            </p>
          </div>
        ) : filteredStudents.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <h3 className="font-semibold text-slate-800">
              No matching students
            </h3>
            <p className="mt-2 text-sm text-slate-500">
              Try a different name or registration number.
            </p>
          </div>
        ) : (
          <>
            <div className="divide-y divide-slate-100 md:hidden">
              {filteredStudents.map((student, index) => (
                <article
                  key={student.id}
                  className="flex flex-col gap-3 p-5 sm:flex-row sm:items-start"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-sm font-bold text-[#29258F]">
                    {index + 1}
                  </div>
                  <div className="min-w-0">
                    <h3 className="break-words font-semibold text-slate-800">
                      {student.name}
                    </h3>
                    <p className="mt-1 break-all text-sm text-slate-500">
                      {student.registrationNumber}
                    </p>
                  </div>
                  {pendingRemovalIds.includes(student.id) && (
                    <span className="mt-2 inline-flex rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800">
                      Removal pending review
                    </span>
                  )}

                  <div className="flex flex-wrap gap-2 sm:ml-auto sm:shrink-0 sm:flex-col">
                    <button
                      type="button"
                      onClick={() => handleStartEdit(student)}
                      disabled={pendingRemovalIds.includes(student.id)}
                      className="rounded-lg border border-indigo-200 px-3 py-2 text-xs font-semibold text-[#29258F] transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Edit
                    </button>

                    <button
                      type="button"
                      onClick={() => handleStartRemoval(student)}
                      disabled={
                        removingStudent ||
                        pendingRemovalIds.includes(student.id)
                      }
                      className="rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {pendingRemovalIds.includes(student.id)
                        ? "Pending"
                        : "Remove"}
                    </button>
                  </div>
                </article>
              ))}
            </div>

            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="w-20 px-6 py-4 font-semibold">No.</th>
                    <th className="px-6 py-4 font-semibold">Student name</th>
                    <th className="px-6 py-4 font-semibold">
                      Registration number
                    </th>
                    <th className="px-6 py-4 font-semibold">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {filteredStudents.map((student, index) => (
                    <tr
                      key={student.id}
                      className="transition hover:bg-slate-50/70"
                    >
                      <td className="px-6 py-4 text-slate-500">{index + 1}</td>
                      <td className="px-6 py-4 font-medium text-slate-800">
                        {student.name}
                      </td>
                      <td className="px-6 py-4 text-slate-600">
                        {student.registrationNumber}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => handleStartEdit(student)}
                            disabled={pendingRemovalIds.includes(student.id)}
                            className="rounded-lg border border-indigo-200 px-3 py-2 text-xs font-semibold text-[#29258F] transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleStartRemoval(student)}
                            disabled={
                              removingStudent ||
                              pendingRemovalIds.includes(student.id)
                            }
                            className="rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {pendingRemovalIds.includes(student.id)
                              ? "Pending"
                              : "Remove"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        <div className="border-t border-slate-100 bg-slate-50/70 px-5 py-4 text-xs leading-5 text-slate-500 sm:px-6">
          Showing {filteredStudents.length} of {students.length} eligible
          students.
        </div>
      </section>
      {/* Edit student dialog */}
      {editingStudent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          role="presentation"
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-student-title"
            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl sm:p-7"
          >
            <h2
              id="edit-student-title"
              className="text-xl font-bold text-[#172033]"
            >
              Edit student details
            </h2>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              Update the student&apos;s name or registration number. The server
              may restrict registration-number changes for students who have
              already onboarded.
            </p>

            <form
              onSubmit={(event) => void handleSaveEdit(event)}
              className="mt-6 space-y-5"
            >
              <label className="block text-sm font-semibold text-slate-700">
                Student name
                <input
                  required
                  autoFocus
                  value={editName}
                  onChange={(event) => setEditName(event.target.value)}
                  className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 font-normal outline-none transition focus:border-[#29258F] focus:ring-4 focus:ring-indigo-100"
                />
              </label>

              <label className="block text-sm font-semibold text-slate-700">
                Registration number
                <input
                  required
                  value={editRegistrationNumber}
                  onChange={(event) =>
                    setEditRegistrationNumber(event.target.value)
                  }
                  className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 font-normal outline-none transition focus:border-[#29258F] focus:ring-4 focus:ring-indigo-100"
                />
              </label>

              <div className="flex flex-wrap justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingStudent(null)}
                  disabled={savingEdit}
                  className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={savingEdit}
                  className="rounded-xl bg-[#29258F] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#201d72] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {savingEdit ? "Saving changes..." : "Save changes"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {/* Remove student confirmation dialog */}
      {removalTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          role="presentation"
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="remove-student-title"
            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl sm:p-7"
          >
            <h2
              id="remove-student-title"
              className="text-xl font-bold text-slate-900"
            >
              Remove student?
            </h2>

            <div className="mt-4 rounded-xl bg-slate-50 p-4">
              <p className="font-semibold text-slate-800">
                {removalTarget.name}
              </p>
              <p className="mt-1 break-all text-sm text-slate-500">
                {removalTarget.registrationNumber}
              </p>
            </div>

            <p className="mt-4 text-sm leading-6 text-slate-600">
              The outcome depends on the student&apos;s onboarding status. A
              student who has not onboarded may be removed immediately.
              Otherwise, a removal request is sent to an administrator for
              review, and the student remains in the register until the request
              is decided.
            </p>

            <form
              onSubmit={(event) => {
                event.preventDefault();
                void handleConfirmRemoval();
              }}
              className="mt-5 space-y-5"
            >
              <label className="block text-sm font-semibold text-slate-700">
                Reason for removal
                <span className="ml-2 font-normal text-slate-400">
                  (optional)
                </span>
                <textarea
                  rows={3}
                  value={removalReason}
                  onChange={(event) => setRemovalReason(event.target.value)}
                  placeholder="Explain why this student should be removed..."
                  className="mt-2 w-full resize-y rounded-xl border border-slate-200 px-4 py-3 font-normal outline-none transition focus:border-[#29258F] focus:ring-4 focus:ring-indigo-100"
                />
              </label>

              <div className="flex flex-wrap justify-end gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setRemovalTarget(null);
                    setRemovalReason("");
                  }}
                  disabled={removingStudent}
                  className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={removingStudent}
                  className="rounded-xl bg-red-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {removingStudent ? "Processing..." : "Confirm removal"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}
