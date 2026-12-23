
"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Check,
  ChevronDown,
  Loader2,
  Moon,
  Sun,
} from "lucide-react";

type Programme = {
  id: string;
  name: string;
  code: string;
  department?: {
    name: string;
    code: string;
  };
};

export default function RegisterClassPage() {

  const router = useRouter();
  const [programmes, setProgrammes] = useState<Programme[]>([]);
  const [programmeId, setProgrammeId] = useState("");
  const [yearOfStudy, setYearOfStudy] = useState("");
  const [semester, setSemester] = useState("");

  const [loadingProgrammes, setLoadingProgrammes] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [darkMode, setDarkMode] = useState(false);

  const [programmeError, setProgrammeError] = useState("");
  const [yearError, setYearError] = useState("");
  const [semesterError, setSemesterError] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    async function fetchProgrammes() {
      try {
        const response = await fetch("/api/academics/programmes");
        const result = await response.json();

        if (!response.ok) {
          throw new Error(
            result.message || "Unable to load programmes."
          );
        }

        setProgrammes(result.data ?? []);
      } catch (error) {
        setErrorMessage(
          error instanceof Error
            ? error.message
            : "Unable to load programmes."
        );
      } finally {
        setLoadingProgrammes(false);
      }
    }

    fetchProgrammes();
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setErrorMessage("");
    setSuccessMessage("");
    setProgrammeError("");
    setYearError("");
    setSemesterError("");

    let valid = true;

    if (!programmeId) {
      setProgrammeError("Please select your programme.");
      valid = false;
    }

    if (!yearOfStudy) {
      setYearError("Please select your year of study.");
      valid = false;
    }

    if (!semester) {
      setSemesterError("Please select your semester.");
      valid = false;
    }

    if (!valid) return;

    setSubmitting(true);

    try {
      const response = await fetch(
        "/api/academics/class-lists/register",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            programmeId,
            yearOfStudy: Number(yearOfStudy),
            semester: Number(semester),
          }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Unable to register your class."
        );
      }

     router.replace("/class-rep/dashboard");
