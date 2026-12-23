import { z } from "zod";

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must contain at least 2 characters.")
    .max(100, "Name is too long."),

  email: z
    .string()
    .trim()
    .email("Please enter a valid email address.")
    .toLowerCase(),

  password: z
    .string()
    .min(8, "Password must contain at least 8 characters.")
    .max(100, "Password is too long."),
});

export type RegisterFormData = z.infer<typeof registerSchema>;