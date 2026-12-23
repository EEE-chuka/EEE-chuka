

import {
  PlatformRole,
  ClassAssistantPermission,
} from "../../generated/prisma/client";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/AppError";
import type {
  CreateUnitInput,
  UpdateUnitInput,
} from "./units.validator";
import { createAuditLog } from "../audit-logs/audit-logs.writer";

/**
 * Verifies that a user has access to a class and the required permission.
 *
 * Super Admin and the main Class Rep retain full access.
 * Appointed assistants must have the specific permission requested.
 */
async function getAuthorizedClass(
  userId: string,
  classListId: string,
  requiredPermission: ClassAssistantPermission,
) {
  const classList = await prisma.classList.findUnique({
    where: { id: classListId },
    select: {
      id: true,
      representativeId: true,
      status: true,
      assistants: {
        where: {
          userId,
          isActive: true,
          revokedAt: null,
        },
        select: {
          permissions: true,
        },
        take: 1,
      },
    },
  });

  if (!classList) {
    throw new AppError(
      "Class list not found.",
      404,
      "CLASS_LIST_NOT_FOUND",
    );
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      platformRole: true,
    },
  });

  if (!user) {
    throw new AppError(
      "User not found.",
      404,
      "USER_NOT_FOUND",
    );
  }

  const isSuperAdmin =
    user.platformRole === PlatformRole.SUPER_ADMIN;

  const isClassRep =
    classList.representativeId === userId;

  // Main Class Rep and Super Admin have full class access.
  if (isSuperAdmin || isClassRep) {
    return classList;
  }

  // Check whether the user is an active appointed assistant.
  const assistant = classList.assistants[0];

  if (
    assistant &&
    assistant.permissions.includes(requiredPermission)
  ) {
    return classList;
  }

  throw new AppError(
    "You do not have permission to perform this operation for this class.",
    403,
    "CLASS_PERMISSION_DENIED",
  );
}

/**
 * Create a unit.
 * Requires MANAGE_UNITS for appointed assistants.
 */
export async function createUnit(
  userId: string,
  classListId: string,
  input: CreateUnitInput,
) {
  await getAuthorizedClass(
    userId,
    classListId,
    ClassAssistantPermission.MANAGE_UNITS,
  );

  const existingUnit = await prisma.unit.findUnique({
    where: {
      code_classListId: {
        code: input.code,
        classListId,
      },
    },
  });

  if (existingUnit) {
    throw new AppError(
      "A unit with this code already exists in this class.",
      409,
      "UNIT_CODE_ALREADY_EXISTS",
    );
  }

  return prisma.$transaction(async (tx) => {
    const unit = await tx.unit.create({
      data: {
        code: input.code,
        name: input.name,
        classListId,
      },
    });

    await createAuditLog(tx, {
      action: "UNIT_CREATED",
      entityType: "UNIT",
      entityId: unit.id,
      description: `Created unit ${unit.code} - ${unit.name}.`,
      actorId: userId,
      metadata: {
        code: unit.code,
        name: unit.name,
        classListId,
      },
    });

    return unit;
  });
}

/**
 * Retrieve class units.
 * Requires VIEW_CLASS for appointed assistants.
 */
export async function getClassUnits(
  userId: string,
  classListId: string,
) {
  await getAuthorizedClass(
    userId,
    classListId,
    ClassAssistantPermission.VIEW_CLASS,
  );

  return prisma.unit.findMany({
    where: { classListId },
    orderBy: { code: "asc" },
  });
}

/**
 * Update a unit.
 * Requires MANAGE_UNITS for appointed assistants.
 */
