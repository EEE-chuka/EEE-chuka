import { z } from "zod";

export const studentOnboardingSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters long")
    .max(100, "Name must not exceed 100 characters"),

  registrationNumber: z
    .string()
    .trim()
    .toUpperCase()
    .regex(
      /^EB24\/\d+\/\d{2}$/,
      "Registration number must follow the format EB24/number/year"
    ),
});
export const studentLoginSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters long")
    .max(100, "Name must not exceed 100 characters"),

  registrationNumber: z
    .string()
    .trim()
    .toUpperCase()
    .regex(
      /^EB24\/\d+\/\d{2}$/,
      "Registration number must follow the format EB24/number/year"
    ),
});
export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters long")
    .max(100, "Name must not exceed 100 characters"),

  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Please provide a valid email address"),

  password: z
    .string()
    .min(8, "Password must be at least 8 characters long")
    .max(100, "Password must not exceed 100 characters"),
});
export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Please provide a valid email address"),

  password: z
    .string()
    .min(1, "Password is required")
    .max(100, "Password must not exceed 100 characters"),
});