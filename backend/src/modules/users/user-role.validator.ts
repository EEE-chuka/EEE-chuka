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