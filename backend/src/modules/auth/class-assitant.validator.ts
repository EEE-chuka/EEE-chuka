
import { z } from "zod";

export const assistantDirectoryQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),

  status: z.enum([
    "ACTIVE",
    "REVOKED",
    "ALL",
  ]).default("ALL"),

  page: z.coerce.number().int().min(1).default(1),

  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type AssistantDirectoryQuery = z.infer<
  typeof assistantDirectoryQuerySchema
>;
