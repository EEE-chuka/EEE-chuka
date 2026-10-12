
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
      programmeId: true,
      yearOfStudy: true,
      semester: true,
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
    throw new AppError("User not found.", 404, "USER_NOT_FOUND");
  }

  const isSuperAdmin = user.platformRole === PlatformRole.SUPER_ADMIN;
  const isClassRep = classList.representativeId === userId;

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
  const classList = await getAuthorizedClass(userId, classListId);

  const existingUnit = await prisma.unit.findUnique({
    where: {
      code_programmeId: {
        code: input.code,
        programmeId: classList.programmeId,
      },
    },
  });

  if (existingUnit) {
    throw new AppError(
      "A unit with this code already exists in this programme.",
      409,
      "UNIT_CODE_ALREADY_EXISTS",
    );
  }

  return prisma.unit.create({
    data: {
      code: input.code,
      name: input.name,
      programmeId: classList.programmeId,
      yearOfStudy: classList.yearOfStudy,
      semester: classList.semester,
    },
  });
}

export async function getClassUnits(
  userId: string,
  classListId: string,
) {
  const classList = await getAuthorizedClass(userId, classListId);

  return prisma.unit.findMany({
    where: {
      programmeId: classList.programmeId,
      yearOfStudy: classList.yearOfStudy,
      semester: classList.semester,
    },
    orderBy: { code: "asc" },
  });
}

export async function updateUnit(
  userId: string,
  classListId: string,
  unitId: string,
  input: UpdateUnitInput,
) {
  const classList = await getAuthorizedClass(userId, classListId);

  const unit = await prisma.unit.findUnique({
    where: { id: unitId },
  });

  if (!unit) {
    throw new AppError("Unit not found.", 404, "UNIT_NOT_FOUND");
  }

  if (
    unit.programmeId !== classList.programmeId ||
    unit.yearOfStudy !== classList.yearOfStudy ||
    unit.semester !== classList.semester
  ) {
    throw new AppError(
      "This unit does not belong to the selected class context.",
      403,
      "UNIT_CLASS_MISMATCH",
    );
  }

  if (input.code && input.code !== unit.code) {
    const existingUnit = await prisma.unit.findUnique({
      where: {
        code_programmeId: {
          code: input.code,
          programmeId: unit.programmeId,
        },
      },
    });

    if (existingUnit) {
      throw new AppError(
        "A unit with this code already exists in this programme.",
        409,
        "UNIT_CODE_ALREADY_EXISTS",
      );
    }
  }

  return prisma.unit.update({
    where: { id: unitId },
    data: {
      ...(input.code !== undefined && { code: input.code }),
      ...(input.name !== undefined && { name: input.name }),
    },
  });
}

export async function deleteUnit(
  userId: string,
  classListId: string,
  unitId: string,
) {
  const classList = await getAuthorizedClass(userId, classListId);

  const unit = await prisma.unit.findUnique({
    where: { id: unitId },
    select: {
      id: true,
      programmeId: true,
      yearOfStudy: true,
      semester: true,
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
    throw new AppError("Unit not found.", 404, "UNIT_NOT_FOUND");
  }

  if (
    unit.programmeId !== classList.programmeId ||
    unit.yearOfStudy !== classList.yearOfStudy ||
    unit.semester !== classList.semester
  ) {
    throw new AppError(
      "This unit does not belong to the selected class context.",
      403,
      "UNIT_CLASS_MISMATCH",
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
