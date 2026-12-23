

import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/AppError";
import { createAuditLog } from "../audit-logs/audit-logs.writer";
import {
  OrganizationRole,
  PlatformRole,
} from "../../generated/prisma/client";

import type {
  UserDirectoryQuery,
} from "./user-role.validator";

// ==========================================
// GET USERS - SUPER ADMIN DIRECTORY
// ==========================================

export async function getUsers(
  query: UserDirectoryQuery
) {
  const {
    search,
    platformRole,
    organizationRole,
    page,
    limit,
  } = query;

  const where = {
    ...(platformRole && {
      platformRole,
    }),

    ...(organizationRole && {
      organizationRoles: {
        some: {
          role: organizationRole,
        },
      },
    }),

    ...(search && {
      OR: [
        {
          name: {
            contains: search,
            mode: "insensitive" as const,
          },
        },
        {
          email: {
            contains: search,
            mode: "insensitive" as const,
          },
        },
        {
          studentProfile: {
            is: {
              eligibleStudent: {
                is: {
                  registrationNumber: {
                    contains: search,
                    mode: "insensitive" as const,
                  },
                },
              },
            },
          },
        },
      ],
    }),
  };

  const skip = (page - 1) * limit;

  const [users, total] = await prisma.$transaction([
    prisma.user.findMany({
      where,

      select: {
        id: true,
        name: true,
        email: true,
        platformRole: true,
        createdAt: true,

        organizationRoles: {
          select: {
            id: true,
            role: true,
            createdAt: true,
          },
        },

        studentProfile: {
          select: {
            id: true,
            status: true,

            eligibleStudent: {
              select: {
                registrationNumber: true,
                name: true,
              },
            },
          },
        },

        representedClass: {
          select: {
            id: true,
            yearOfStudy: true,
            semester: true,
            status: true,
          },
        },

        classAssistantAssignments: {
          select: {
            id: true,
            classListId: true,
            permissions: true,
            isActive: true,
            appointedAt: true,
            revokedAt: true,

            classList: {
              select: {
                id: true,
                yearOfStudy: true,
                semester: true,
              },
            },
          },
        },
      },

      orderBy: {
        createdAt: "desc",
      },

      skip,
      take: limit,
    }),

    prisma.user.count({
      where,
    }),
  ]);

  return {
    users,

    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      hasNextPage: page * limit < total,
      hasPreviousPage: page > 1,
    },
  };
}

// ==========================================
// ASSIGN ORGANIZATIONAL ROLE
// ==========================================


export async function assignOrganizationRole(
  userId: string,
  role: OrganizationRole,
  actorId: string,
  classListId?: string
) {
  return prisma.$transaction(async (tx) => {
    // 1. Verify that the user exists.
    const user = await tx.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
      },
    });

    if (!user) {
      throw new AppError(
        "User not found.",
        404,
        "USER_NOT_FOUND"
      );
    }

    // 2. Prevent duplicate organizational roles.
    const existingRole =
      await tx.userOrganizationRole.findUnique({
        where: {
          userId_role: {
            userId,
            role,
          },
        },
      });

    if (existingRole) {
      throw new AppError(
        "User already has this organizational role.",
        409,
        "ROLE_ALREADY_ASSIGNED"
      );
    }

    // 3. Validate optional class assignment.
    if (classListId && role !== "CLASS_REP") {
      throw new AppError(
        "A class can only be assigned when granting CLASS_REP.",
        400,
        "INVALID_CLASS_ASSIGNMENT"
      );
    }

    if (classListId) {
      // Verify that the class exists and is not already
      // assigned to another representative.
      const classList = await tx.classList.findUnique({
        where: {
          id: classListId,
        },
        select: {
          id: true,
          representativeId: true,
        },
      });

      if (!classList) {
        throw new AppError(
          "Class not found.",
          404,
          "CLASS_NOT_FOUND"
        );
      }

      if (classList.representativeId) {
        throw new AppError(
          "This class already has a Class Representative.",
          409,
          "CLASS_ALREADY_HAS_REPRESENTATIVE"
        );
      }

      // A representative must be an active, eligible
      // student belonging to the selected class.
      const studentProfile =
        await tx.studentProfile.findFirst({
          where: {
            userId,
            status: "ACTIVE",
            eligibleStudent: {
              is: {
                classListId,
                eligibilityStatus: "ELIGIBLE",
              },
            },
          },
          select: {
            id: true,
          },
        });

      if (!studentProfile) {
        throw new AppError(
          "The selected user must be an active eligible student in this class.",
          400,
          "INVALID_CLASS_REPRESENTATIVE"
        );
      }

      // A user can represent only one class.
      const existingRepresentation =
        await tx.classList.findFirst({
          where: {
            representativeId: userId,
          },
          select: {
            id: true,
          },
        });

      if (existingRepresentation) {
        throw new AppError(
          "This user is already a representative of another class.",
          409,
          "USER_ALREADY_CLASS_REP"
        );
      }

      // A class assistant cannot simultaneously become
      // the main representative.
      const existingAssistant =
        await tx.classAssistant.findUnique({
          where: {
            userId,
          },
          select: {
            id: true,
            isActive: true,
          },
        });

      if (existingAssistant?.isActive) {
        throw new AppError(
          "Revoke this user's assistant appointment before appointing them as a Class Representative.",
          409,
          "USER_IS_ACTIVE_CLASS_ASSISTANT"
        );
      }
    }

    // 4. Create the organizational role.
    const assignedRole =
      await tx.userOrganizationRole.create({
        data: {
          userId,
          role,
        },
      });

    // 5. Optionally assign the selected class.
    if (classListId) {
      await tx.classList.update({
        where: {
          id: classListId,
        },
        data: {
          representativeId: userId,
        },
      });
    }


        await createAuditLog(tx, {
      action: "ORGANIZATION_ROLE_ASSIGNED",
      entityType: "USER",
      entityId: userId,
      description: `Organizational role ${role} assigned to user ${userId}.`,
      actorId,
      metadata: {
        role,
        classListId: classListId ?? null,
      },
    });

    return {
      role: assignedRole,
      classAssignment: classListId
        ? {
            classListId,
            representativeId: userId,
          }
        : null,
    };
  });
}


