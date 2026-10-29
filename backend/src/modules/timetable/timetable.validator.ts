import { z } from "zod";

const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;

export const createTimetableEntrySchema = z.object({
  classListId: z.string().min(1, "Class list ID is required."),

  unitId: z.string().min(1, "Unit ID is required."),

  dayOfWeek: z.enum([
    "MONDAY",
    "TUESDAY",
    "WEDNESDAY",
    "THURSDAY",
    "FRIDAY",
    "SATURDAY",
    "SUNDAY",
  ]),

  startTime: z
    .string()
    .regex(timeRegex, "Start time must use HH:MM format."),

  endTime: z
    .string()
    .regex(timeRegex, "End time must use HH:MM format."),

  venue: z
    .string()
    .trim()
    .max(200, "Venue must not exceed 200 characters.")
    .optional(),

  lecturer: z
    .string()
    .trim()
    .max(200, "Lecturer name must not exceed 200 characters.")
    .optional(),
});

export const updateTimetableEntrySchema = z.object({
  unitId: z.string().min(1, "Unit ID is required.").optional(),

  dayOfWeek: z
    .enum([
      "MONDAY",
      "TUESDAY",
      "WEDNESDAY",
      "THURSDAY",
      "FRIDAY",
      "SATURDAY",
      "SUNDAY",
    ])
    .optional(),

  startTime: z
    .string()
    .regex(timeRegex, "Start time must use HH:MM format.")
    .optional(),

  endTime: z
    .string()
    .regex(timeRegex, "End time must use HH:MM format.")
    .optional(),

  venue: z
    .string()
    .trim()
    .max(200, "Venue must not exceed 200 characters.")
    .optional(),

  lecturer: z
    .string()
    .trim()
    .max(200, "Lecturer name must not exceed 200 characters.")
    .optional(),

  status: z
    .enum([
      "SCHEDULED",
      "CANCELLED",
      "BOUNCED",
      "RESCHEDULED",
    ])
    .optional(),

  statusNote: z
    .string()
    .trim()
    .max(500, "Status note must not exceed 500 characters.")
    .optional(),
});

export const timetableEntryIdParamsSchema = z.object({
  id: z.string().min(1, "Timetable entry ID is required."),
});

export const createExamEntrySchema = z.object({
  classListId: z.string().min(1, "Class list ID is required."),

  unitId: z.string().min(1, "Unit ID is required."),

  examType: z.enum(
    ["CAT", "END_SEMESTER", "SUPPLEMENTARY"],
    {
      message:
        "Exam type must be CAT, END_SEMESTER, or SUPPLEMENTARY.",
    },
  ),

  examDate: z
    .string()
    .datetime({
      message: "Exam date must be a valid ISO date.",
    }),

  startTime: z
    .string()
    .regex(timeRegex, "Start time must use HH:MM format."),

  endTime: z
    .string()
    .regex(timeRegex, "End time must use HH:MM format."),

  venue: z
    .string()
    .trim()
    .min(1, "Exam venue is required.")
    .max(200, "Venue must not exceed 200 characters."),
});

export const updateExamEntrySchema = z.object({
  unitId: z.string().min(1, "Unit ID is required.").optional(),

  examType: z
    .enum(
      ["CAT", "END_SEMESTER", "SUPPLEMENTARY"],
      {
        message:
          "Exam type must be CAT, END_SEMESTER, or SUPPLEMENTARY.",
      },
    )
    .optional(),

  examDate: z
    .string()
    .datetime({
      message: "Exam date must be a valid ISO date.",
    })
    .optional(),

  startTime: z
    .string()
    .regex(timeRegex, "Start time must use HH:MM format.")
    .optional(),

  endTime: z
    .string()
    .regex(timeRegex, "End time must use HH:MM format.")
    .optional(),

  venue: z
    .string()
    .trim()
    .min(1, "Exam venue is required.")
    .max(200, "Venue must not exceed 200 characters.")
    .optional(),

  status: z
    .enum([
      "SCHEDULED",
      "CANCELLED",
      "BOUNCED",
      "RESCHEDULED",
    ])
    .optional(),

  statusNote: z
    .string()
    .trim()
    .max(500, "Status note must not exceed 500 characters.")
    .optional(),
});

export const examEntryIdParamsSchema = z.object({
  id: z.string().min(1, "Exam entry ID is required."),
});
