
import { z } from "zod";

// ============================================================
// ROUTE PARAMETER VALIDATION
// ============================================================

export const classListIdParamsSchema = z.object({
  classListId: z
    .string()
    .trim()
    .min(1, "Class list ID is required."),
});

export const unitIdParamsSchema = z.object({
  id: z
    .string()
    .trim()
    .min(1, "Unit ID is required."),
});

export const classUnitParamsSchema = z.object({
  classListId: z
    .string()
    .trim()
    .min(1, "Class list ID is required."),
  id: z
    .string()
    .trim()
    .min(1, "Unit ID is required."),
});

// ============================================================
// CREATE UNIT
// ============================================================

export const createUnitSchema = z.object({
  code: z
    .string()
    .trim()
    .min(1, "Unit code is required.")
    .max(30, "Unit code cannot exceed 30 characters.")
    .transform((value) => value.toUpperCase()),

  name: z
    .string()
    .trim()
    .min(2, "Unit name must have at least 2 characters.")
    .max(150, "Unit name cannot exceed 150 characters."),
});

// ============================================================
// UPDATE UNIT
// ============================================================

export const updateUnitSchema = z
  .object({
    code: z
      .string()
      .trim()
      .min(1, "Unit code is required.")
      .max(30, "Unit code cannot exceed 30 characters.")
      .transform((value) => value.toUpperCase())
      .optional(),

    name: z
      .string()
      .trim()
      .min(2, "Unit name must have at least 2 characters.")
      .max(150, "Unit name cannot exceed 150 characters.")
      .optional(),
  })
  .refine(
    (data) =>
      data.code !== undefined || data.name !== undefined,
    {
      message: "Provide at least one field to update.",
    },
  );

// ============================================================
// TYPES
// ============================================================

export type CreateUnitInput = z.infer<
  typeof createUnitSchema
>;

export type UpdateUnitInput = z.infer<
  typeof updateUnitSchema
>;
