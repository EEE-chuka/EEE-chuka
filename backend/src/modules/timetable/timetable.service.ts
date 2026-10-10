import {
  DayOfWeek,
  PlatformRole,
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

  if (now < start) {
    return "UPCOMING";
  }

  if (now >= start && now < end) {
    return "ONGOING";
  }

  return "COMPLETED";
}

// ============================================================
// AUTHORIZATION
// ============================================================

async function isSuperAdmin(userId: string): Promise<boolean> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { platformRole: true },
  });

  return user?.platformRole === PlatformRole.SUPER_ADMIN;
}

async function verifyClassRepresentative(
  userId: string,
  classListId: string,
) {
  const classList = await prisma.classList.findUnique({
    where: { id: classListId },
    select: {
      id: true,
      representativeId: true,
    },
  });

  if (!classList) {
    throw new AppError(
      "Class list not found.",
      404,
      "CLASS_LIST_NOT_FOUND",
    );
  }

  if (await isSuperAdmin(userId)) {
    return classList;
  }

  if (classList.representativeId !== userId) {
    throw new AppError(
      "You are not authorized to manage this class timetable.",
      403,
      "CLASS_REPRESENTATIVE_ACCESS_DENIED",
    );
  }

  return classList;
}

// ============================================================
// CREATE TIMETABLE ENTRY
// ============================================================

