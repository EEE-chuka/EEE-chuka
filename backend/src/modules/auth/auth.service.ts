import { prisma } from "../../lib/prisma";
import { generateToken } from "../../lib/jwt";
import { AppError } from "../../utils/AppError";
import {
  hashPassword,
  comparePassword,
} from "../../lib/password";

interface StudentOnboardingInput {
  name: string;
  registrationNumber: string;
}

interface StudentLoginInput {
  name: string;
  registrationNumber: string;
}

interface RegisterUserInput {
  name: string;
  email: string;
  password: string;
}

interface LoginUserInput {
  email: string;
  password: string;
}

/**
 * Student onboarding
 *
 * Students are verified against the EligibleStudent table.
 * A successful onboarding creates:
 *
 * User
 * ├── platformRole: USER
 * ├── organizationRole: STUDENT
 * └── StudentProfile
 */
export async function onboardStudent(
  data: StudentOnboardingInput
) {
  const { name, registrationNumber } = data;

  // 1. Find the student in the eligibility list
  const eligibleStudent =
    await prisma.eligibleStudent.findUnique({
      where: {
        registrationNumber,
      },
      include: {
        classList: {
          include: {
            programme: true,
          },
        },
        studentProfile: true,
      },
    });

  // 2. Student is not eligible
  if (!eligibleStudent) {
    throw new AppError(
      "Student is not on an approved eligibility list.",
      404,
      "STUDENT_NOT_ELIGIBLE"
    );
  }

  // 3. Verify the name
  if (
    eligibleStudent.name.trim().toLowerCase() !==
    name.trim().toLowerCase()
  ) {
    throw new AppError(
      "The name does not match the registered student.",
      400,
      "STUDENT_NAME_MISMATCH"
    );
  }

  // 4. Prevent duplicate account creation
  if (eligibleStudent.studentProfile) {
    throw new AppError(
      "This student has already created an account.",
      409,
      "STUDENT_ALREADY_REGISTERED"
    );
  }

  // 5. Create User + StudentProfile + STUDENT role atomically
  const user = await prisma.$transaction(async (tx) => {
    return tx.user.create({
      data: {
        name: eligibleStudent.name,

        // Platform-level authority
        platformRole: "USER",

        // Organizational roles
        organizationRoles: {
          create: {
            role: "STUDENT",
          },
        },

        // Student profile
        studentProfile: {
          create: {
            eligibleStudentId: eligibleStudent.id,
          },
        },
      },

      include: {
        organizationRoles: true,

        studentProfile: {
          include: {
            eligibleStudent: {
              include: {
                classList: {
                  include: {
                    programme: true,
                  },
                },
              },
            },
          },
        },
      },
    });
  });

  // 6. Generate JWT after transaction succeeds
  const token = generateToken(user.id);

  return {
    token,

    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      platformRole: user.platformRole,
      organizationRoles: user.organizationRoles.map(
        (organizationRole) => organizationRole.role
      ),
      studentProfile: user.studentProfile,
    },
  };
}

/**
 * Get currently authenticated user
 */
export async function getCurrentUser(userId: string) {
  const user = await prisma.user.findUnique({
    where: {
      id: userId,
    },

    include: {
      organizationRoles: true,

      studentProfile: {
        include: {
          eligibleStudent: {
            include: {
              classList: {
                include: {
                  programme: true,
                  academicYear: true,
                },
              },
            },
          },
        },
      },
    },
  });

  if (!user) {
    throw new AppError(
      "User account not found.",
      404,
      "USER_NOT_FOUND"
    );
  }

  return {
    id: user.id,
    name: user.name,
    email: user.email,

    platformRole: user.platformRole,

    organizationRoles: user.organizationRoles.map(
      (organizationRole) => organizationRole.role
    ),

    studentProfile: user.studentProfile,
  };
}

/**
 * Student login
 *
 * Students authenticate using:
 * - Name
 * - Registration number
 *
 * The student must already have a StudentProfile.
 */
export async function loginStudent(
  data: StudentLoginInput
) {
  const eligibleStudent =
    await prisma.eligibleStudent.findUnique({
      where: {
        registrationNumber: data.registrationNumber,
      },

      include: {
        studentProfile: true,
      },
    });

  if (!eligibleStudent) {
    throw new AppError(
      "Student is not eligible for registration.",
      401,
      "STUDENT_NOT_ELIGIBLE"
    );
  }

  // Verify name
  const namesMatch =
    eligibleStudent.name.trim().toLowerCase() ===
    data.name.trim().toLowerCase();

  if (!namesMatch) {
    throw new AppError(
      "Name does not match the registered student.",
      401,
      "STUDENT_NAME_MISMATCH"
    );
  }

  // Student must have completed onboarding
  if (!eligibleStudent.studentProfile) {
    throw new AppError(
      "Student account has not been created yet. Please complete onboarding first.",
      401,
      "STUDENT_NOT_ONBOARDED"
    );
  }

  // Find associated User
  const user = await prisma.user.findUnique({
    where: {
      id: eligibleStudent.studentProfile.userId,
    },

    include: {
      organizationRoles: true,

      studentProfile: {
        include: {
          eligibleStudent: {
            include: {
              classList: {
                include: {
                  programme: true,
                  academicYear: true,
                },
              },
            },
          },
        },
      },
    },
  });

  if (!user) {
    throw new AppError(
      "Student account not found.",
      401,
      "STUDENT_ACCOUNT_NOT_FOUND"
    );
  }

  const token = generateToken(user.id);

  return {
    token,

    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      platformRole: user.platformRole,

      organizationRoles: user.organizationRoles.map(
        (organizationRole) => organizationRole.role
      ),

      studentProfile: user.studentProfile,
    },
  };
}

/**
 * Normal user registration
 *
 * Normal users receive:
 *
 * platformRole: USER
 * organizationRoles: []
 */                               
export async function registerUser(
  data: RegisterUserInput
) {
  const existingUser = await prisma.user.findUnique({
    where: {
      email: data.email,
    },
  });

  if (existingUser) {
    throw new AppError(
      "An account with this email already exists.",
      409,
      "EMAIL_ALREADY_EXISTS"
    );
  }

  // Hash password before storing it
  const passwordHash = await hashPassword(data.password);

  const user = await prisma.user.create({
    data: {
      name: data.name,
      email: data.email,
      passwordHash,

      // Default platform authority
      platformRole: "USER",
    },

    include: {
      organizationRoles: true,
    },
  });

  const token = generateToken(user.id);

  return {
    token,

    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      platformRole: user.platformRole,

      organizationRoles: user.organizationRoles.map(
        (organizationRole) => organizationRole.role
      ),
    },
  };
}

/**
 * Normal user login
 *
 * Students do not use this endpoint because they don't
 * initially have an email/password.
 */
export async function loginUser(
  data: LoginUserInput
) {
  const user = await prisma.user.findUnique({
    where: {
      email: data.email,
    },

    include: {
      organizationRoles: true,
    },
  });

  if (!user || !user.passwordHash) {
    throw new AppError(
      "Invalid email or password.",
      401,
      "INVALID_CREDENTIALS"
    );
  }

  const passwordMatches = await comparePassword(
    data.password,
    user.passwordHash
  );

  if (!passwordMatches) {
    throw new AppError(
      "Invalid email or password.",
      401,
      "INVALID_CREDENTIALS"
    );
  }

  const token = generateToken(user.id);

  return {
    token,

    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      platformRole: user.platformRole,

      organizationRoles: user.organizationRoles.map(
        (organizationRole) => organizationRole.role
      ),
    },
  };
}