
import { z } from "zod";

export const examCardIdParamsSchema = z.object({
  id: z.string().min(1, "Exam card ID is required."),
});

export const examCardClassListParamsSchema = z.object({
  classListId: z.preprocess(
    (value) => {
      console.log("[EXAM CARD VALIDATOR] Raw classListId:", value);
      console.log(
        "[EXAM CARD VALIDATOR] Type:",
        typeof value
      );

      if (Array.isArray(value)) {
        console.log(
          "[EXAM CARD VALIDATOR] Received array:",
          value
        );

        return value[0];
      }

      return value;
    },
    z
      .string({
        error: "Class list ID is required.",
      })
      .min(1, "Class list ID is required.")
  ),
});