export async function updateUnit(
  userId: string,
  classListId: string,
  unitId: string,
  input: UpdateUnitInput,
) {
  await getAuthorizedClass(
    userId,
    classListId,
    ClassAssistantPermission.MANAGE_UNITS,
  );

  const unit = await prisma.unit.findFirst({
    where: {
      id: unitId,
      classListId,
    },
  });

  if (!unit) {
    throw new AppError(
      "Unit not found in the selected class.",
      404,
      "UNIT_NOT_FOUND",
    );
  }

  if (input.code !== undefined && input.code !== unit.code) {
    const existingUnit = await prisma.unit.findUnique({
      where: {
        code_classListId: {
          code: input.code,
          classListId,
        },
      },
    });

    if (existingUnit) {
      throw new AppError(
        "A unit with this code already exists in this class.",
        409,
        "UNIT_CODE_ALREADY_EXISTS",
      );
    }
  }

  return prisma.$transaction(async (tx) => {
    const updatedUnit = await tx.unit.update({
      where: { id: unitId },
      data: {
        ...(input.code !== undefined && {
          code: input.code,
        }),
        ...(input.name !== undefined && {
          name: input.name,
        }),
      },
    });

    const hasChanges =
      updatedUnit.code !== unit.code ||
      updatedUnit.name !== unit.name;

    if (hasChanges) {
      await createAuditLog(tx, {
        action: "UNIT_UPDATED",
        entityType: "UNIT",
        entityId: updatedUnit.id,
        description: `Updated unit ${updatedUnit.code} - ${updatedUnit.name}.`,
        actorId: userId,
        metadata: {
          previous: {
            code: unit.code,
            name: unit.name,
          },
          updated: {
            code: updatedUnit.code,
            name: updatedUnit.name,
          },
          classListId,
        },
      });
    }

    return updatedUnit;
  });
}

/**
 * Delete a unit.
 * Requires MANAGE_UNITS for appointed assistants.
 */
export async function deleteUnit(
  userId: string,
  classListId: string,
  unitId: string,
) {
  await getAuthorizedClass(
    userId,
    classListId,
    ClassAssistantPermission.MANAGE_UNITS,
  );

  const unit = await prisma.unit.findFirst({
    where: {
      id: unitId,
      classListId,
    },
    select: {
      id: true,
      code: true,
      name: true,
      _count: {
        select: {
          enrollments: true,
          resources: true,
          timetableEntries: true,
          examEntries: true,
        },
      },
    },
  });

  if (!unit) {
    throw new AppError(
      "Unit not found in the selected class.",
      404,
      "UNIT_NOT_FOUND",
    );
  }

  const usageCount =
    unit._count.enrollments +
    unit._count.resources +
    unit._count.timetableEntries +
    unit._count.examEntries;

  if (usageCount > 0) {
    throw new AppError(
      "This unit is already in use by enrollments, resources, timetables, or exams. Remove those dependencies before deleting it.",
      409,
      "UNIT_IN_USE",
    );
  }

  await prisma.$transaction(async (tx) => {
    await tx.unit.delete({
      where: { id: unitId },
    });

    await createAuditLog(tx, {
      action: "UNIT_DELETED",
      entityType: "UNIT",
      entityId: unitId,
      description: `Deleted unit ${unit.code} - ${unit.name}.`,
      actorId: userId,
      metadata: {
        code: unit.code,
        name: unit.name,
        classListId,
      },
    });
  });
}

/**
 * Retrieve units belonging to the authenticated student's class.
 * This is the separate student-facing endpoint.
 */
export async function getMyUnits(userId: string) {
  const student = await prisma.studentProfile.findUnique({
    where: { userId },
    select: {
      status: true,
      eligibleStudent: {
        select: {
          eligibilityStatus: true,
          classList: {
            select: {
              id: true,
              status: true,
            },
          },
        },
      },
    },
  });

  if (!student) {
    throw new AppError(
      "Student profile not found.",
      404,
      "STUDENT_PROFILE_NOT_FOUND",
    );
  }

  if (student.status !== "ACTIVE") {
    throw new AppError(
      "Your student account is not active.",
      403,
      "STUDENT_ACCOUNT_INACTIVE",
    );
  }

  if (
    student.eligibleStudent.eligibilityStatus !== "ELIGIBLE"
  ) {
    throw new AppError(
      "Your student eligibility is not active.",
      403,
      "STUDENT_ELIGIBILITY_INACTIVE",
    );
  }

  const classList = student.eligibleStudent.classList;

  if (classList.status !== "APPROVED") {
    throw new AppError(
      "Your class list is not approved.",
      403,
      "CLASS_LIST_NOT_APPROVED",
    );
  }

  return prisma.unit.findMany({
    where: {
      classListId: classList.id,
    },
    orderBy: { code: "asc" },
  });
}
