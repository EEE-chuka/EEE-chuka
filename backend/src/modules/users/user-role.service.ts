import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/AppError";
import {
  OrganizationRole,
  PlatformRole,
} from "../../generated/prisma/client";

/**
 * Assign an organizational role to a user.
 *
 * Examples:
 * STUDENT
 * CLASS_REP
 * CLUB_LEADER
 * TREASURER
 */
export async function assignOrganizationRole(
  userId: string,
  role: OrganizationRole
) {
  const user = await prisma.user.findUnique({
    where: {
      id: userId,
    },
  });

  if (!user) {
    throw new AppError(
      "User not found.",
      404,
      "USER_NOT_FOUND"
    );
  }

  const existingRole =
    await prisma.userOrganizationRole.findUnique({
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

  return prisma.userOrganizationRole.create({
    data: {
      userId,
      role,
    },
  });
}

/**
 * Remove an organizational role from a user.
 */
export async function removeOrganizationRole(
  userId: string,
  role: OrganizationRole
) {
  const existingRole =
    await prisma.userOrganizationRole.findUnique({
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

  return prisma.userOrganizationRole.delete({
    where: {
      userId_role: {
        userId,
        role,
      },
    },
  });
}

/**
 * Change a user's platform role.
 *
 * Platform roles:
 * USER
 * ADMIN
 * SUPER_ADMIN
 */
export async function updatePlatformRole(
  userId: string,
  platformRole: PlatformRole
) {
  const user = await prisma.user.findUnique({
    where: {
      id: userId,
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
    user.platformRole === platformRole
  ) {
    throw new AppError(
      `User already has the ${platformRole} platform role.`,
      409,
      "PLATFORM_ROLE_ALREADY_ASSIGNED"
    );
  }

  return prisma.user.update({
    where: {
      id: userId,
    },
    data: {
      platformRole,
    },
  });
}