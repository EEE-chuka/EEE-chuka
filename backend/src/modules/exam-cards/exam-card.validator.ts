import { z } from "zod";

export const examCardIdParamsSchema = z.object({
  id: z.string().min(1, "Exam card ID is required"),
});

export const examCardClassListParamsSchema = z.object({
  classListId: z.string().min(1, "Class list ID is required"),
});