export async function createTimetableEntry(
  userId: string,
  input: CreateTimetableEntryInput,
) {
  validateTimeRange(input.startTime, input.endTime);

  await verifyClassRepresentative(userId, input.classListId);

  const unit = await prisma.unit.findUnique({
    where: { id: input.unitId },
    select: {
      id: true,
      code: true,
      name: true,
      programmeId: true,
      yearOfStudy: true,
      semester: true,
    },
  });

  if (!unit) {
    throw new AppError(
      "Unit not found.",
      404,
      "UNIT_NOT_FOUND",
    );
  }

  const classList = await prisma.classList.findUnique({
    where: { id: input.classListId },
    select: {
      programmeId: true,
      yearOfStudy: true,
      semester: true,
    },
  });

  if (!classList) {
    throw new AppError(
      "Class list not found.",
      404,
      "CLASS_LIST_NOT_FOUND",
    );
  }

  if (
    unit.programmeId !== classList.programmeId ||
    unit.yearOfStudy !== classList.yearOfStudy ||
    unit.semester !== classList.semester
  ) {
    throw new AppError(
      "This unit does not belong to the selected class.",
      400,
      "UNIT_CLASS_MISMATCH",
    );
  }

  const entry = await prisma.timetableEntry.create({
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

  return {
    ...entry,
    displayStatus: getDisplayStatus(entry),
  };
}

// ============================================================
// GET FULL CLASS TIMETABLE
// ============================================================

export async function getClassTimetable(
  userId: string,
  classListId: string,
) {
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

  const classList = await prisma.classList.findUnique({
    where: { id: classListId },
    select: {
      id: true,
      representativeId: true,
    },
  });

  if (!classList) {
    throw new AppError(
      "Class list not found.",
      404,
      "CLASS_LIST_NOT_FOUND",
    );
  }

  const isClassRep = classList.representativeId === userId;
  const isStudent =
    student?.eligibleStudent.classListId === classListId;
  const isAdmin = await isSuperAdmin(userId);

  if (!isAdmin && !isClassRep && !isStudent) {
    throw new AppError(
      "You do not have access to this class timetable.",
      403,
      "TIMETABLE_ACCESS_DENIED",
    );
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
  userId: string,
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
          representativeId: true,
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

  const isClassRep =
    entry.classList.representativeId === userId;

  const isStudent =
    student?.eligibleStudent.classListId === entry.classList.id;

  const isAdmin = await isSuperAdmin(userId);

  if (!isAdmin && !isClassRep && !isStudent) {
    throw new AppError(
      "You do not have access to this timetable entry.",
      403,
      "TIMETABLE_ACCESS_DENIED",
    );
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
  userId: string,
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

  await verifyClassRepresentative(
    userId,
    existing.classListId,
  );

  const startTime = input.startTime ?? existing.startTime;
  const endTime = input.endTime ?? existing.endTime;

  validateTimeRange(startTime, endTime);

  if (input.unitId) {
    const unit = await prisma.unit.findUnique({
      where: { id: input.unitId },
      select: {
        programmeId: true,
        yearOfStudy: true,
        semester: true,
      },
    });

    if (!unit) {
      throw new AppError(
        "Unit not found.",
        404,
        "UNIT_NOT_FOUND",
      );
    }

    const classList = await prisma.classList.findUnique({
      where: { id: existing.classListId },
      select: {
        programmeId: true,
        yearOfStudy: true,
        semester: true,
      },
    });

    if (
      !classList ||
      unit.programmeId !== classList.programmeId ||
      unit.yearOfStudy !== classList.yearOfStudy ||
      unit.semester !== classList.semester
    ) {
      throw new AppError(
        "This unit does not belong to the selected class.",
        400,
        "UNIT_CLASS_MISMATCH",
      );
    }
  }

  const entry = await prisma.timetableEntry.update({
    where: { id: entryId },
    data: {
      ...(input.unitId !== undefined && {
        unitId: input.unitId,
      }),
      ...(input.dayOfWeek !== undefined && {
        dayOfWeek: input.dayOfWeek,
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
      ...(input.lecturer !== undefined && {
        lecturer: input.lecturer,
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

  return {
    ...entry,
    displayStatus: getDisplayStatus(entry),
  };
}

// ============================================================
// DELETE TIMETABLE ENTRY
// ============================================================

export async function deleteTimetableEntry(
  userId: string,
  entryId: string,
) {
  const entry = await prisma.timetableEntry.findUnique({
    where: { id: entryId },
  });

  if (!entry) {
    throw new AppError(
      "Timetable entry not found.",
      404,
      "TIMETABLE_ENTRY_NOT_FOUND",
    );
  }

  await verifyClassRepresentative(
    userId,
    entry.classListId,
  );

  await prisma.timetableEntry.delete({
    where: { id: entryId },
  });
}

// ============================================================
// CREATE EXAM ENTRY
// ============================================================

export async function createExamEntry(
  userId: string,
  input: CreateExamEntryInput,
) {
  validateTimeRange(input.startTime, input.endTime);

  await verifyClassRepresentative(
    userId,
    input.classListId,
  );

  const unit = await prisma.unit.findUnique({
    where: { id: input.unitId },
    select: {
      id: true,
      code: true,
      name: true,
      programmeId: true,
      yearOfStudy: true,
      semester: true,
    },
  });

  if (!unit) {
    throw new AppError(
      "Unit not found.",
      404,
      "UNIT_NOT_FOUND",
    );
  }

  const classList = await prisma.classList.findUnique({
    where: { id: input.classListId },
    select: {
      programmeId: true,
      yearOfStudy: true,
      semester: true,
    },
  });

  if (!classList) {
    throw new AppError(
      "Class list not found.",
      404,
      "CLASS_LIST_NOT_FOUND",
    );
  }

  if (
    unit.programmeId !== classList.programmeId ||
    unit.yearOfStudy !== classList.yearOfStudy ||
    unit.semester !== classList.semester
  ) {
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

  const entry = await prisma.examEntry.create({
    data: {
      classListId: input.classListId,
      unitId: input.unitId,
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
  userId: string,
  classListId: string,
) {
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

  const classList = await prisma.classList.findUnique({
    where: { id: classListId },
    select: {
      id: true,
      representativeId: true,
    },
  });

  if (!classList) {
    throw new AppError(
      "Class list not found.",
      404,
      "CLASS_LIST_NOT_FOUND",
    );
  }

  const isClassRep =
    classList.representativeId === userId;

  const isStudent =
    student?.eligibleStudent.classListId === classListId;

  const isAdmin = await isSuperAdmin(userId);

  if (!isAdmin && !isClassRep && !isStudent) {
    throw new AppError(
      "You do not have access to this exam timetable.",
      403,
      "EXAM_TIMETABLE_ACCESS_DENIED",
    );
  }

  const entries = await prisma.examEntry.findMany({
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

  const now = new Date();

  const startOfDay = new Date(now);
  startOfDay.setHours(0, 0, 0, 0);

  const endOfDay = new Date(now);
  endOfDay.setHours(23, 59, 59, 999);

  const entries = await prisma.examEntry.findMany({
    where: {
      classListId,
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
  userId: string,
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
          representativeId: true,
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

  const isClassRep =
    entry.classList.representativeId === userId;

  const isStudent =
    student?.eligibleStudent.classListId ===
    entry.classList.id;

  const isAdmin = await isSuperAdmin(userId);

  if (!isAdmin && !isClassRep && !isStudent) {
    throw new AppError(
      "You do not have access to this exam entry.",
      403,
      "EXAM_TIMETABLE_ACCESS_DENIED",
    );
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
  userId: string,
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

  await verifyClassRepresentative(
    userId,
    existing.classListId,
  );

  const startTime = input.startTime ?? existing.startTime;
  const endTime = input.endTime ?? existing.endTime;

  validateTimeRange(startTime, endTime);

  if (input.unitId) {
    const unit = await prisma.unit.findUnique({
      where: { id: input.unitId },
      select: {
        programmeId: true,
        yearOfStudy: true,
        semester: true,
      },
    });

    if (!unit) {
      throw new AppError(
        "Unit not found.",
        404,
        "UNIT_NOT_FOUND",
      );
    }

    const classList = await prisma.classList.findUnique({
      where: { id: existing.classListId },
      select: {
        programmeId: true,
        yearOfStudy: true,
        semester: true,
      },
    });

    if (
      !classList ||
      unit.programmeId !== classList.programmeId ||
      unit.yearOfStudy !== classList.yearOfStudy ||
      unit.semester !== classList.semester
    ) {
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

  const entry = await prisma.examEntry.update({
    where: { id: entryId },
    data: {
      ...(input.unitId !== undefined && {
        unitId: input.unitId,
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

  return {
    ...entry,
    displayStatus: getExamDisplayStatus(entry),
  };
}

// ============================================================
// DELETE EXAM ENTRY
// ============================================================

export async function deleteExamEntry(
  userId: string,
  entryId: string,
) {
  const entry = await prisma.examEntry.findUnique({
    where: { id: entryId },
  });

  if (!entry) {
    throw new AppError(
      "Exam entry not found.",
      404,
      "EXAM_ENTRY_NOT_FOUND",
    );
  }

  await verifyClassRepresentative(
    userId,
    entry.classListId,
  );

  await prisma.examEntry.delete({
    where: { id: entryId },
  });
}