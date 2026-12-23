
import { z } from "zod";

export const initiateInquiryPaymentSchema = z.object({
  phoneNumber: z
    .string()
    .trim()
    .min(9, "Enter a valid Kenyan phone number.")
    .max(15, "Enter a valid phone number."),
});

export const inquiryIdParamsSchema = z.object({
  id: z.string().cuid("Invalid inquiry ID."),
});
