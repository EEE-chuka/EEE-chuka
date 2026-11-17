import { z } from "zod";

export const studentLoginSchema = z.object({
  registrationNumber: z
    .string()
    .trim()
    .min(1, "Registration number is required")
    .max(50),

  password: z
    .string()
    .min(1, "Password is required")
    .max(100),
});

export type StudentLoginFormData = z.infer<
  typeof studentLoginSchema
>;