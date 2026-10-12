
import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/AppError";

import type {
  CreateAcademicYearInput,
  CreateFacultyInput,
  CreateProgrammeInput,
  RegisterClassInput,
  EligibleStudentRow,
  EligibleStudentsUpload,
} from "./academics.validator";

// =====================================================
// CONSTANTS
// =====================================================

const CLASS_REP_ROLE = "CLASS_REP";

// =====================================================
// ACADEMIC YEAR HELPERS
// Academic year: September to August.
// Example: October 2026 -> 2026/2027.
// =====================================================

function getAcademicYearForDate(date = new Date()) {
  const year = date.getFullYear();
  const month = date.getMonth();

  const startYear = month >= 8 ? year : year - 1;
  const endYear = startYear + 1;

  return {
    name: `${startYear}/${endYear}`,
    startYear,
    endYear,
  };
}

async function getOrCreateCurrentAcademicYear() {
  const academicYear = getAcademicYearForDate();

  return prisma.academicYear.upsert({
    where: {
      startYear_endYear: {
        startYear: academicYear.startYear,
        endYear: academicYear.endYear,
      },
    },
    update: {},
    create: academicYear,
  });
}

// =====================================================
// REPRESENTATIVE VALIDATION
// =====================================================

async function requireClassRepresentative(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { organizationRoles: true },
  });

  if (!user) {
    throw new AppError("User not found.", 404, "USER_NOT_FOUND");
  }

  const isRepresentative = user.organizationRoles.some(
    (item) => item.role === CLASS_REP_ROLE
  );

  if (!isRepresentative) {
    throw new AppError(
      "You must be a class representative to perform this action.",
      403,
      "CLASS_REP_REQUIRED"
    );
  }

  return user;
}

async function requireOwnedClassList(
  classListId: string,
  representativeId: string
) {
  const classList = await prisma.classList.findUnique({
    where: { id: classListId },
  });

  if (!classList) {
    throw new AppError(
      "Class list not found.",
      404,
      "CLASS_LIST_NOT_FOUND"
    );
  }

  if (classList.representativeId !== representativeId) {
    throw new AppError(
      "You can only manage your own class.",
      403,
      "CLASS_OWNERSHIP_REQUIRED"
    );
  }

  return classList;
}

// =====================================================
// FACULTIES
// =====================================================

export async function createFaculty(data: CreateFacultyInput) {
  return prisma.faculty.create({
    data: {
      name: data.name.trim(),
      code: data.code.trim().toUpperCase(),
    },
  });
}

export async function getFaculties() {
  return prisma.faculty.findMany({
    include: { programmes: true },
    orderBy: { name: "asc" },
  });
}

// =====================================================
// PROGRAMMES
// =====================================================

export async function createProgramme(data: CreateProgrammeInput) {
  const faculty = await prisma.faculty.findUnique({
    where: { id: data.facultyId },
  });

  if (!faculty) {
    throw new AppError(
      "The specified faculty does not exist.",
      404,
      "FACULTY_NOT_FOUND"
    );
  }

  return prisma.programme.create({
    data: {
      name: data.name.trim(),
      code: data.code.trim().toUpperCase(),
      facultyId: data.facultyId,
    },
    include: { faculty: true },
  });
}

export async function getProgrammes() {
  return prisma.programme.findMany({
    include: { faculty: true },
    orderBy: { name: "asc" },
  });
}

// =====================================================
// ACADEMIC YEARS
// =====================================================

export async function createAcademicYear(
  data: CreateAcademicYearInput
) {
  if (data.endYear !== data.startYear + 1) {
    throw new AppError(
      "End year must be exactly one year after start year.",
      400,
      "INVALID_ACADEMIC_YEAR"
    );
  }

  return prisma.academicYear.upsert({
    where: {
      startYear_endYear: {
        startYear: data.startYear,
        endYear: data.endYear,
      },
    },
    update: {
      name: data.name.trim(),
    },
    create: {
      name: data.name.trim(),
      startYear: data.startYear,
      endYear: data.endYear,
    },
  });
}

export async function getAcademicYears() {
  return prisma.academicYear.findMany({
    orderBy: { startYear: "desc" },
  });
}

// =====================================================
// CLASS REGISTRATION
// =====================================================

/**
 * The representative selects a programme, year of study,
 * and semester. The backend determines the academic year
 * and assigns the authenticated representative.
 */
