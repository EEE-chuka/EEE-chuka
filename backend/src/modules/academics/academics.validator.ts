

import { z } from "zod";

// =====================================================
// FACULTIES
// =====================================================

export const createFacultySchema = z.object({
  name: z.string().trim().min(2).max(100),
  code: z.string().trim().min(2).max(20),
});

export type CreateFacultyInput = z.infer<
  typeof createFacultySchema
>;

// =====================================================
// PROGRAMMES
// =====================================================

export const createProgrammeSchema = z.object({
  name: z.string().trim().min(2).max(150),
  code: z.string().trim().min(2).max(30),
  facultyId: z.string().trim().min(1, "Faculty is required."),
});

export type CreateProgrammeInput = z.infer<
  typeof createProgrammeSchema
>;

// =====================================================
// ACADEMIC YEARS
// =====================================================

export const createAcademicYearSchema = z
  .object({
    name: z.string().trim().min(4).max(30),
    startYear: z.number().int().min(2000).max(2200),
    endYear: z.number().int().min(2001).max(2201),
  })
  .refine((data) => data.endYear === data.startYear + 1, {
    message: "End year must be exactly one year after start year.",
    path: ["endYear"],
  });

export type CreateAcademicYearInput = z.infer<
  typeof createAcademicYearSchema
>;

// =====================================================
// CLASS REGISTRATION
// =====================================================

export const registerClassSchema = z.object({
  programmeId: z.string().trim().min(1, "Programme is required."),
  yearOfStudy: z.number().int().min(1).max(6),
  semester: z.number().int().min(1).max(2),
});

export type RegisterClassInput = z.infer<
  typeof registerClassSchema
>;

// Compatibility aliases.
export const createClassListSchema = registerClassSchema;
export type CreateClassListInput = RegisterClassInput;

// =====================================================
// ROUTE PARAMETERS
// =====================================================

export const classListIdParamsSchema = z.object({
  id: z.string().trim().min(1, "Class ID is required."),
});

export type ClassListIdParams = z.infer<
  typeof classListIdParamsSchema
>;

export const eligibleStudentIdParamsSchema = z.object({
  id: z.string().trim().min(1, "Eligible student ID is required."),
});

export type EligibleStudentIdParams = z.infer<
  typeof eligibleStudentIdParamsSchema
>;

export const removalRequestIdParamsSchema = z.object({
  id: z.string().trim().min(1, "Removal request ID is required."),
});

export type RemovalRequestIdParams = z.infer<
  typeof removalRequestIdParamsSchema
>;

export const studentProfileIdParamsSchema = z.object({
  id: z.string().trim().min(1, "Student profile ID is required."),
});

export type StudentProfileIdParams = z.infer<
  typeof studentProfileIdParamsSchema
>;

// =====================================================
// ELIGIBLE STUDENT RECORDS
// =====================================================

const studentRecordSchema = z.object({
  registrationNumber: z
    .string()
    .trim()
    .min(1, "Registration number is required.")
    .max(100),

  name: z
    .string()
    .trim()
    .min(2, "Student name must contain at least two characters.")
    .max(150),
});

const registrationNumberHeaders = [
  "registrationnumber",
  "registrationno",
  "regno",
  "regnumber",
  "regnum",
  "studentregistrationnumber",
  "admissionnumber",
  "admissionno",
  "admno",
];

const studentNameHeaders = [
  "name",
  "studentname",
  "fullname",
  "names",
  "candidatename",
];

function normalizeHeader(header: string): string {
  return header.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function findHeaderValue(
  row: Record<string, unknown>,
  aliases: string[]
): unknown {
  const normalizedRow = Object.fromEntries(
    Object.entries(row).map(([key, value]) => [
      normalizeHeader(key.trim()),
      value,
    ])
  );

  for (const alias of aliases) {
    const value = normalizedRow[alias];

    if (
      value !== undefined &&
      value !== null &&
      String(value).trim() !== ""
    ) {
      return value;
    }
  }

  return undefined;
}

export const eligibleStudentRowSchema = z.preprocess(
  (value) => {
    if (
      typeof value !== "object" ||
      value === null ||
      Array.isArray(value)
    ) {
      return value;
    }

    const row = value as Record<string, unknown>;

    return {
      registrationNumber: findHeaderValue(
        row,
        registrationNumberHeaders
      ),
      name: findHeaderValue(row, studentNameHeaders),
    };
  },
  studentRecordSchema
);

export type EligibleStudentRow = z.infer<
  typeof eligibleStudentRowSchema
>;

// Compatibility aliases used by existing code.
export const createEligibleStudentSchema =
  eligibleStudentRowSchema;

export type CreateEligibleStudentInput = EligibleStudentRow;

// =====================================================
// UPDATE ELIGIBLE STUDENT
// =====================================================

// At least one field must be supplied.
// Registration numbers are normalized in the service.
export const updateEligibleStudentSchema = z
  .object({
    registrationNumber: z
      .string()
      .trim()
      .min(1, "Registration number cannot be empty.")
      .max(100)
      .optional(),

    name: z
      .string()
      .trim()
      .min(2, "Student name must contain at least two characters.")
      .max(150)
      .optional(),
  })
  .strict()
  .refine(
    (data) =>
      data.name !== undefined ||
      data.registrationNumber !== undefined,
    {
      message: "Provide a name, registration number, or both.",
    }
  );

export type UpdateEligibleStudentInput = z.infer<
  typeof updateEligibleStudentSchema
>;

// =====================================================
// REQUEST ELIGIBILITY REMOVAL
// =====================================================

export const requestEligibilityRemovalSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(3, "Please provide a reason of at least 3 characters.")
    .max(500)
    .optional(),
});

export type RequestEligibilityRemovalInput = z.infer<
  typeof requestEligibilityRemovalSchema
>;

// =====================================================
// REVIEW ELIGIBILITY REMOVAL REQUEST
// =====================================================

export const reviewEligibilityRemovalSchema = z.object({
  decision: z.enum(["APPROVE", "REJECT"]),

  reviewNote: z
    .string()
    .trim()
    .min(3, "Review note must contain at least 3 characters.")
    .max(500)
    .optional(),
});

export type ReviewEligibilityRemovalInput = z.infer<
  typeof reviewEligibilityRemovalSchema
>;

// =====================================================
// STUDENT ACCOUNT STATUS
// =====================================================

export const updateStudentStatusSchema = z.object({
  status: z.enum([
    "ACTIVE",
    "INACTIVE",
    "SUSPENDED",
    "GRADUATED",
  ]),
});

export type UpdateStudentStatusInput = z.infer<
  typeof updateStudentStatusSchema
>;

// =====================================================
// BULK ELIGIBLE STUDENT UPLOAD
// =====================================================

export const eligibleStudentsUploadSchema = z
  .array(eligibleStudentRowSchema)
  .min(1, "The uploaded file must contain at least one student.");

export type EligibleStudentsUpload = z.infer<
  typeof eligibleStudentsUploadSchema
>;
