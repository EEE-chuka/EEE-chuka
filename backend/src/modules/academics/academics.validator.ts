import { z } from "zod";

// =====================================================
// DEPARTMENTS
// =====================================================

export const createDepartmentSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Department name must be at least 2 characters"),

  code: z
    .string()
    .trim()
    .min(2, "Department code must be at least 2 characters")
    .max(20, "Department code must not exceed 20 characters"),
});

export type CreateDepartmentInput = z.infer<
  typeof createDepartmentSchema
>;

// =====================================================
// PROGRAMMES
// =====================================================

export const createProgrammeSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Programme name must be at least 2 characters"),

  code: z
    .string()
    .trim()
    .min(2, "Programme code must be at least 2 characters")
    .max(20, "Programme code must not exceed 20 characters"),

  departmentId: z
    .string()
    .trim()
    .min(1, "Department ID is required"),
});

export type CreateProgrammeInput = z.infer<
  typeof createProgrammeSchema
>;

// =====================================================
// ACADEMIC YEARS
// =====================================================

export const createAcademicYearSchema = z.object({
  name: z
    .string()
    .trim()
    .min(4, "Academic year name is required"),

  startYear: z
    .number()
    .int("Start year must be an integer"),

  endYear: z
    .number()
    .int("End year must be an integer"),
});

export type CreateAcademicYearInput = z.infer<
  typeof createAcademicYearSchema
>;

// =====================================================
// CLASS LISTS
// =====================================================

export const createClassListSchema = z.object({
  programmeId: z
    .string()
    .trim()
    .min(1, "Programme ID is required"),

  academicYearId: z
    .string()
    .trim()
    .min(1, "Academic year ID is required"),

  yearOfStudy: z
    .number()
    .int("Year of study must be an integer")
    .min(1, "Year of study must be at least 1")
    .max(6, "Year of study cannot exceed 6"),

  semester: z
    .number()
    .int("Semester must be an integer")
    .min(1, "Semester must be at least 1")
    .max(2, "Semester cannot exceed 2"),
});

export type CreateClassListInput = z.infer<
  typeof createClassListSchema
>;

// =====================================================
// CLASS LIST PARAMETERS
// =====================================================

export const classListIdParamsSchema = z.object({
  id: z
    .string()
    .trim()
    .min(1, "Class list ID is required"),
});

export type ClassListIdParams = z.infer<
  typeof classListIdParamsSchema
>;

// =====================================================
// ELIGIBLE STUDENT
// =====================================================


// =====================================================
// GENERIC ELIGIBLE STUDENT VALIDATION
// =====================================================


// Normalize column names so variations such as
// "Registration Number", "Reg No", and "registrationNumber"
// can be recognized as the same field.

function normalizeColumnName(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function normalizeStudentRow(value: unknown): unknown {
  if (
    typeof value !== "object" ||
    value === null ||
    Array.isArray(value)
  ) {
    return value;
  }

  const row = value as Record<string, unknown>;

  const normalizedEntries = Object.entries(row).map(
    ([key, fieldValue]) => [
      normalizeColumnName(key),
      fieldValue,
    ] as const
  );

  const normalizedRow = new Map(normalizedEntries);

  function findValue(aliases: string[]): unknown {
    for (const alias of aliases) {
      const value = normalizedRow.get(alias);

      if (value !== undefined && value !== null) {
        return value;
      }
    }

    return undefined;
  }

  return {
    registrationNumber: findValue([
      "registrationnumber",
      "registrationno",
      "regno",
      "regnumber",
      "regnum",
      "studentregistrationnumber",
      "admissionnumber",
      "admissionno",
      "admno",
    ]),

    name: findValue([
      "name",
      "studentname",
      "fullname",
      "names",
      "candidatename",
    ]),
  };
}

// Convert numbers to strings and trim whitespace.
// Missing values remain empty so validation can report them.

const requiredStudentTextSchema = z.preprocess(
  (value) => {
    if (value === undefined || value === null) {
      return "";
    }

    return String(value).trim();
  },
  z.string().min(1, "This field is required")
);

export const eligibleStudentRowSchema = z.preprocess(
  normalizeStudentRow,
  z.object({
    registrationNumber: requiredStudentTextSchema,
    name: z.preprocess(
      (value) => {
        if (value === undefined || value === null) {
          return "";
        }

        return String(value).trim();
      },
      z.string().min(2, "Student name must be at least 2 characters")
    ),
  })
);

export type EligibleStudentRow = z.infer<
  typeof eligibleStudentRowSchema
>;

// =====================================================
// SINGLE ELIGIBLE STUDENT
// =====================================================

export const createEligibleStudentSchema =
  eligibleStudentRowSchema;

export type CreateEligibleStudentInput = z.infer<
  typeof createEligibleStudentSchema
>;

// =====================================================
// BULK ELIGIBLE STUDENT UPLOAD
// =====================================================

function isEmptyRow(row: unknown): boolean {
  if (row === null || row === undefined) {
    return true;
  }

  const values =
    typeof row === "object"
      ? Array.isArray(row)
        ? row
        : Object.values(row)
      : [row];

  return values.every(
    (value) =>
      value === null ||
      value === undefined ||
      String(value).trim() === ""
  );
}

export const eligibleStudentsUploadSchema = z.preprocess(
  (value) => {
    if (!Array.isArray(value)) {
      return value;
    }

    return value.filter((row) => !isEmptyRow(row));
  },
  z
    .array(eligibleStudentRowSchema)
    .min(1, "The uploaded file contains no student records")
);

export type EligibleStudentsUpload = z.infer<
  typeof eligibleStudentsUploadSchema
>;