router.refresh();
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  const selectedProgramme = programmes.find(
    (programme) => programme.id === programmeId
  );

  const inputBase =
    "h-11 sm:h-[58px] w-full rounded-xl sm:rounded-2xl border px-3 sm:px-4 text-[13px] sm:text-[15px] outline-none transition-all duration-200 focus:ring-2 focus:ring-[#7650d9]/20 disabled:cursor-not-allowed disabled:opacity-60";

  const inputNormal = darkMode
    ? "border-white/20 bg-white/[0.04] text-white focus:border-[#9875ff]"
    : "border-[#aaa4b4] bg-transparent text-[#171323] focus:border-[#7650d9]";

  const labelStyle =
    "mb-1.5 sm:mb-2 block text-xs sm:text-sm font-medium";

  return (
    <main
      className={`relative flex min-h-[100dvh] w-full items-center justify-center overflow-x-hidden px-4 py-5 transition-colors duration-300 sm:px-8 sm:py-12 ${
        darkMode
          ? "bg-[#101426] text-white"
          : "bg-[#f5f3ff] text-[#171323]"
      }`}
    >
      {/* Background decorations */}
      <div className="pointer-events-none absolute -left-32 -top-32 h-80 w-80 rounded-full border border-[#7650d9]/15" />
      <div className="pointer-events-none absolute -left-20 -top-20 h-56 w-56 rounded-full border border-[#7650d9]/15" />
      <div className="pointer-events-none absolute -bottom-32 -right-32 h-96 w-96 rounded-full border border-[#7650d9]/15" />

      {/* Theme toggle */}
      <button
        type="button"
        onClick={() => setDarkMode(!darkMode)}
        aria-label="Toggle theme"
        className={`absolute right-4 top-4 z-20 flex h-9 w-9 items-center justify-center rounded-full border transition sm:right-6 sm:top-6 sm:h-11 sm:w-11 ${
          darkMode
            ? "border-white/15 bg-white/10 hover:bg-white/20"
            : "border-[#d9d2e8] bg-white/70 hover:bg-white"
        }`}
      >
        {darkMode ? <Sun size={17} /> : <Moon size={17} />}
      </button>

      {/* Main content */}
      <section className="relative z-10 my-auto w-full max-w-[900px]">
        {/* Heading */}
        <header className="mb-6 text-center sm:mb-12">
          <h1 className="text-[30px] font-extrabold leading-tight tracking-tight sm:text-5xl md:text-6xl">
            Register Your{" "}
            <span className="bg-gradient-to-r from-[#7650d9] to-[#4f63e8] bg-clip-text text-transparent">
              Class
            </span>
          </h1>

          <p
            className={`mt-2 text-xs sm:mt-4 sm:text-base ${
              darkMode ? "text-gray-400" : "text-[#777181]"
            }`}
          >
            Set up your class on the Engineering Hub
          </p>
        </header>

        {/* Registration form */}
        <form onSubmit={handleSubmit} noValidate>
          <div className="grid grid-cols-2 gap-x-3 gap-y-4 sm:gap-x-8 sm:gap-y-8">

            {/* Programme */}
            <div className="col-span-2">
              <label className={labelStyle}>
                Programme
              </label>

              <div className="relative">
                <select
                  value={programmeId}
                  onChange={(event) => {
                    setProgrammeId(event.target.value);
                    setProgrammeError("");
                    setErrorMessage("");
                    setSuccessMessage("");
                  }}
                  disabled={loadingProgrammes || submitting}
                  className={`${inputBase} appearance-none pr-10 ${
                    programmeError
                      ? "border-red-500 focus:border-red-500"
                      : programmeId
                        ? "border-emerald-500"
                        : inputNormal
                  }`}
                >
                  <option value="" disabled>
                    {loadingProgrammes
                      ? "Loading programmes..."
                      : "Select your programme"}
                  </option>

                  {programmes.map((programme) => (
                    <option
                      key={programme.id}
                      value={programme.id}
                      className="bg-white text-black"
                    >
                      {programme.name} ({programme.code})
                    </option>
                  ))}
                </select>

                <div className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2">
                  {loadingProgrammes ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <ChevronDown size={17} />
                  )}
                </div>

                {programmeId && !programmeError && (
                  <Check
                    size={16}
                    className="absolute right-9 top-1/2 -translate-y-1/2 text-emerald-500"
                  />
                )}
              </div>

              {programmeError && (
                <p className="mt-1.5 text-[11px] text-red-500 sm:text-xs">
                  {programmeError}
                </p>
              )}

              {selectedProgramme?.department && (
                <p
                  className={`mt-1.5 text-[10px] sm:text-xs ${
                    darkMode ? "text-gray-400" : "text-gray-500"
                  }`}
                >
                  Department: {selectedProgramme.department.name}
                </p>
              )}
            </div>

            {/* Year of Study */}
            <div>
              <label className={labelStyle}>
                Year of Study
              </label>

              <div className="relative">
                <select
                  value={yearOfStudy}
                  onChange={(event) => {
                    setYearOfStudy(event.target.value);
                    setYearError("");
                    setErrorMessage("");
                    setSuccessMessage("");
                  }}
                  disabled={submitting}
                  className={`${inputBase} appearance-none pr-8 ${
                    yearError
                      ? "border-red-500"
                      : yearOfStudy
                        ? "border-emerald-500"
                        : inputNormal
                  }`}
                >
                  <option value="" disabled>
                    Select year
                  </option>

                  {[1, 2, 3, 4, 5, 6].map((year) => (
                    <option
                      key={year}
                      value={year}
                      className="bg-white text-black"
                    >
                      Year {year}
                    </option>
                  ))}
                </select>

                <ChevronDown
                  size={15}
                  className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2"
                />

                {yearOfStudy && !yearError && (
                  <Check
                    size={14}
                    className="absolute right-7 top-1/2 -translate-y-1/2 text-emerald-500"
                  />
                )}
              </div>

              {yearError && (
                <p className="mt-1.5 text-[10px] text-red-500 sm:text-xs">
                  {yearError}
                </p>
              )}
            </div>

            {/* Semester */}
            <div>
              <label className={labelStyle}>
                Semester
              </label>

              <div className="relative">
                <select
                  value={semester}
                  onChange={(event) => {
                    setSemester(event.target.value);
                    setSemesterError("");
                    setErrorMessage("");
                    setSuccessMessage("");
                  }}
                  disabled={submitting}
                  className={`${inputBase} appearance-none pr-8 ${
                    semesterError
                      ? "border-red-500"
                      : semester
                        ? "border-emerald-500"
                        : inputNormal
                  }`}
                >
                  <option value="" disabled>
                    Select semester
                  </option>

                  {[1, 2].map((value) => (
                    <option
                      key={value}
                      value={value}
                      className="bg-white text-black"
                    >
                      Semester {value}
                    </option>
                  ))}
                </select>

                <ChevronDown
                  size={15}
                  className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2"
                />

                {semester && !semesterError && (
                  <Check
                    size={14}
                    className="absolute right-7 top-1/2 -translate-y-1/2 text-emerald-500"
                  />
                )}
              </div>

              {semesterError && (
                <p className="mt-1.5 text-[10px] text-red-500 sm:text-xs">
                  {semesterError}
                </p>
              )}
            </div>
          </div>

          {/* Error message */}
          {errorMessage && (
            <div className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2.5 text-xs text-red-500 sm:mt-7 sm:px-4 sm:py-3 sm:text-sm">
              {errorMessage}
            </div>
          )}

          {/* Success message */}
          {successMessage && (
            <div className="mt-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2.5 text-xs text-emerald-600 sm:mt-7 sm:px-4 sm:py-3 sm:text-sm">
              <div className="flex items-center gap-2">
                <Check size={16} />
                {successMessage}
              </div>
              <p className="mt-1.5 text-[11px] sm:text-xs">
                Your class setup is complete. The Class
                Representative dashboard will be our next step.
              </p>
            </div>
          )}

          {/* Submit button */}
          <button
            type="submit"
            disabled={
              submitting ||
              loadingProgrammes ||
              !!successMessage
            }
            className="mt-5 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#7650d9] to-[#5364e8] px-5 text-sm font-semibold text-white shadow-lg shadow-[#7650d9]/20 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-[#7650d9]/30 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0 sm:mt-9 sm:h-[58px] sm:rounded-2xl sm:text-base"
          >
            {submitting ? (
              <>
                <Loader2 size={17} className="animate-spin" />
                Registering...
              </>
            ) : successMessage ? (
              <>
                Class Registered
                <Check size={17} />
              </>
            ) : (
              <>
                Register Class
                <ArrowRight size={17} />
              </>
            )}
          </button>
        </form>

        {/* Footer */}
        <footer className="mt-7 text-center sm:mt-16">
          <p className="text-xs font-semibold tracking-wide sm:text-sm">
            ENGINEERING HUB
          </p>

          <p
            className={`mt-1 text-[9px] tracking-[0.18em] sm:text-xs sm:tracking-[0.2em] ${
              darkMode ? "text-gray-500" : "text-gray-500"
            }`}
          >
            LEARN • INNOVATE • ENGINEER
          </p>

          <p
            className={`mt-1.5 text-[9px] sm:mt-3 sm:text-xs ${
              darkMode ? "text-gray-500" : "text-gray-400"
            }`}
          >
            CHUKA UNIVERSITY
          </p>
        </footer>
      </section>
    </main>
  );
}
