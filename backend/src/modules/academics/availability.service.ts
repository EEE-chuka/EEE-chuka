import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/AppError";
import type { AuthenticatedUser } from "../auth/auth.types";
import { loadClassAccessContext } from "../auth/class-access.service";

export const DEFAULT_CLASS_AVAILABILITY = {
  classTimetableEnabled: false,
  catTimetableEnabled: false,
  examTimetableEnabled: false,
  examCardsEnabled: false,
};

export type ClassAvailabilityUpdate = typeof DEFAULT_CLASS_AVAILABILITY;

async function authorizeAvailabilityRead(user: AuthenticatedUser, classListId: string) {
  const student = await prisma.studentProfile.findUnique({
    where: { userId: user.id },
    select: { eligibleStudent: { select: { classListId: true } } },
  });
  if (student?.eligibleStudent.classListId === classListId) return;

  const access = await loadClassAccessContext(user, classListId);
  if (!access.isSuperAdmin && !access.isMainRepresentative) {
    throw new AppError("You cannot view availability settings for this class.", 403, "CLASS_AVAILABILITY_ACCESS_DENIED");
  }
}

async function authorizeAvailabilityUpdate(user: AuthenticatedUser, classListId: string) {
  const access = await loadClassAccessContext(user, classListId);
  if (!access.isSuperAdmin && !access.isMainRepresentative) {
    throw new AppError("Only the assigned Class Rep or a Super Admin can change class service availability.", 403, "CLASS_AVAILABILITY_MANAGE_DENIED");
  }
}

export async function getClassAvailability(user: AuthenticatedUser, classListId: string) {
  await authorizeAvailabilityRead(user, classListId);
  const settings = await prisma.classAcademicAvailability.findUnique({ where: { classListId } });
  return settings ?? { classListId, ...DEFAULT_CLASS_AVAILABILITY };
}

export async function updateClassAvailability(
  user: AuthenticatedUser,
  classListId: string,
  input: Partial<ClassAvailabilityUpdate>,
) {
  await authorizeAvailabilityUpdate(user, classListId);

  const data: Partial<ClassAvailabilityUpdate> = {};
  for (const key of Object.keys(DEFAULT_CLASS_AVAILABILITY) as (keyof ClassAvailabilityUpdate)[]) {
    if (typeof input[key] === "boolean") data[key] = input[key];
  }

  if (Object.keys(data).length === 0) {
    throw new AppError("At least one availability setting must be supplied.", 400, "AVAILABILITY_UPDATE_EMPTY");
  }

  return prisma.classAcademicAvailability.upsert({
    where: { classListId },
    create: {
      classListId,
      updatedById: user.id,
      ...DEFAULT_CLASS_AVAILABILITY,
      ...data,
    },
    update: { ...data, updatedById: user.id },
  });
}

export async function isClassServiceEnabled(
  classListId: string,
  service: keyof ClassAvailabilityUpdate,
): Promise<boolean> {
  const settings = await prisma.classAcademicAvailability.findUnique({
    where: { classListId },
    select: { [service]: true },
  });
  return settings?.[service] ?? false;
}