export async function registerClass(
  representativeId: string,
  data: RegisterClassInput
) {
  await requireClassRepresentative(representativeId);

  // A representative can register only one class.
  const existingRepresentativeClass =
    await prisma.classList.findUnique({
      where: { representativeId },
    });

  if (existingRepresentativeClass) {
    throw new AppError(
      "You have already registered a class.",
      409,
      "REPRESENTATIVE_ALREADY_REGISTERED"
    );
  }

  const programme = await prisma.programme.findUnique({
    where: { id: data.programmeId },
    include: { faculty: true },
  });

  if (!programme) {
    throw new AppError(
      "The specified programme does not exist.",
      404,
      "PROGRAMME_NOT_FOUND"
    );
  }

  const academicYear = await getOrCreateCurrentAcademicYear();

  const existingClass = await prisma.classList.findUnique({
    where: {
      programmeId_academicYearId_yearOfStudy_semester: {
        programmeId: data.programmeId,
        academicYearId: academicYear.id,
        yearOfStudy: data.yearOfStudy,
        semester: data.semester,
      },
    },
  });

  if (existingClass) {
    throw new AppError(
      "A class already exists for this programme, academic year, year of study, and semester.",
      409,
      "CLASS_ALREADY_EXISTS"
    );
  }

  try {
    return await prisma.classList.create({
      data: {
        programmeId: data.programmeId,
        academicYearId: academicYear.id,
        yearOfStudy: data.yearOfStudy,
        semester: data.semester,
        representativeId,
        status: "APPROVED",
      },
      include: {
        programme: {
          include: { faculty: true },
        },
        academicYear: true,
        representative: {
          select: { id: true, name: true },
        },
      },
    });
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2002"
    ) {
      throw new AppError(
        "This representative or class has already been registered.",
        409,
        "CLASS_REGISTRATION_CONFLICT"
      );
    }

    throw error;
  }
}

// =====================================================
// CLASS LISTS
// =====================================================

export async function getClassLists() {
  return prisma.classList.findMany({
    include: {
      programme: {
        include: { faculty: true },
      },
      academicYear: true,
      representative: {
        select: { id: true, name: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function getClassListById(id: string) {
  const classList = await prisma.classList.findUnique({
    where: { id },
    include: {
      programme: {
        include: { faculty: true },
      },
      academicYear: true,
      representative: {
        select: { id: true, name: true },
      },
      eligibleStudents: {
        orderBy: { name: "asc" },
      },
    },
  });

  if (!classList) {
    throw new AppError(
      "Class list not found.",
      404,
      "CLASS_LIST_NOT_FOUND"
    );
  }

  return classList;
}

export async function getMyClass(representativeId: string) {
  await requireClassRepresentative(representativeId);

  return prisma.classList.findUnique({
    where: { representativeId },
    include: {
      programme: {
        include: { faculty: true },
      },
      academicYear: true,
      eligibleStudents: {
        orderBy: { name: "asc" },
      },
      timetableEntries: true,
      examEntries: true,
    },
  });
}

// =====================================================
// ELIGIBLE STUDENTS
// =====================================================

export async function createEligibleStudent(
  classListId: string,
  representativeId: string,
  data: EligibleStudentRow
) {
  await requireClassRepresentative(representativeId);
  await requireOwnedClassList(classListId, representativeId);

  const registrationNumber =
    data.registrationNumber.trim().toUpperCase();

  const existingStudent = await prisma.eligibleStudent.findUnique({
    where: { registrationNumber },
  });

  if (existingStudent) {
    throw new AppError(
      "This registration number already exists.",
      409,
      "REGISTRATION_NUMBER_EXISTS"
    );
  }

  return prisma.eligibleStudent.create({
    data: {
      registrationNumber,
      name: data.name.trim(),
      classListId,
    },
  });
}

// =====================================================
// BULK ELIGIBLE STUDENT UPLOAD
// =====================================================

export async function uploadEligibleStudents(
  classListId: string,
  representativeId: string,
  students: EligibleStudentsUpload
) {
  await requireClassRepresentative(representativeId);
  await requireOwnedClassList(classListId, representativeId);

  const normalizedStudents = students.map((student) => ({
    registrationNumber:
      student.registrationNumber.trim().toUpperCase(),
    name: student.name.trim(),
  }));

  const registrationNumbers = normalizedStudents.map(
    (student) => student.registrationNumber
  );

  // Detect duplicates inside the uploaded file.
  const uniqueRegistrationNumbers = new Set(registrationNumbers);

  if (uniqueRegistrationNumbers.size !== registrationNumbers.length) {
    throw new AppError(
      "The uploaded file contains duplicate registration numbers.",
      400,
      "DUPLICATE_REGISTRATION_NUMBERS"
    );
  }

  // Detect registration numbers already in the database.
  const existingStudents = await prisma.eligibleStudent.findMany({
    where: {
      registrationNumber: { in: registrationNumbers },
    },
    select: { registrationNumber: true },
  });

  if (existingStudents.length > 0) {
    const duplicates = existingStudents
      .map((student) => student.registrationNumber)
      .join(", ");

    throw new AppError(
      `The following registration numbers already exist: ${duplicates}`,
      409,
      "STUDENTS_ALREADY_EXIST"
    );
  }

  const result = await prisma.eligibleStudent.createMany({
    data: normalizedStudents.map((student) => ({
      ...student,
      classListId,
    })),
  });

  return { count: result.count };
}
