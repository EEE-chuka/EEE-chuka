import { z } from "zod";

export const classAvailabilityParamsSchema = z.object({
  classListId: z.string().trim().min(1, "Class ID is required."),
});

export const updateClassAvailabilitySchema = z
  .object({
    classTimetableEnabled: z.boolean().optional(),
    catTimetableEnabled: z.boolean().optional(),
    examTimetableEnabled: z.boolean().optional(),
    examCardsEnabled: z.boolean().optional(),
  })
  .strict()
  .refine((value) => Object.values(value).some((item) => item !== undefined), {
    message: "At least one availability setting must be supplied.",
  });

export type UpdateClassAvailabilityInput = z.infer<
  typeof updateClassAvailabilitySchema
>;
