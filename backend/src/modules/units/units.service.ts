

import { PlatformRole } from "../../generated/prisma/client";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/AppError";
import type {
  CreateUnitInput,
  UpdateUnitInput,
} from "./units.validator";

async function getAuthorizedClass(
  userId: string,
  classListId: string,
) {
  const classList = await prisma.classList.findUnique({
    where: { id: classListId },
    select: {
      id: true,
      representativeId: true,
      status: true,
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
    select: { platformRole: true },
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

  if (!isSuperAdmin && !isClassRep) {
    throw new AppError(
      "You are not authorized to manage units for this class.",
      403,
      "UNIT_MANAGEMENT_ACCESS_DENIED",
    );
  }

  return classList;
}

export async function createUnit(
  userId: string,
  classListId: string,
  input: CreateUnitInput,
) {
  await getAuthorizedClass(userId, classListId);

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

  return prisma.unit.create({
    data: {
      code: input.code,
      name: input.name,
      classListId,
    },
  });
}

export async function getClassUnits(
  userId: string,
  classListId: string,
) {
  await getAuthorizedClass(userId, classListId);

  return prisma.unit.findMany({
    where: { classListId },
    orderBy: { code: "asc" },
  });
}

export async function updateUnit(
  userId: string,
  classListId: string,
  unitId: string,
  input: UpdateUnitInput,
) {
  await getAuthorizedClass(userId, classListId);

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

  return prisma.unit.update({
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
}

export async function deleteUnit(
  userId: string,
  classListId: string,
  unitId: string,
) {
  await getAuthorizedClass(userId, classListId);

  const unit = await prisma.unit.findFirst({
    where: {
      id: unitId,
      classListId,
    },
    select: {
      id: true,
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

  await prisma.unit.delete({
    where: { id: unitId },
  });
}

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
