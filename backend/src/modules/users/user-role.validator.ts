
import { z } from "zod";

export const userIdParamsSchema = z.object({
  userId: z.string().min(1, "User ID is required"),
});


export const organizationRoleSchema = z.object({
  role: z.enum([
    "STUDENT",
    "CLASS_REP",
    "CLUB_LEADER",
    "TREASURER",
  ]),

  // Optional: only used when assigning CLASS_REP.
  classListId: z.string().min(1).optional(),
}).superRefine((data, ctx) => {
  if (data.classListId && data.role !== "CLASS_REP") {
    ctx.addIssue({
      code: "custom",
      path: ["classListId"],
      message: "A class can only be assigned when granting CLASS_REP.",
    });
  }
});


export const platformRoleSchema = z.object({
  platformRole: z.enum([
    "USER",
    "ADMIN",
    "SUPER_ADMIN",
  ]),
});

export const organizationRoleParamsSchema = z.object({
  userId: z.string().min(1, "User ID is required"),
  role: z.enum([
    "STUDENT",
    "CLASS_REP",
    "CLUB_LEADER",
    "TREASURER",
  ]),
});

// ==========================================
// USER DIRECTORY QUERY VALIDATION
// ==========================================

export const userDirectoryQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),

  platformRole: z.enum([
    "USER",
    "ADMIN",
    "SUPER_ADMIN",
  ]).optional(),

  organizationRole: z.enum([
    "STUDENT",
    "CLASS_REP",
    "CLUB_LEADER",
    "TREASURER",
  ]).optional(),

  page: z.coerce.number().int().min(1).default(1),

  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type UserDirectoryQuery = z.infer<
  typeof userDirectoryQuerySchema
>;
