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

export const eligibleStudentRowSchema = z.object({
  registrationNumber: z
    .string()
    .trim()
    .min(1, "Registration number is required"),

  name: z
    .string()
    .trim()
    .min(2, "Student name must be at least 2 characters"),
});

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

export const eligibleStudentsUploadSchema = z.array(
  eligibleStudentRowSchema
);

export type EligibleStudentsUpload = z.infer<
  typeof eligibleStudentsUploadSchema
>;