// ==========================================
// REMOVE ORGANIZATIONAL ROLE
// ==========================================

export async function removeOrganizationRole(
  userId: string,
  role: OrganizationRole,
  actorId: string
) {
  return prisma.$transaction(async (tx) => {
    const existingRole = await tx.userOrganizationRole.findUnique({
      where: {
        userId_role: {
          userId,
          role,
        },
      },
    });

    if (!existingRole) {
      throw new AppError(
        "User does not have this organizational role.",
        404,
        "ROLE_NOT_ASSIGNED"
      );
    }

    const removedRole = await tx.userOrganizationRole.delete({
      where: {
        userId_role: {
          userId,
          role,
        },
      },
    });

    await createAuditLog(tx, {
      action: "ORGANIZATION_ROLE_REMOVED",
      entityType: "USER",
      entityId: userId,
      description: `Organizational role ${role} removed from user ${userId}.`,
      actorId,
      metadata: {
        role,
      },
    });

    return removedRole;
  });
}

// ==========================================
// UPDATE PLATFORM ROLE
// ==========================================

export async function updatePlatformRole(
  userId: string,
  platformRole: PlatformRole,
  actorId: string
) {
  return prisma.$transaction(async (tx) => {
    const user = await tx.user.findUnique({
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

    if (user.platformRole === platformRole) {
      throw new AppError(
        `User already has the ${platformRole} platform role.`,
        409,
        "PLATFORM_ROLE_ALREADY_ASSIGNED"
      );
    }

    if (
      user.platformRole === "SUPER_ADMIN" &&
      platformRole !== "SUPER_ADMIN"
    ) {
      const superAdminCount = await tx.user.count({
        where: {
          platformRole: "SUPER_ADMIN",
        },
      });

      if (superAdminCount <= 1) {
        throw new AppError(
          "You cannot demote the last remaining Super Admin.",
          409,
          "LAST_SUPER_ADMIN"
        );
      }
    }

    const updatedUser = await tx.user.update({
      where: { id: userId },
      data: { platformRole },
      select: {
        id: true,
        platformRole: true,
      },
    });

    await createAuditLog(tx, {
      action:
        platformRole === "ADMIN"
          ? "ADMIN_PROMOTED"
          : "PLATFORM_ROLE_UPDATED",
      entityType: "USER",
      entityId: userId,
      description: `Platform role changed from ${user.platformRole} to ${platformRole} for user ${userId}.`,
      actorId,
      metadata: {
        previousRole: user.platformRole,
        newRole: platformRole,
      },
    });

    return updatedUser;
  });
}
