import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/AppError";
import type { AuthenticatedUser } from "../auth/auth.types";
import { loadClassAccessContext } from "../auth/class-access.service";
import type {
  CreateAcademicYearInput,
  CreateFacultyInput,
  CreateProgrammeInput,
  RegisterClassInput,
  EligibleStudentRow,
  EligibleStudentsUpload,
  UpdateEligibleStudentInput,
  RequestEligibilityRemovalInput,
  ReviewEligibilityRemovalInput,
  UpdateStudentStatusInput,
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


function assertCanViewAssignedClass(
  classList: {
    representativeId: string | null;
    assistants: {
      permissions: string[];
    }[];
  },
  actor: AuthenticatedUser
) {
  // Main Class Rep has full access to their class.
  if (classList.representativeId === actor.id) {
    return;
  }

  // Assistants must have VIEW_CLASS permission.
  const assistant = classList.assistants[0];

  if (!assistant?.permissions.includes("VIEW_CLASS")) {
    throw new AppError(
      "You do not have permission to view this class.",
      403,
      "CLASS_PERMISSION_REQUIRED"
    );
  }
}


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
    select: {
      id: true,
      organizationRoles: {
        where: {
          role: "CLASS_REP",
        },
        select: {
          id: true,
        },
        take: 1,
      },
    },
  });

  if (!user) {
    throw new AppError("User not found.", 404, "USER_NOT_FOUND");
  }

  if (user.organizationRoles.length === 0) {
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

async function requireClassPermissionForActor(
  actor: AuthenticatedUser,
  classListId: string,
  permission: "VIEW_CLASS" | "MANAGE_STUDENTS"
) {
  const access = await loadClassAccessContext(actor, classListId);

  if (
    access.isSuperAdmin ||
    access.isMainRepresentative ||
    access.permissions.includes(permission)
  ) {
    return access;
  }

  throw new AppError(
    "You do not have permission to perform this action.",
    403,
    "CLASS_PERMISSION_REQUIRED"
  );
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

// =====================================================
// GET CLASS LIST BY ID — AUTHORIZATION PROTECTED
// =====================================================

export async function getClassListById(
  id: string,
  actor: AuthenticatedUser
) {
  await requireClassPermissionForActor(actor, id, "VIEW_CLASS");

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
  include: {
    studentProfile: {
      select: {
        userId: true,
        status: true,
      },
    },
  },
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

export async function getMyClass(actor: AuthenticatedUser) {
  const classList = await prisma.classList.findFirst({
    where: {
      OR: [
        {
          representativeId: actor.id,
        },
        {
          assistants: {
            some: {
              userId: actor.id,
              isActive: true,
              revokedAt: null,
            },
          },
        },
      ],
    },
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
      assistants: {
        where: {
          userId: actor.id,
          isActive: true,
          revokedAt: null,
        },
        select: {
          permissions: true,
        },
      },
    },
  });

  if (!classList) {
    return null;
  }

  assertCanViewAssignedClass(classList, actor);

  const { assistants, ...classData } = classList;

  return classData;
}


export async function getMyClassOverview(
  authenticatedUser: AuthenticatedUser
) {
  const classList = await prisma.classList.findFirst({
    where: {
      OR: [
        {
          representativeId: authenticatedUser.id,
        },
        {
          assistants: {
            some: {
              userId: authenticatedUser.id,
              isActive: true,
              revokedAt: null,
            },
          },
        },
      ],
    },
    select: {
      id: true,
      representativeId: true,
      yearOfStudy: true,
      semester: true,
      status: true,

      programme: {
        select: {
          id: true,
          name: true,
          code: true,
          faculty: {
            select: {
              id: true,
              name: true,
              code: true,
            },
          },
        },
      },

      academicYear: {
        select: {
          id: true,
          name: true,
          startYear: true,
          endYear: true,
        },
      },

      assistants: {
        where: {
          userId: authenticatedUser.id,
          isActive: true,
          revokedAt: null,
        },
        select: {
          permissions: true,
        },
      },
    },
  });

  if (!classList) {
    return null;
  }

  assertCanViewAssignedClass(classList, authenticatedUser);

  const [eligibleStudentCount, totalStudentRecords] =
    await Promise.all([
      prisma.eligibleStudent.count({
        where: {
          classListId: classList.id,
          eligibilityStatus: "ELIGIBLE",
        },
      }),

      prisma.eligibleStudent.count({
        where: {
          classListId: classList.id,
        },
      }),
    ]);

  const isMainRepresentative =
    classList.representativeId === authenticatedUser.id;

  const assistant = classList.assistants[0];

  return {
    id: classList.id,
    yearOfStudy: classList.yearOfStudy,
    semester: classList.semester,
    status: classList.status,

    programme: classList.programme,
    academicYear: classList.academicYear,

    eligibleStudentCount,
    totalStudentRecords,

    isMainRepresentative,
    isAssistant: Boolean(assistant),

    permissions: assistant?.permissions ?? [],
  };
}


// =====================================================
// ELIGIBLE STUDENTS
// =====================================================

export async function createEligibleStudent(
  classListId: string,
  actor: AuthenticatedUser,
  data: EligibleStudentRow
) {
  await requireClassPermissionForActor(
    actor,
    classListId,
    "MANAGE_STUDENTS"
  );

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

// =====================================================
// ELIGIBLE STUDENT MANAGEMENT
// =====================================================

export async function updateEligibleStudent(
  eligibleStudentId: string,
  actor: AuthenticatedUser,
  data: UpdateEligibleStudentInput
) {
  const student = await prisma.eligibleStudent.findUnique({
    where: { id: eligibleStudentId },
    include: {
      studentProfile: true,
    },
  });

  if (!student) {
    throw new AppError(
      "Eligible student not found.",
      404,
      "ELIGIBLE_STUDENT_NOT_FOUND"
    );
  }

  await requireClassPermissionForActor(
    actor,
    student.classListId,
    "MANAGE_STUDENTS"
  );

  if (student.eligibilityStatus !== "ELIGIBLE") {
    throw new AppError(
      "Only currently eligible students can be edited.",
      409,
      "STUDENT_NOT_ELIGIBLE"
    );
  }

  const normalizedRegistrationNumber =
    data.registrationNumber?.trim().toUpperCase();

  // A class representative must not change the login identifier
  // of a student who has already onboarded.
  if (
    student.studentProfile &&
    normalizedRegistrationNumber &&
    normalizedRegistrationNumber !== student.registrationNumber
  ) {
    throw new AppError(
      "Registration numbers for onboarded students must be changed through an administrative process.",
      409,
      "REGISTRATION_NUMBER_CHANGE_REQUIRES_ADMIN"
    );
  }

  if (
    normalizedRegistrationNumber &&
    normalizedRegistrationNumber !== student.registrationNumber
  ) {
    const duplicate = await prisma.eligibleStudent.findUnique({
      where: { registrationNumber: normalizedRegistrationNumber },
    });

    if (duplicate) {
      throw new AppError(
        "This registration number already exists.",
        409,
        "REGISTRATION_NUMBER_EXISTS"
      );
    }
  }

  const updatedName = data.name?.trim();

  return prisma.$transaction(async (tx) => {
    const updatedStudent = await tx.eligibleStudent.update({
      where: { id: eligibleStudentId },
      data: {
        ...(updatedName ? { name: updatedName } : {}),
        ...(normalizedRegistrationNumber
          ? { registrationNumber: normalizedRegistrationNumber }
          : {}),
      },
      include: {
        studentProfile: true,
      },
    });

    // Keep the linked account's name consistent.
    if (updatedName && student.studentProfile) {
      await tx.user.update({
        where: { id: student.studentProfile.userId },
        data: { name: updatedName },
      });
    }

    return updatedStudent;
  });
}

// =====================================================
// REMOVE OR REQUEST REMOVAL OF AN ELIGIBLE STUDENT
// =====================================================

export async function removeEligibleStudent(
  eligibleStudentId: string,
  actor: AuthenticatedUser
) {
  const student = await prisma.eligibleStudent.findUnique({
    where: { id: eligibleStudentId },
    include: {
      studentProfile: true,
    },
  });

  if (!student) {
    throw new AppError(
      "Eligible student not found.",
      404,
      "ELIGIBLE_STUDENT_NOT_FOUND"
    );
  }

  await requireClassPermissionForActor(
    actor,
    student.classListId,
    "MANAGE_STUDENTS"
  );

  if (student.eligibilityStatus === "REVOKED") {
    throw new AppError(
      "This student's eligibility has already been revoked.",
      409,
      "ELIGIBILITY_ALREADY_REVOKED"
    );
  }

  // No registered student profile: remove the eligibility record.
  if (!student.studentProfile) {
    await prisma.eligibleStudent.delete({
      where: { id: eligibleStudentId },
    });

    return {
      action: "DELETED",
      message: "Student removed from the eligibility list.",
    };
  }

  // Registered student: revoke eligibility and deactivate their
  // student profile immediately, without administrative approval.
  return prisma.$transaction(async (tx) => {
    await tx.eligibleStudent.update({
      where: { id: eligibleStudentId },
      data: {
        eligibilityStatus: "REVOKED",
        revokedAt: new Date(),
      },
    });

    await tx.studentProfile.update({
      where: {
        id: student.studentProfile!.id,
      },
      data: {
        status: "INACTIVE",
      },
    });

    return {
      action: "DEACTIVATED",
      message:
        "Student removed from the class and their student profile deactivated.",
    };
  });
}

// =====================================================
// ADMINISTRATIVE AUTHORIZATION
// =====================================================

async function requireAdministrator(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      platformRole: true,
    },
  });

  if (!user) {
    throw new AppError(
      "User not found.",
      404,
      "USER_NOT_FOUND"
    );
  }

  if (
    user.platformRole !== "ADMIN" &&
    user.platformRole !== "SUPER_ADMIN"
  ) {
    throw new AppError(
      "Administrator access is required.",
      403,
      "ADMIN_ACCESS_REQUIRED"
    );
  }

  return user;
}

