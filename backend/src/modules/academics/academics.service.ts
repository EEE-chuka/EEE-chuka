import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/AppError";

import type {
  CreateAcademicYearInput,
  CreateClassListInput,
  CreateDepartmentInput,
  CreateProgrammeInput,
  CreateEligibleStudentInput,
  EligibleStudentsUpload,
} from "./academics.validator";

// =====================================================
// DEPARTMENTS
// =====================================================

export async function createDepartment(
  data: CreateDepartmentInput
) {
  return prisma.department.create({
    data: {
      name: data.name,
      code: data.code.toUpperCase(),
    },
  });
}

export async function getDepartments() {
  return prisma.department.findMany({
    orderBy: {
      name: "asc",
    },
  });
}

// =====================================================
// PROGRAMMES
// =====================================================

export async function createProgramme(
  data: CreateProgrammeInput
) {
  const department = await prisma.department.findUnique({
    where: {
      id: data.departmentId,
    },
  });

  if (!department) {
    throw new AppError(
      "The specified department does not exist.",
      404,
      "DEPARTMENT_NOT_FOUND"
    );
  }

  return prisma.programme.create({
    data: {
      name: data.name,
      code: data.code.toUpperCase(),
      departmentId: data.departmentId,
    },
  });
}

export async function getProgrammes() {
  return prisma.programme.findMany({
    include: {
      department: true,
    },
    orderBy: {
      name: "asc",
    },
  });
}

// =====================================================
// ACADEMIC YEARS
// =====================================================

export async function createAcademicYear(
  data: CreateAcademicYearInput
) {
  if (data.endYear <= data.startYear) {
    throw new AppError(
      "End year must be greater than start year.",
      400,
      "INVALID_ACADEMIC_YEAR"
    );
  }

  return prisma.academicYear.create({
    data: {
      name: data.name,
      startYear: data.startYear,
      endYear: data.endYear,
    },
  });
}

export async function getAcademicYears() {
  return prisma.academicYear.findMany({
    orderBy: {
      startYear: "desc",
    },
  });
}

// =====================================================
// CLASS LISTS
// =====================================================

export async function createClassList(
  data: CreateClassListInput
) {
  const programme = await prisma.programme.findUnique({
    where: {
      id: data.programmeId,
    },
  });

  if (!programme) {
    throw new AppError(
      "The specified programme does not exist.",
      404,
      "PROGRAMME_NOT_FOUND"
    );
  }

  const academicYear = await prisma.academicYear.findUnique({
    where: {
      id: data.academicYearId,
    },
  });

  if (!academicYear) {
    throw new AppError(
      "The specified academic year does not exist.",
      404,
      "ACADEMIC_YEAR_NOT_FOUND"
    );
  }

  return prisma.classList.create({
    data: {
      programmeId: data.programmeId,
      academicYearId: data.academicYearId,
      yearOfStudy: data.yearOfStudy,
      semester: data.semester,
    },
    include: {
      programme: true,
      academicYear: true,
    },
  });
}

export async function getClassLists() {
  return prisma.classList.findMany({
    include: {
      programme: true,
      academicYear: true,
    },
    orderBy: {
      createdAt: "desc",
    },
  });
}

export async function getClassListById(id: string) {
  const classList = await prisma.classList.findUnique({
    where: {
      id,
    },
    include: {
      programme: true,
      academicYear: true,
      eligibleStudents: true,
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

// =====================================================
// ELIGIBLE STUDENTS
// =====================================================

export async function createEligibleStudent(
  classListId: string,
  data: CreateEligibleStudentInput
) {
  const classList = await prisma.classList.findUnique({
    where: {
      id: classListId,
    },
  });

  if (!classList) {
    throw new AppError(
      "Class list not found.",
      404,
      "CLASS_LIST_NOT_FOUND"
    );
  }

  return prisma.eligibleStudent.create({
    data: {
      registrationNumber: data.registrationNumber,
      name: data.name,
      classListId,
    },
  });
}

// =====================================================
// BULK ELIGIBLE STUDENT UPLOAD
// =====================================================

export async function uploadEligibleStudents(
  classListId: string,
  students: EligibleStudentsUpload
) {
  // ---------------------------------------------
  // 1. Verify that the ClassList exists
  // ---------------------------------------------

  const classList = await prisma.classList.findUnique({
    where: {
      id: classListId,
    },
  });

  if (!classList) {
    throw new AppError(
      "Class list not found.",
      404,
      "CLASS_LIST_NOT_FOUND"
    );
  }

  // ---------------------------------------------
  // 2. Extract registration numbers
  // ---------------------------------------------

  const registrationNumbers = students.map(
    (student) => student.registrationNumber
  );

  // ---------------------------------------------
  // 3. Check duplicates inside the uploaded file
  // ---------------------------------------------

  const uniqueRegistrationNumbers = new Set(
    registrationNumbers
  );

  if (
    uniqueRegistrationNumbers.size !==
    registrationNumbers.length
  ) {
    throw new AppError(
      "The uploaded file contains duplicate registration numbers.",
      400,
      "DUPLICATE_REGISTRATION_NUMBERS"
    );
  }

  // ---------------------------------------------
  // 4. Check if any students already exist
  // ---------------------------------------------

  const existingStudents =
    await prisma.eligibleStudent.findMany({
      where: {
        registrationNumber: {
          in: registrationNumbers,
        },
      },
      select: {
        registrationNumber: true,
      },
    });

  if (existingStudents.length > 0) {
    const existingRegistrationNumbers =
      existingStudents.map(
        (student) => student.registrationNumber
      );

    throw new AppError(
      `The following registration numbers already exist: ${existingRegistrationNumbers.join(
        ", "
      )}`,
      409,
      "STUDENTS_ALREADY_EXIST"
    );
  }

  // ---------------------------------------------
  // 5. Create all eligible students
  // ---------------------------------------------

  const createdStudents =
    await prisma.eligibleStudent.createMany({
      data: students.map((student) => ({
        registrationNumber: student.registrationNumber,
        name: student.name,
        classListId,
      })),
    });

  // ---------------------------------------------
  // 6. Return operation result
  // ---------------------------------------------

  return {
    count: createdStudents.count,
  };
}