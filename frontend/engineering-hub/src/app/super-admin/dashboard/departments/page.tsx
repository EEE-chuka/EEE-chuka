
"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import {
  Building2,
  BookOpen,
  Plus,
  Search,
  RefreshCw,
  X,
  Loader2,
  CheckCircle2,
  AlertCircle,
  GraduationCap,
} from "lucide-react";

import DashboardShell from "@/components/dashboard/dashboard-shell";

type Faculty = {
  id: string;
  name: string;
  code: string;
  programmes?: Programme[];
};

type Programme = {
  id: string;
  name: string;
  code: string;
  facultyId: string;
  faculty?: {
    id: string;
    name: string;
    code: string;
  };
};

type ApiResponse<T> = {
  success: boolean;
  message?: string;
  data?: T;
  error?: {
    message?: string;
  };
};

type ModalType = "faculty" | "programme" | null;

function extractArray<T>(value: unknown): T[] {
  if (Array.isArray(value)) return value as T[];

  if (value && typeof value === "object") {
    const record = value as Record<string, unknown>;

    if (Array.isArray(record.data)) {
      return record.data as T[];
    }

    if (Array.isArray(record.faculties)) {
      return record.faculties as T[];
    }

    if (Array.isArray(record.programmes)) {
      return record.programmes as T[];
    }
  }

  return [];
}