// =====================================================
// REVIEW ELIGIBILITY REMOVAL REQUEST
// =====================================================

export async function reviewEligibilityRemoval(
  requestId: string,
  reviewerId: string,
  data: ReviewEligibilityRemovalInput
) {
  await requireAdministrator(reviewerId);

  return prisma.$transaction(async (tx) => {
    const request = await tx.eligibilityRemovalRequest.findUnique({
      where: { id: requestId },
      include: {
        eligibleStudent: {
          include: {
            studentProfile: true,
          },
        },
      },
    });

    if (!request) {
      throw new AppError(
        "Removal request not found.",
        404,
        "REMOVAL_REQUEST_NOT_FOUND"
      );
    }

    if (request.status !== "PENDING") {
      throw new AppError(
        "This removal request has already been reviewed.",
        409,
        "REMOVAL_REQUEST_ALREADY_REVIEWED"
      );
    }

    if (data.decision === "APPROVE") {
      await tx.eligibleStudent.update({
        where: { id: request.eligibleStudentId },
        data: {
          eligibilityStatus: "REVOKED",
          revokedAt: new Date(),
        },
      });

      // Disable the linked student profile without deleting
      // the account, enrolments, or academic history.
      if (request.eligibleStudent.studentProfile) {
        await tx.studentProfile.update({
          where: {
            id: request.eligibleStudent.studentProfile.id,
          },
          data: {
            status: "INACTIVE",
          },
        });
      }
    } else {
      // Rejected requests return the student to eligible status.
      await tx.eligibleStudent.update({
        where: { id: request.eligibleStudentId },
        data: {
          eligibilityStatus: "ELIGIBLE",
          revokedAt: null,
        },
      });
    }

    return tx.eligibilityRemovalRequest.update({
      where: { id: requestId },
      data: {
        status: data.decision === "APPROVE" ? "APPROVED" : "REJECTED",
        reviewNote: data.reviewNote?.trim(),
        reviewedById: reviewerId,
        reviewedAt: new Date(),
      },
      include: {
        eligibleStudent: true,
        requestedBy: {
          select: {
            id: true,
            name: true,
          },
        },
        reviewedBy: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });
  });
}

// =====================================================
// UPDATE STUDENT ACCOUNT STATUS
// =====================================================

export async function updateStudentStatus(
  studentProfileId: string,
  administratorId: string,
  data: UpdateStudentStatusInput
) {
  await requireAdministrator(administratorId);

  const profile = await prisma.studentProfile.findUnique({
    where: { id: studentProfileId },
    include: {
      eligibleStudent: true,
    },
  });

  if (!profile) {
    throw new AppError(
      "Student profile not found.",
      404,
      "STUDENT_PROFILE_NOT_FOUND"
    );
  }

  // Do not allow manual reactivation of a student whose
  // eligibility has been permanently revoked.
  if (
    data.status === "ACTIVE" &&
    profile.eligibleStudent.eligibilityStatus === "REVOKED"
  ) {
    throw new AppError(
      "A student with revoked eligibility cannot be reactivated.",
      409,
      "ELIGIBILITY_REVOKED"
    );
  }

  return prisma.studentProfile.update({
    where: { id: studentProfileId },
    data: {
      status: data.status,
    },
  });
}
