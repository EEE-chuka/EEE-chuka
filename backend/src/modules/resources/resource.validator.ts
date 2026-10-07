import { z } from "zod";

export const createResourceSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Title is required.")
    .max(200, "Title must not exceed 200 characters."),

  description: z
    .string()
    .trim()
    .max(1000, "Description must not exceed 1000 characters.")
    .optional(),

  resourceType: z.enum([
    "NOTES",
    "PAST_PAPER",
    "CAT",
    "ASSIGNMENT",
    "OTHER",
  ]),

  sourceType: z.enum([
    "DIGITAL",
    "IMAGE",
  ]),

  unitId: z.string().min(1, "Unit ID is required."),

  academicYearId: z.string().min(1, "Academic year ID is required."),

  semester: z.coerce
    .number()
    .int()
    .min(1)
    .max(3),
});

export const resourceIdParamsSchema = z.object({
  id: z.string().min(1, "Resource ID is required."),
});
export const updateResourceTextSchema = z.object({
  extractedText: z
    .string()
    .trim()
    .min(1, "Extracted text cannot be empty."),
});