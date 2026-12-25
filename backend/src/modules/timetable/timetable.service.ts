
import {
  DayOfWeek,
  TimetableEntryStatus,
} from "../../generated/prisma/client";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/AppError";
import {
  CreateExamEntryInput,
  CreateTimetableEntryInput,
  TimetableDisplayStatus,
  UpdateExamEntryInput,
  UpdateTimetableEntryInput,
} from "./timetable.types";
import { createAuditLog } from "../audit-logs/audit-logs.writer";
import type { AuthenticatedUser } from "../auth/auth.types";
import { loadClassAccessContext } from "../auth/class-access.service";
import { isClassServiceEnabled } from "../academics/availability.service";

// ============================================================
// DAY AND TIME HELPERS
// ============================================================

const DAY_INDEX: Record<DayOfWeek, number> = {
  MONDAY: 1,
  TUESDAY: 2,
  WEDNESDAY: 3,
  THURSDAY: 4,
  FRIDAY: 5,
  SATURDAY: 6,
  SUNDAY: 0,
};

function timeToMinutes(time: string): number {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

function validateTimeRange(
  startTime: string,
  endTime: string,
): void {
  if (timeToMinutes(startTime) >= timeToMinutes(endTime)) {
    throw new AppError(
      "Start time must be earlier than end time.",
      400,
      "INVALID_TIME_RANGE",
    );
  }
}

function getCurrentDay(): DayOfWeek {
  const day = new Date().getDay();

  const days: Record<number, DayOfWeek> = {
    0: DayOfWeek.SUNDAY,
    1: DayOfWeek.MONDAY,
    2: DayOfWeek.TUESDAY,
    3: DayOfWeek.WEDNESDAY,
    4: DayOfWeek.THURSDAY,
    5: DayOfWeek.FRIDAY,
    6: DayOfWeek.SATURDAY,
  };

  return days[day];
}

function getDisplayStatus(
  entry: {
    status: TimetableEntryStatus;
    startTime: string;
    endTime: string;
  },
  currentMinutes?: number,
): TimetableDisplayStatus {
  if (entry.status === TimetableEntryStatus.BOUNCED) {
    return "BOUNCED";
  }

  if (entry.status === TimetableEntryStatus.CANCELLED) {
    return "CANCELLED";
  }

  if (entry.status === TimetableEntryStatus.RESCHEDULED) {
    return "RESCHEDULED";
  }

  const now =
    currentMinutes ??
    new Date().getHours() * 60 + new Date().getMinutes();

  const start = timeToMinutes(entry.startTime);
  const end = timeToMinutes(entry.endTime);

  if (now < start) return "UPCOMING";
  if (now >= start && now < end) return "ONGOING";

  return "COMPLETED";
}

// ============================================================
// AUTHORIZATION
// ============================================================

/**
 * Allows:
 * - Students belonging to the selected class.
 * - Main Class Representatives.
 * - Super Admins.
 * - Assistants with VIEW_CLASS permission.
 */
async function authorizeClassScheduleAccess(
  authenticatedUser: AuthenticatedUser,
  classListId: string,
  managementPermission: "MANAGE_TIMETABLE" | "MANAGE_EXAMS",
  deniedMessage: string,
  deniedCode: string,
): Promise<{ canManage: boolean }> {
  const student = await prisma.studentProfile.findUnique({
    where: { userId: authenticatedUser.id },
    select: { eligibleStudent: { select: { classListId: true } } },
  });

  const isStudent =
    student?.eligibleStudent.classListId === classListId;

  let access: Awaited<ReturnType<typeof loadClassAccessContext>>;
  try {
    access = await loadClassAccessContext(authenticatedUser, classListId);
  } catch (error) {
    // A normal student may view their own class schedule once published.
    // Class Reps, assistants and Super Admins still resolve through the
    // class access service so their management permissions are preserved.
    if (
      isStudent &&
      error instanceof AppError &&
      error.code === "CLASS_ACCESS_DENIED"
    ) {
      return { canManage: false };
    }
    throw error;
  }

  const canManage =
    access.isSuperAdmin ||
    access.isMainRepresentative ||
    access.permissions.includes(managementPermission);

  const canView =
    isStudent ||
    canManage ||
    access.permissions.includes("VIEW_CLASS");

  if (!canView) {
    throw new AppError(deniedMessage, 403, deniedCode);
  }

  return { canManage };
}

/**
 * Allows:
 * - Super Admins.
 * - Main Class Representatives.
 * - Assistants with the required permission.
 *
 * Students cannot manage timetable or examination entries.
 */
async function requireClassManagementPermission(
  authenticatedUser: AuthenticatedUser,
  classListId: string,
  permission: "MANAGE_TIMETABLE" | "MANAGE_EXAMS",
) {
  const access = await loadClassAccessContext(
    authenticatedUser,
    classListId,
  );

  const hasPermission =
    access.isSuperAdmin ||
    access.isMainRepresentative ||
    access.permissions.includes(permission);

  if (!hasPermission) {
    throw new AppError(
      `You do not have permission to ${permission === "MANAGE_TIMETABLE" ? "manage this class timetable" : "manage this class examination timetable"}.`,
      403,
      "CLASS_PERMISSION_DENIED",
    );
  }
}

// ============================================================
// CREATE TIMETABLE ENTRY
// ============================================================

export async function createTimetableEntry(
  authenticatedUser: AuthenticatedUser,
  input: CreateTimetableEntryInput,
) {
  validateTimeRange(input.startTime, input.endTime);

  await requireClassManagementPermission(
    authenticatedUser,
    input.classListId,
    "MANAGE_TIMETABLE",
  );

  const unit = await prisma.unit.findUnique({
    where: { id: input.unitId },
    select: {
      id: true,
      code: true,
      name: true,
      classListId: true,
    },
  });

  if (!unit) {
    throw new AppError("Unit not found.", 404, "UNIT_NOT_FOUND");
  }

  if (unit.classListId !== input.classListId) {
    throw new AppError(
      "This unit does not belong to the selected class.",
      400,
      "UNIT_CLASS_MISMATCH",
    );
  }

  const entry = await prisma.$transaction(async (tx) => {
    const created = await tx.timetableEntry.create({
      data: {
        classListId: input.classListId,
        unitId: input.unitId,
        dayOfWeek: input.dayOfWeek,
        startTime: input.startTime,
        endTime: input.endTime,
        venue: input.venue,
        lecturer: input.lecturer,
      },
      include: {
        unit: {
          select: {
            id: true,
            code: true,
            name: true,
          },
        },
      },
    });

    await createAuditLog(tx, {
      action: "TIMETABLE_ENTRY_CREATED",
      entityType: "TIMETABLE_ENTRY",
      entityId: created.id,
      description: `Created timetable entry for ${unit.code}.`,
      actorId: authenticatedUser.id,
      metadata: {
        classListId: input.classListId,
        unitId: unit.id,
        unitCode: unit.code,
        dayOfWeek: input.dayOfWeek,
        startTime: input.startTime,
        endTime: input.endTime,
        venue: input.venue ?? null,
      },
    });

    return created;
  });

  return {
    ...entry,
    displayStatus: getDisplayStatus(entry),
  };
}

// ============================================================
// GET FULL CLASS TIMETABLE
// ============================================================

export async function getClassTimetable(
  authenticatedUser: AuthenticatedUser,
  classListId: string,
) {
  const access = await authorizeClassScheduleAccess(
    authenticatedUser,
    classListId,
    "MANAGE_TIMETABLE",
    "You do not have access to this class timetable.",
    "TIMETABLE_ACCESS_DENIED",
  );

  if (!access.canManage && !(await isClassServiceEnabled(classListId, "classTimetableEnabled"))) {
    throw new AppError("The class timetable has not been made available yet.", 404, "CLASS_TIMETABLE_UNAVAILABLE");
  }

  const entries = await prisma.timetableEntry.findMany({
    where: { classListId },
    include: {
      unit: {
        select: {
          id: true,
          code: true,
          name: true,
        },
      },
    },
    orderBy: [
      { dayOfWeek: "asc" },
      { startTime: "asc" },
    ],
  });

  return entries.map((entry) => ({
    ...entry,
    displayStatus: getDisplayStatus(entry),
  }));
}

// ============================================================
// GET TODAY'S PERSONAL TIMETABLE
// ============================================================

export async function getTodayTimetable(userId: string) {
  const student = await prisma.studentProfile.findUnique({
    where: { userId },
    select: {
      eligibleStudent: {
        select: {
          classListId: true,
        },
      },
    },
  });

  if (!student) {
    throw new AppError(
      "This endpoint returns a student's personal timetable. To view a selected class, use GET /api/timetable/class/:classListId.",
      403,
      "STUDENT_TIMETABLE_ACCESS_REQUIRED",
    );
  }

  const classListId = student.eligibleStudent.classListId;
  if (!(await isClassServiceEnabled(classListId, "classTimetableEnabled"))) return [];
  const today = getCurrentDay();

  const entries = await prisma.timetableEntry.findMany({
    where: {
      classListId,
      dayOfWeek: today,
    },
    include: {
      unit: {
        select: {
          id: true,
          code: true,
          name: true,
        },
      },
    },
    orderBy: { startTime: "asc" },
  });

  return entries.map((entry) => ({
    ...entry,
    displayStatus: getDisplayStatus(entry),
  }));
}

// ============================================================
// GET SINGLE TIMETABLE ENTRY
// ============================================================

export async function getTimetableEntry(
  authenticatedUser: AuthenticatedUser,
  entryId: string,
) {
  const entry = await prisma.timetableEntry.findUnique({
    where: { id: entryId },
    include: {
      unit: {
        select: {
          id: true,
          code: true,
          name: true,
        },
      },
      classList: {
        select: {
          id: true,
        },
      },
    },
  });

  if (!entry) {
    throw new AppError(
      "Timetable entry not found.",
      404,
      "TIMETABLE_ENTRY_NOT_FOUND",
    );
  }

  const access = await authorizeClassScheduleAccess(
    authenticatedUser,
    entry.classList.id,
    "MANAGE_TIMETABLE",
    "You do not have access to this timetable entry.",
    "TIMETABLE_ACCESS_DENIED",
  );

  if (!access.canManage && !(await isClassServiceEnabled(entry.classList.id, "classTimetableEnabled"))) {
    throw new AppError("The class timetable has not been made available yet.", 404, "CLASS_TIMETABLE_UNAVAILABLE");
  }

  return {
    ...entry,
    displayStatus: getDisplayStatus(entry),
  };
}

// ============================================================
// UPDATE TIMETABLE ENTRY
// ============================================================

export async function updateTimetableEntry(
  authenticatedUser: AuthenticatedUser,
  entryId: string,
  input: UpdateTimetableEntryInput,
) {
  const existing = await prisma.timetableEntry.findUnique({
    where: { id: entryId },
  });

  if (!existing) {
    throw new AppError(
      "Timetable entry not found.",
      404,
      "TIMETABLE_ENTRY_NOT_FOUND",
    );
  }

  await requireClassManagementPermission(
    authenticatedUser,
    existing.classListId,
    "MANAGE_TIMETABLE",
  );

  const startTime = input.startTime ?? existing.startTime;
  const endTime = input.endTime ?? existing.endTime;

  validateTimeRange(startTime, endTime);

  if (input.unitId) {
    const unit = await prisma.unit.findUnique({
      where: { id: input.unitId },
      select: { classListId: true },
    });

    if (!unit) {
      throw new AppError("Unit not found.", 404, "UNIT_NOT_FOUND");
    }

    if (unit.classListId !== existing.classListId) {
      throw new AppError(
        "This unit does not belong to the selected class.",
        400,
        "UNIT_CLASS_MISMATCH",
      );
    }
  }

  const entry = await prisma.$transaction(async (tx) => {
    const updated = await tx.timetableEntry.update({
      where: { id: entryId },
      data: {
        ...(input.unitId !== undefined && { unitId: input.unitId }),
        ...(input.dayOfWeek !== undefined && { dayOfWeek: input.dayOfWeek }),
        ...(input.startTime !== undefined && { startTime: input.startTime }),
        ...(input.endTime !== undefined && { endTime: input.endTime }),
        ...(input.venue !== undefined && { venue: input.venue }),
        ...(input.lecturer !== undefined && { lecturer: input.lecturer }),
        ...(input.status !== undefined && { status: input.status }),
        ...(input.statusNote !== undefined && { statusNote: input.statusNote }),
      },
      include: {
        unit: {
          select: {
            id: true,
            code: true,
            name: true,
          },
        },
      },
    });

    const hasChanges =
      existing.unitId !== updated.unitId ||
      existing.dayOfWeek !== updated.dayOfWeek ||
      existing.startTime !== updated.startTime ||
      existing.endTime !== updated.endTime ||
      existing.venue !== updated.venue ||
      existing.lecturer !== updated.lecturer ||
      existing.status !== updated.status ||
      existing.statusNote !== updated.statusNote;

    if (hasChanges) {
      await createAuditLog(tx, {
        action: "TIMETABLE_ENTRY_UPDATED",
        entityType: "TIMETABLE_ENTRY",
        entityId: updated.id,
        description: `Updated timetable entry for ${updated.unit.code}.`,
        actorId: authenticatedUser.id,
        metadata: {
          previous: {
            unitId: existing.unitId,
            dayOfWeek: existing.dayOfWeek,
            startTime: existing.startTime,
            endTime: existing.endTime,
            venue: existing.venue,
            lecturer: existing.lecturer,
            status: existing.status,
            statusNote: existing.statusNote,
          },
          updated: {
            unitId: updated.unitId,
            dayOfWeek: updated.dayOfWeek,
            startTime: updated.startTime,
            endTime: updated.endTime,
            venue: updated.venue,
            lecturer: updated.lecturer,
            status: updated.status,
            statusNote: updated.statusNote,
          },
        },
      });
    }

    return updated;
  });

  return {
    ...entry,
    displayStatus: getDisplayStatus(entry),
  };
}

// ============================================================
// DELETE TIMETABLE ENTRY
// ============================================================

export async function deleteTimetableEntry(
  authenticatedUser: AuthenticatedUser,
  entryId: string,
) {
  const entry = await prisma.timetableEntry.findUnique({
    where: { id: entryId },
    include: {
      unit: {
        select: {
          code: true,
          name: true,
        },
      },
    },
  });

  if (!entry) {
    throw new AppError(
      "Timetable entry not found.",
      404,
      "TIMETABLE_ENTRY_NOT_FOUND",
    );
  }

  await requireClassManagementPermission(
    authenticatedUser,
    entry.classListId,
    "MANAGE_TIMETABLE",
  );

  await prisma.$transaction(async (tx) => {
    await tx.timetableEntry.delete({
      where: { id: entryId },
    });

    await createAuditLog(tx, {
      action: "TIMETABLE_ENTRY_DELETED",
      entityType: "TIMETABLE_ENTRY",
      entityId: entryId,
      description: `Deleted timetable entry for ${entry.unit.code}.`,
      actorId: authenticatedUser.id,
      metadata: {
        classListId: entry.classListId,
        unitId: entry.unitId,
        unitCode: entry.unit.code,
        dayOfWeek: entry.dayOfWeek,
        startTime: entry.startTime,
        endTime: entry.endTime,
        venue: entry.venue,
      },
    });
  });
}

// ============================================================
// CREATE EXAM ENTRY
// ============================================================

export async function createExamEntry(
  authenticatedUser: AuthenticatedUser,
  input: CreateExamEntryInput,
) {
  validateTimeRange(input.startTime, input.endTime);

  await requireClassManagementPermission(
    authenticatedUser,
    input.classListId,
    "MANAGE_EXAMS",
  );

  const unit = await prisma.unit.findUnique({
    where: { id: input.unitId },
    select: {
      id: true,
      code: true,
      name: true,
      classListId: true,
    },
  });

  if (!unit) {
    throw new AppError(
      "Unit not found.",
      404,
      "UNIT_NOT_FOUND",
    );
  }

  if (unit.classListId !== input.classListId) {
    throw new AppError(
      "This unit does not belong to the selected class.",
      400,
      "UNIT_CLASS_MISMATCH",
    );
  }

  const examDate = new Date(input.examDate);

  if (Number.isNaN(examDate.getTime())) {
    throw new AppError(
      "Invalid examination date.",
      400,
      "INVALID_EXAM_DATE",
    );
  }

  const entry = await prisma.$transaction(async (tx) => {
    const created = await tx.examEntry.create({
      data: {
        classListId: input.classListId,
        unitId: input.unitId,
        examType: input.examType,
        examDate,
        startTime: input.startTime,
        endTime: input.endTime,
        venue: input.venue,
      },
      include: {
        unit: {
          select: {
            id: true,
            code: true,
            name: true,
          },
        },
      },
    });

    await createAuditLog(tx, {
      action: "EXAM_ENTRY_CREATED",
      entityType: "EXAM_ENTRY",
      entityId: created.id,
      description: `Created ${created.examType} examination for ${created.unit.code}.`,
      actorId: authenticatedUser.id,
      metadata: {
        classListId: created.classListId,
        unitId: created.unitId,
        unitCode: created.unit.code,
        examType: created.examType,
        examDate: created.examDate.toISOString(),
        startTime: created.startTime,
        endTime: created.endTime,
        venue: created.venue,
      },
    });

    return created;
  });

  return {
    ...entry,
    displayStatus: getExamDisplayStatus(entry),
  };
}

// ============================================================
// EXAM DISPLAY STATUS
// ============================================================

function getExamDisplayStatus(entry: {
  status: TimetableEntryStatus;
  examDate: Date;
  startTime: string;
  endTime: string;
}): TimetableDisplayStatus {
  if (entry.status === TimetableEntryStatus.BOUNCED) {
    return "BOUNCED";
  }

  if (entry.status === TimetableEntryStatus.CANCELLED) {
    return "CANCELLED";
  }

  if (entry.status === TimetableEntryStatus.RESCHEDULED) {
    return "RESCHEDULED";
  }

  const now = new Date();
  const examDate = new Date(entry.examDate);

  const sameDay =
    now.getFullYear() === examDate.getFullYear() &&
    now.getMonth() === examDate.getMonth() &&
    now.getDate() === examDate.getDate();

  if (now < examDate && !sameDay) {
    return "UPCOMING";
  }

  if (!sameDay) {
    return "COMPLETED";
  }

  const currentMinutes =
    now.getHours() * 60 + now.getMinutes();

  const start = timeToMinutes(entry.startTime);
  const end = timeToMinutes(entry.endTime);

  if (currentMinutes < start) {
    return "UPCOMING";
  }

  if (currentMinutes >= start && currentMinutes < end) {
    return "ONGOING";
  }

  return "COMPLETED";
}

// ============================================================
// GET FULL CLASS EXAM TIMETABLE
// ============================================================

export async function getClassExamTimetable(
  authenticatedUser: AuthenticatedUser,
  classListId: string,
) {
  const access = await authorizeClassScheduleAccess(
    authenticatedUser,
    classListId,
    "MANAGE_EXAMS",
    "You do not have access to this exam timetable.",
    "EXAM_TIMETABLE_ACCESS_DENIED",
  );

  const catEnabled = await isClassServiceEnabled(classListId, "catTimetableEnabled");
  const examEnabled = await isClassServiceEnabled(classListId, "examTimetableEnabled");
  if (!access.canManage && !catEnabled && !examEnabled) {
    throw new AppError("Examination information has not been made available yet.", 404, "EXAM_TIMETABLE_UNAVAILABLE");
  }

  const entries = await prisma.examEntry.findMany({
    where: {
      classListId,
      examType: {
        in: access.canManage
          ? ["CAT" as const, "END_SEMESTER" as const, "SUPPLEMENTARY" as const]
          : [
              ...(catEnabled ? ["CAT" as const] : []),
              ...(examEnabled ? ["END_SEMESTER" as const, "SUPPLEMENTARY" as const] : []),
            ],
      },
    },
    include: {
      unit: {
        select: {
          id: true,
          code: true,
          name: true,
        },
      },
    },
    orderBy: [
      { examDate: "asc" },
      { startTime: "asc" },
    ],
  });

  return entries.map((entry) => ({
    ...entry,
    displayStatus: getExamDisplayStatus(entry),
  }));
}

// ============================================================
// GET TODAY'S PERSONAL EXAMS
// ============================================================

export async function getTodayExams(userId: string) {
  const student = await prisma.studentProfile.findUnique({
    where: { userId },
    select: {
      eligibleStudent: {
        select: {
          classListId: true,
        },
      },
    },
  });

  if (!student) {
    throw new AppError(
      "This endpoint returns a student's personal exams. To view a selected class, use GET /api/timetable/exams/class/:classListId.",
      403,
      "STUDENT_EXAM_TIMETABLE_ACCESS_REQUIRED",
    );
  }

  const classListId = student.eligibleStudent.classListId;
  const catEnabled = await isClassServiceEnabled(classListId, "catTimetableEnabled");
  const examEnabled = await isClassServiceEnabled(classListId, "examTimetableEnabled");
  if (!catEnabled && !examEnabled) return [];

  const now = new Date();

  const startOfDay = new Date(now);
  startOfDay.setHours(0, 0, 0, 0);

  const endOfDay = new Date(now);
  endOfDay.setHours(23, 59, 59, 999);

  const entries = await prisma.examEntry.findMany({
    where: {
      classListId,
      examType: { in: access.canManage
        ? ["CAT" as const, "END_SEMESTER" as const, "SUPPLEMENTARY" as const]
        : [...(catEnabled ? ["CAT" as const] : []), ...(examEnabled ? ["END_SEMESTER" as const, "SUPPLEMENTARY" as const] : [])] },
      examDate: {
        gte: startOfDay,
        lte: endOfDay,
      },
    },
    include: {
      unit: {
        select: {
          id: true,
          code: true,
          name: true,
        },
      },
    },
    orderBy: { startTime: "asc" },
  });

  return entries.map((entry) => ({
    ...entry,
    displayStatus: getExamDisplayStatus(entry),
  }));
}

// ============================================================
// GET SINGLE EXAM ENTRY
// ============================================================

export async function getExamEntry(
  authenticatedUser: AuthenticatedUser,
  entryId: string,
) {
  const entry = await prisma.examEntry.findUnique({
    where: { id: entryId },
    include: {
      unit: {
        select: {
          id: true,
          code: true,
          name: true,
        },
      },
      classList: {
        select: {
          id: true,
        },
      },
    },
  });

  if (!entry) {
    throw new AppError(
      "Exam entry not found.",
      404,
      "EXAM_ENTRY_NOT_FOUND",
    );
  }

  const access = await authorizeClassScheduleAccess(
    authenticatedUser,
    entry.classList.id,
    "MANAGE_EXAMS",
    "You do not have access to this exam entry.",
    "EXAM_TIMETABLE_ACCESS_DENIED",
  );

  const requiredAvailability = entry.examType === "CAT" ? "catTimetableEnabled" : "examTimetableEnabled";
  if (!access.canManage && !(await isClassServiceEnabled(entry.classList.id, requiredAvailability))) {
    throw new AppError("This examination information has not been made available yet.", 404, "EXAM_TIMETABLE_UNAVAILABLE");
  }

  return {
    ...entry,
    displayStatus: getExamDisplayStatus(entry),
  };
}

// ============================================================
// UPDATE EXAM ENTRY
// ============================================================

export async function updateExamEntry(
  authenticatedUser: AuthenticatedUser,
  entryId: string,
  input: UpdateExamEntryInput,
) {
  const existing = await prisma.examEntry.findUnique({
    where: { id: entryId },
  });

  if (!existing) {
    throw new AppError(
      "Exam entry not found.",
      404,
      "EXAM_ENTRY_NOT_FOUND",
    );
  }

  await requireClassManagementPermission(
    authenticatedUser,
    existing.classListId,
    "MANAGE_EXAMS",
  );

  const startTime = input.startTime ?? existing.startTime;
  const endTime = input.endTime ?? existing.endTime;

  validateTimeRange(startTime, endTime);

  if (input.unitId) {
    const unit = await prisma.unit.findUnique({
      where: { id: input.unitId },
      select: {
        classListId: true,
      },
    });

    if (!unit) {
      throw new AppError(
        "Unit not found.",
        404,
        "UNIT_NOT_FOUND",
      );
    }

    if (unit.classListId !== existing.classListId) {
      throw new AppError(
        "This unit does not belong to the selected class.",
        400,
        "UNIT_CLASS_MISMATCH",
      );
    }
  }

  const examDate = input.examDate
    ? new Date(input.examDate)
    : existing.examDate;

  if (Number.isNaN(examDate.getTime())) {
    throw new AppError(
      "Invalid examination date.",
      400,
      "INVALID_EXAM_DATE",
    );
  }

  const entry = await prisma.$transaction(async (tx) => {
    const updated = await tx.examEntry.update({
      where: { id: entryId },
      data: {
        ...(input.unitId !== undefined && {
          unitId: input.unitId,
        }),
        ...(input.examType !== undefined && {
          examType: input.examType,
        }),
        ...(input.examDate !== undefined && {
          examDate,
        }),
        ...(input.startTime !== undefined && {
          startTime: input.startTime,
        }),
        ...(input.endTime !== undefined && {
          endTime: input.endTime,
        }),
        ...(input.venue !== undefined && {
          venue: input.venue,
        }),
        ...(input.status !== undefined && {
          status: input.status,
        }),
        ...(input.statusNote !== undefined && {
          statusNote: input.statusNote,
        }),
      },
      include: {
        unit: {
          select: {
            id: true,
            code: true,
            name: true,
          },
        },
      },
    });

    const hasChanges =
      existing.unitId !== updated.unitId ||
      existing.examType !== updated.examType ||
      existing.examDate.getTime() !== updated.examDate.getTime() ||
      existing.startTime !== updated.startTime ||
      existing.endTime !== updated.endTime ||
      existing.venue !== updated.venue ||
      existing.status !== updated.status ||
      existing.statusNote !== updated.statusNote;

    if (hasChanges) {
      await createAuditLog(tx, {
        action: "EXAM_ENTRY_UPDATED",
        entityType: "EXAM_ENTRY",
        entityId: updated.id,
        description: `Updated examination schedule for ${updated.unit.code}.`,
        actorId: authenticatedUser.id,
        metadata: {
          previous: {
            unitId: existing.unitId,
            examType: existing.examType,
            examDate: existing.examDate.toISOString(),
            startTime: existing.startTime,
            endTime: existing.endTime,
            venue: existing.venue,
            status: existing.status,
            statusNote: existing.statusNote,
          },
          updated: {
            unitId: updated.unitId,
            examType: updated.examType,
            examDate: updated.examDate.toISOString(),
            startTime: updated.startTime,
            endTime: updated.endTime,
            venue: updated.venue,
            status: updated.status,
            statusNote: updated.statusNote,
          },
        },
      });
    }

    return updated;
  });

  return {
    ...entry,
    displayStatus: getExamDisplayStatus(entry),
  };
}

// ============================================================
// DELETE EXAM ENTRY
// ============================================================

export async function deleteExamEntry(
  authenticatedUser: AuthenticatedUser,
  entryId: string,
) {
  const entry = await prisma.examEntry.findUnique({
    where: { id: entryId },
    include: {
      unit: {
        select: {
          code: true,
          name: true,
        },
      },
    },
  });

  if (!entry) {
    throw new AppError(
      "Exam entry not found.",
      404,
      "EXAM_ENTRY_NOT_FOUND",
    );
  }

  await requireClassManagementPermission(
    authenticatedUser,
    entry.classListId,
    "MANAGE_EXAMS",
  );

  await prisma.$transaction(async (tx) => {
    await tx.examEntry.delete({
      where: { id: entryId },
    });

    await createAuditLog(tx, {
      action: "EXAM_ENTRY_DELETED",
      entityType: "EXAM_ENTRY",
      entityId: entryId,
      description: `Deleted examination schedule for ${entry.unit.code}.`,
      actorId: authenticatedUser.id,
      metadata: {
        classListId: entry.classListId,
        unitId: entry.unitId,
        unitCode: entry.unit.code,
        examType: entry.examType,
        examDate: entry.examDate.toISOString(),
        startTime: entry.startTime,
        endTime: entry.endTime,
        venue: entry.venue,
      },
    });
  });
}
