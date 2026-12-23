"use client";

interface AcademicProfileCardProps {
  studentName: string;
  programmeName?: string | null;
  programmeCode?: string | null;
  academicYear?: string | null;
  yearOfStudy?: number | null;
  semester?: number | null;
}

export default function AcademicProfileCard({
  studentName,
  programmeName,
  programmeCode,
  academicYear,
  yearOfStudy,
  semester,
}: AcademicProfileCardProps) {
  const initials = studentName
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");

  const details = [
    {
      label: "Year of study",
      value: yearOfStudy ? `Year ${yearOfStudy}` : null,
    },
    {
      label: "Semester",
      value: semester ? `Semester ${semester}` : null,
    },
    {
      label: "Academic year",
      value: academicYear || null,
    },
  ].filter((detail) => detail.value);

  return (
    <section
      aria-label="Academic profile"
      className="relative overflow-hidden rounded-2xl border border-[#E3E2FA] border-l-4 border-l-[#6C7EEA] bg-gradient-to-br from-white via-[#F8F7FF] to-[#EAE8FF] p-4 shadow-sm shadow-[#29258F]/5 sm:p-5"
    >
      <div className="flex items-start gap-3 sm:gap-4">
        <div
          aria-hidden="true"
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-white/80 bg-white/80 text-base font-bold text-[#29258F] shadow-sm sm:h-14 sm:w-14 sm:text-lg"
        >
          {initials || "S"}
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#6C7EEA]">
            Academic profile
          </p>

          <h2 className="mt-1 break-words text-lg font-bold leading-snug text-[#172033] sm:text-xl">
            {studentName}
          </h2>

          {programmeName && (
            <p className="mt-1 text-sm leading-5 text-slate-600">
              {programmeName}
            </p>
          )}

          {programmeCode && (
            <span className="mt-2 inline-flex rounded-md bg-[#F0F0FF] px-2 py-1 text-xs font-semibold text-[#514BC1]">
              {programmeCode}
            </span>
          )}
        </div>
      </div>

      {details.length > 0 && (
        <div className="mt-4 grid grid-cols-1 gap-2 border-t border-[#DCD9F7] pt-3 sm:grid-cols-3 sm:gap-3">
          {details.map((detail) => (
            <div
              key={detail.label}
              className="flex items-center justify-between gap-3 rounded-lg border border-white/70 bg-white/60 px-3 py-2 sm:block sm:border-transparent sm:bg-transparent sm:px-0 sm:py-1"
            >
              <p className="text-xs text-slate-500">{detail.label}</p>
              <p className="text-sm font-semibold text-[#29258F] sm:mt-1">
                {detail.value}
              </p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
