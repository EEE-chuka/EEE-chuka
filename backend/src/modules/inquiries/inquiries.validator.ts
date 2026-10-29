
import { z } from "zod";

export const createInquirySchema = z.object({
  title: z.string().trim().min(3).max(120),
  description: z.string().trim().min(10).max(2000),
  category: z.enum([
    "MERCHANDISE",
    "ELECTRONICS",
    "ACCESSORIES",
    "BOOKS",
    "SERVICES",
    "OTHER",
  ]).default("OTHER"),
  contactName: z.string().trim().min(2).max(100),
  contactPhone: z.string().trim().min(9).max(20),
  whatsappNumber: z.string().trim().min(9).max(20).optional(),
});

export const listInquiriesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  category: z.enum([
    "MERCHANDISE",
    "ELECTRONICS",
    "ACCESSORIES",
    "BOOKS",
    "SERVICES",
    "OTHER",
  ]).optional(),
});