export default function DepartmentsPage() {
  const [faculties, setFaculties] = useState<Faculty[]>([]);
  const [programmes, setProgrammes] = useState<Programme[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [search, setSearch] = useState("");
  const [activeFacultyId, setActiveFacultyId] = useState("ALL");

  const [modal, setModal] = useState<ModalType>(null);

  const [facultyName, setFacultyName] = useState("");
  const [facultyCode, setFacultyCode] = useState("");

  const [programmeName, setProgrammeName] = useState("");
  const [programmeCode, setProgrammeCode] = useState("");
  const [programmeFacultyId, setProgrammeFacultyId] = useState("");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [facultyResponse, programmeResponse] = await Promise.all([
        fetch("/api/academics/faculties", {
          cache: "no-store",
        }),
        fetch("/api/academics/programmes", {
          cache: "no-store",
        }),
      ]);

      const facultyResult: ApiResponse<unknown> =
        await facultyResponse.json();

      const programmeResult: ApiResponse<unknown> =
        await programmeResponse.json();

      if (!facultyResponse.ok || !facultyResult.success) {
        throw new Error(
          facultyResult.error?.message ||
            facultyResult.message ||
            "Unable to load faculties."
        );
      }

      if (!programmeResponse.ok || !programmeResult.success) {
        throw new Error(
          programmeResult.error?.message ||
            programmeResult.message ||
            "Unable to load programmes."
        );
      }

      setFaculties(extractArray<Faculty>(facultyResult.data));
      setProgrammes(extractArray<Programme>(programmeResult.data));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load academic information."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void loadData();
    }, 0);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [loadData]);

  const filteredFaculties = useMemo(() => {
    const query = search.trim().toLowerCase();

    return faculties.filter((faculty) => {
      const matchesSearch =
        !query ||
        faculty.name.toLowerCase().includes(query) ||
        faculty.code.toLowerCase().includes(query);

      const matchesFaculty =
        activeFacultyId === "ALL" ||
        faculty.id === activeFacultyId;

      return matchesSearch && matchesFaculty;
    });
  }, [faculties, search, activeFacultyId]);

  const filteredProgrammes = useMemo(() => {
    const query = search.trim().toLowerCase();

    return programmes.filter((programme) => {
      const matchesSearch =
        !query ||
        programme.name.toLowerCase().includes(query) ||
        programme.code.toLowerCase().includes(query) ||
        programme.faculty?.name?.toLowerCase().includes(query);

      const matchesFaculty =
        activeFacultyId === "ALL" ||
        programme.facultyId === activeFacultyId;

      return matchesSearch && matchesFaculty;
    });
  }, [programmes, search, activeFacultyId]);

  const totalProgrammes = programmes.length;

  function openModal(type: Exclude<ModalType, null>) {
    setError("");
    setSuccess("");
    setModal(type);

    if (type === "programme" && faculties.length > 0) {
      setProgrammeFacultyId(faculties[0].id);
    }
  }

  function closeModal() {
    if (saving) return;

    setModal(null);
    setError("");

    setFacultyName("");
    setFacultyCode("");

    setProgrammeName("");
    setProgrammeCode("");
    setProgrammeFacultyId("");
  }

  async function createFaculty(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const response = await fetch("/api/academics/faculties", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: facultyName.trim(),
          code: facultyCode.trim().toUpperCase(),
        }),
      });

      const result: ApiResponse<Faculty> = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.error?.message ||
            result.message ||
            "Unable to create faculty."
        );
      }

      setModal(null);
      setFacultyName("");
      setFacultyCode("");

      setSuccess("Faculty created successfully.");

      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to create faculty."
      );
    } finally {
      setSaving(false);
    }
  }

  async function createProgramme(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const response = await fetch("/api/academics/programmes", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: programmeName.trim(),
          code: programmeCode.trim().toUpperCase(),
          facultyId: programmeFacultyId,
        }),
      });

      const result: ApiResponse<Programme> = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.error?.message ||
            result.message ||
            "Unable to create programme."
        );
      }

      setModal(null);
      setProgrammeName("");
      setProgrammeCode("");
      setProgrammeFacultyId("");

      setSuccess("Programme created successfully.");

      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to create programme."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <DashboardShell
      role="SUPER_ADMIN"
      title="Faculty & Programmes"
      description="Manage faculties and academic programmes."
      userName="Super Administrator"
    >
      <div className="mx-auto max-w-7xl space-y-6">

        {/* Header */}
        <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#9274D5]">
              Academic administration
            </p>

            <h1 className="mt-1 text-2xl font-bold text-[#292469] sm:text-3xl">
              Faculty & Programme Management
            </h1>

            <p className="mt-2 max-w-2xl text-sm text-gray-500">
              Organize the university&apos;s faculties and the academic programmes
              offered under each faculty.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void loadData()}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#DCD5ED] bg-white px-4 py-3 text-sm font-semibold text-[#51418D] transition hover:bg-[#F7F5FB] disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </section>

        {/* Notifications */}
        {error && (
          <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            <p>{error}</p>
          </div>
        )}

        {success && (
          <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
            <p>{success}</p>
          </div>
        )}

        {/* Statistics */}
        <section className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-[#E9E3F5] bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-gray-500">
                Total faculties
              </p>

              <span className="rounded-xl bg-[#F0ECFA] p-2.5 text-[#51418D]">
                <Building2 size={21} />
              </span>
            </div>

            <p className="mt-4 text-3xl font-bold text-[#292469]">
              {faculties.length}
            </p>

            <p className="mt-1 text-xs text-gray-400">
              Registered faculties
            </p>
          </div>

          <div className="rounded-2xl border border-[#E9E3F5] bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-gray-500">
                Total programmes
              </p>

              <span className="rounded-xl bg-indigo-50 p-2.5 text-indigo-700">
                <BookOpen size={21} />
              </span>
            </div>

            <p className="mt-4 text-3xl font-bold text-[#292469]">
              {totalProgrammes}
            </p>

            <p className="mt-1 text-xs text-gray-400">
              Registered academic programmes
            </p>
          </div>

          <div className="rounded-2xl border border-[#E9E3F5] bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-gray-500">
                Average programmes
              </p>

              <span className="rounded-xl bg-emerald-50 p-2.5 text-emerald-700">
                <GraduationCap size={21} />
              </span>
            </div>

            <p className="mt-4 text-3xl font-bold text-[#292469]">
              {faculties.length
                ? (totalProgrammes / faculties.length).toFixed(1)
                : "0"}
            </p>

            <p className="mt-1 text-xs text-gray-400">
              Programmes per faculty
            </p>
          </div>
        </section>

        {/* Actions */}
        <section className="flex flex-col gap-3 rounded-2xl border border-[#E9E3F5] bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-bold text-[#292469]">
              Academic structure
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              Add a faculty or register a programme under an existing faculty.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => openModal("faculty")}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#DCD5ED] px-4 py-3 text-sm font-semibold text-[#51418D] transition hover:bg-[#F7F5FB]"
            >
              <Plus size={17} />
              Add faculty
            </button>

            <button
              type="button"
              onClick={() => openModal("programme")}
              disabled={faculties.length === 0}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#292469] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#40358B] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Plus size={17} />
              Add programme
            </button>
          </div>
        </section>

        {/* Search and filter */}
        <section className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />

            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search faculties, programme names or codes..."
              className="w-full rounded-xl border border-gray-200 bg-white py-3 pl-10 pr-4 text-sm outline-none transition focus:border-[#9274D5] focus:ring-2 focus:ring-[#9274D5]/15"
            />
          </div>

          <select
            value={activeFacultyId}
            onChange={(event) => setActiveFacultyId(event.target.value)}
            className="rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-[#9274D5]"
          >
            <option value="ALL">All faculties</option>

            {faculties.map((faculty) => (
              <option key={faculty.id} value={faculty.id}>
                {faculty.name}
              </option>
            ))}
          </select>
        </section>

        {/* Faculty directory */}
        <section>
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-[#292469]">
                Faculty directory
              </h2>

              <p className="mt-1 text-sm text-gray-500">
                Faculties and their registered academic programmes.
              </p>
            </div>

            <span className="rounded-lg bg-[#F0ECFA] px-3 py-1.5 text-xs font-semibold text-[#51418D]">
              {filteredFaculties.length} faculties
            </span>
          </div>

          {loading ? (
            <div className="flex items-center justify-center gap-3 rounded-2xl border border-[#E9E3F5] bg-white p-12 text-sm text-gray-500">
              <Loader2 size={20} className="animate-spin" />
              Loading academic structure...
            </div>
          ) : filteredFaculties.length === 0 ? (
            <div className="rounded-2xl border border-[#E9E3F5] bg-white p-12 text-center">
              <Building2
                size={38}
                className="mx-auto text-[#B7ADD3]"
              />

              <p className="mt-3 font-semibold text-[#292469]">
                No faculties found
              </p>

              <p className="mt-1 text-sm text-gray-500">
                Add a faculty or change your search filters.
              </p>
            </div>
          ) : (
            <div className="grid gap-5 lg:grid-cols-2">
              {filteredFaculties.map((faculty) => {
                const facultyProgrammes = filteredProgrammes.filter(
                  (programme) => programme.facultyId === faculty.id
                );

                const actualProgrammeCount = programmes.filter(
                  (programme) => programme.facultyId === faculty.id
                ).length;

                return (
                  <article
                    key={faculty.id}
                    className="overflow-hidden rounded-2xl border border-[#E9E3F5] bg-white shadow-sm transition hover:shadow-md"
                  >
                    <div className="border-b border-[#F0EDF5] bg-gradient-to-r from-[#F8F6FC] to-white p-5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3">
                          <span className="rounded-xl bg-[#F0ECFA] p-3 text-[#51418D]">
                            <Building2 size={23} />
                          </span>

                          <div>
                            <h3 className="font-bold text-[#292469]">
                              {faculty.name}
                            </h3>

                            <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-[#9274D5]">
                              {faculty.code}
                            </p>
                          </div>
                        </div>

                        <span className="shrink-0 rounded-lg bg-[#F0ECFA] px-3 py-1.5 text-xs font-semibold text-[#51418D]">
                          {actualProgrammeCount} programmes
                        </span>
                      </div>
                    </div>

                    <div className="p-5">
                      <div className="mb-3 flex items-center justify-between">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400">
                          Academic programmes
                        </h4>

                        <button
                          type="button"
                          onClick={() => {
                            setProgrammeFacultyId(faculty.id);
                            openModal("programme");
                          }}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#51418D] hover:text-[#292469]"
                        >
                          <Plus size={14} />
                          Add
                        </button>
                      </div>

                      {facultyProgrammes.length === 0 ? (
                        <div className="rounded-xl bg-[#FCFBFE] p-5 text-center">
                          <BookOpen
                            size={25}
                            className="mx-auto text-[#B7ADD3]"
                          />

                          <p className="mt-2 text-sm text-gray-500">
                            No matching programmes.
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {facultyProgrammes.map((programme) => (
                            <div
                              key={programme.id}
                              className="flex items-center justify-between gap-3 rounded-xl border border-[#F0EDF5] p-3"
                            >
                              <div className="flex min-w-0 items-center gap-3">
                                <span className="rounded-lg bg-[#F7F5FB] p-2 text-[#51418D]">
                                  <GraduationCap size={17} />
                                </span>

                                <div className="min-w-0">
                                  <p className="truncate text-sm font-semibold text-gray-700">
                                    {programme.name}
                                  </p>

                                  <p className="mt-0.5 text-xs text-gray-400">
                                    {programme.code}
                                  </p>
                                </div>
                              </div>

                              <span className="shrink-0 rounded-md bg-emerald-50 px-2 py-1 text-[10px] font-semibold text-emerald-700">
                                Registered
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Creation modal */}
      {modal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-[#17132F]/60 p-4 backdrop-blur-sm">
          <section
            role="dialog"
            aria-modal="true"
            className="my-auto w-full max-w-lg rounded-2xl border border-[#E9E3F5] bg-white p-5 shadow-2xl sm:p-7"
          >
            <div className="mb-6 flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#9274D5]">
                  Academic structure
                </p>

                <h2 className="mt-1 text-xl font-bold text-[#292469]">
                  {modal === "faculty"
                    ? "Create faculty"
                    : "Create academic programme"}
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  {modal === "faculty"
                    ? "Register a new faculty."
                    : "Register a programme under an existing faculty."}
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                aria-label="Close modal"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F3F0FA] text-[#51418D] hover:bg-[#E9E3F5] disabled:opacity-50"
              >
                <X size={19} />
              </button>
            </div>

            {modal === "faculty" ? (
              <form onSubmit={createFaculty} className="space-y-5">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-gray-700">
                    Faculty name
                  </label>

                  <input
                    type="text"
                    value={facultyName}
                    onChange={(event) =>
                      setFacultyName(event.target.value)
                    }
                    placeholder="e.g. Faculty of Engineering"
                    required
                    minLength={2}
                    maxLength={100}
                    className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#9274D5]"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-gray-700">
                    Faculty code
                  </label>

                  <input
                    type="text"
                    value={facultyCode}
                    onChange={(event) =>
                      setFacultyCode(event.target.value.toUpperCase())
                    }
                    placeholder="e.g. FOE"
                    required
                    minLength={2}
                    maxLength={20}
                    className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm uppercase outline-none focus:border-[#9274D5]"
                  />

                  <p className="mt-2 text-xs text-gray-400">
                    Faculty codes are stored in uppercase.
                  </p>
                </div>

                <div className="flex flex-col-reverse gap-3 border-t border-[#F0EDF5] pt-5 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={closeModal}
                    disabled={saving}
                    className="rounded-xl border border-gray-200 px-5 py-3 text-sm font-semibold text-gray-600 hover:bg-gray-50"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#292469] px-5 py-3 text-sm font-semibold text-white hover:bg-[#40358B] disabled:opacity-50"
                  >
                    {saving ? (
                      <Loader2 size={17} className="animate-spin" />
                    ) : (
                      <Plus size={17} />
                    )}
                    Create faculty
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={createProgramme} className="space-y-5">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-gray-700">
                    Programme name
                  </label>

                  <input
                    type="text"
                    value={programmeName}
                    onChange={(event) =>
                      setProgrammeName(event.target.value)
                    }
                    placeholder="e.g. Electrical and Electronic Engineering"
                    required
                    minLength={2}
                    maxLength={150}
                    className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#9274D5]"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-gray-700">
                    Programme code
                  </label>

                  <input
                    type="text"
                    value={programmeCode}
                    onChange={(event) =>
                      setProgrammeCode(event.target.value.toUpperCase())
                    }
                    placeholder="e.g. EEE"
                    required
                    minLength={2}
                    maxLength={30}
                    className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm uppercase outline-none focus:border-[#9274D5]"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-gray-700">
                    Faculty
                  </label>

                  <select
                    value={programmeFacultyId}
                    onChange={(event) =>
                      setProgrammeFacultyId(event.target.value)
                    }
                    required
                    className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-[#9274D5]"
                  >
                    <option value="">Select faculty...</option>

                    {faculties.map((faculty) => (
                      <option key={faculty.id} value={faculty.id}>
                        {faculty.name} ({faculty.code})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col-reverse gap-3 border-t border-[#F0EDF5] pt-5 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={closeModal}
                    disabled={saving}
                    className="rounded-xl border border-gray-200 px-5 py-3 text-sm font-semibold text-gray-600 hover:bg-gray-50"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={saving || faculties.length === 0}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#292469] px-5 py-3 text-sm font-semibold text-white hover:bg-[#40358B] disabled:opacity-50"
                  >
                    {saving ? (
                      <Loader2 size={17} className="animate-spin" />
                    ) : (
                      <Plus size={17} />
                    )}
                    Create programme
                  </button>
                </div>
              </form>
            )}
          </section>
        </div>
      )}
    </DashboardShell>
  );
}
