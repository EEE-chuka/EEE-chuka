
import { z } from "zod";

export const stkPushSchema = z.object({
  phoneNumber: z
    .string()
    .trim()
    .transform((phone) => phone.replace(/[\s()-]/g, ""))
    .refine(
      (phone) => /^(?:\+?254|0)(?:7|1)\d{8}$/.test(phone),
      "Enter a valid Kenyan mobile number, e.g. 0712345678 or 254712345678."
    ),
});

export type StkPushInput = z.infer<typeof stkPushSchema>;
