

import { Prisma } from "../../generated/prisma/client";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/AppError";
import type { PlatformRole } from "../auth/auth.types";
import type { UpdateSystemSettingInput } from "./settings.validator";

const DEFAULT_SETTINGS = [
  {
    key: "marketplace.advertisement_fee",
    value: 50,
    description: "Fee in KES to publish a marketplace product.",
  },
  {
    key: "marketplace.listing_duration_days",
    value: 7,
    description: "Number of days a marketplace listing remains active.",
  },
  {
    key: "marketplace.inquiry_unlock_fee",
    value: 10,
    description: "Fee in KES to unlock a product inquiry's contact details.",
  },
  {
    key: "elections.advertisement_fee",
    value: 50,
    description:
      "Initial configurable fee in KES for an election advertisement.",
  },
  {
    key: "platform.maintenance_mode",
    value: false,
    description:
      "Controls whether platform maintenance mode is enabled.",
  },
] as const;

/**
 * Initialize missing system settings during backend startup.
 *
 * Existing settings are preserved, including values changed by administrators.
 * This function should not be called from individual request handlers.
 */
export async function ensureDefaultSettings(): Promise<void> {
  await Promise.all(
    DEFAULT_SETTINGS.map((setting) =>
      prisma.systemSetting.upsert({
        where: { key: setting.key },
        create: {
          key: setting.key,
          value: setting.value,
          description: setting.description,
        },
        update: {},
      }),
    ),
  );
}

/**
 * Retrieve all system settings.
 * Defaults must already have been initialized during startup.
 */
export async function getSystemSettings() {
  return prisma.systemSetting.findMany({
    orderBy: { key: "asc" },
    select: {
      key: true,
      value: true,
      description: true,
      updatedAt: true,
    },
  });
}

/**
 * Update a system setting and record the change for auditing.
 */
export async function updateSystemSetting(
  input: UpdateSystemSettingInput,
  actor: { id: string; platformRole: PlatformRole },
) {
  if (
    input.key === "platform.maintenance_mode" &&
    actor.platformRole !== "SUPER_ADMIN"
  ) {
    throw new AppError(
      "Only a super administrator can change maintenance mode.",
      403,
      "SUPER_ADMIN_REQUIRED",
    );
  }

  const existing = await prisma.systemSetting.findUnique({
    where: { key: input.key },
  });

  if (!existing) {
    throw new AppError(
      "System setting was not found.",
      404,
      "SETTING_NOT_FOUND",
    );
  }

  if (JSON.stringify(existing.value) === JSON.stringify(input.value)) {
    return existing;
  }

  return prisma.$transaction(async (tx) => {
    const updated = await tx.systemSetting.update({
      where: { key: input.key },
      data: {
        value: input.value as Prisma.InputJsonValue,
        updatedById: actor.id,
      },
    });

    await tx.systemSettingChange.create({
      data: {
        settingKey: input.key,
        oldValue: existing.value as Prisma.InputJsonValue,
        newValue: input.value as Prisma.InputJsonValue,
        reason: input.reason,
        changedById: actor.id,
      },
    });

    return updated;
  });
}

/**
 * Retrieve a numeric setting without initializing defaults on each request.
 */
export async function getNumericSetting(
  key:
    | "marketplace.advertisement_fee"
    | "marketplace.listing_duration_days"
    | "marketplace.inquiry_unlock_fee"
    | "elections.advertisement_fee",
): Promise<number> {
  const setting = await prisma.systemSetting.findUnique({
    where: { key },
    select: { value: true },
  });

  if (
    !setting ||
    typeof setting.value !== "number" ||
    !Number.isFinite(setting.value) ||
    setting.value <= 0
  ) {
    throw new AppError(
      `The system setting "${key}" is missing or invalid.`,
      500,
      "INVALID_SYSTEM_SETTING",
    );
  }

  return setting.value;
}


export async function listSystemSettingChanges(
  input: {
    page: number;
    limit: number;
    settingKey?: string;
  },
) {
  const where = input.settingKey
    ? { settingKey: input.settingKey }
    : {};

  const [items, total] = await Promise.all([
    prisma.systemSettingChange.findMany({
      where,
      orderBy: {
        createdAt: "desc",
      },
      skip: (input.page - 1) * input.limit,
      take: input.limit,
      select: {
        id: true,
        settingKey: true,
        oldValue: true,
        newValue: true,
        reason: true,
        createdAt: true,
        changedBy: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    }),

    prisma.systemSettingChange.count({ where }),
  ]);

  return {
    items,
    pagination: {
      page: input.page,
      limit: input.limit,
      total,
      totalPages: Math.ceil(total / input.limit),
    },
  };
}

