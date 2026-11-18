
import { z } from "zod";

export const updateSystemSettingSchema = z.object({
  key: z.enum([
    "marketplace.advertisement_fee",
    "marketplace.listing_duration_days",
    "marketplace.inquiry_unlock_fee",
    "elections.advertisement_fee",
    "platform.maintenance_mode",
  ]),
  value: z.union([
    z.number().finite(),
    z.boolean(),
  ]),
  reason: z.string().trim().max(500).optional(),
}).superRefine((data, ctx) => {
  if (data.key === "platform.maintenance_mode") {
    if (typeof data.value !== "boolean") {
      ctx.addIssue({
        code: "custom",
        path: ["value"],
        message: "Maintenance mode must be true or false.",
      });
    }
    return;
  }

  if (
    typeof data.value !== "number" ||
    data.value <= 0
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["value"],
      message: "This setting must be a positive number.",
    });
    return;
  }

  if (
    data.key === "marketplace.listing_duration_days" &&
    !Number.isInteger(data.value)
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["value"],
      message: "Listing duration must be a whole number of days.",
    });
  }
});

export type UpdateSystemSettingInput =
  z.infer<typeof updateSystemSettingSchema>;


export const systemSettingHistoryQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  settingKey: z.enum([
    "marketplace.advertisement_fee",
    "marketplace.listing_duration_days",
    "marketplace.inquiry_unlock_fee",
    "elections.advertisement_fee",
    "platform.maintenance_mode",
  ]).optional(),
});

export type SystemSettingHistoryQuery =
  z.infer<typeof systemSettingHistoryQuerySchema>;

