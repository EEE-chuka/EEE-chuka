
import type { ClassAssistantPermission } from "../../generated/prisma/client";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/AppError";
import type { AuthenticatedUser } from "./auth.types";
import { loadClassAccessContext } from "./class-access.service";
import { AssistantDirectoryQuery } from "./class-assitant.validator";
// =====================================================
// AVAILABLE DELEGATABLE PERMISSIONS
// =====================================================

const AVAILABLE_PERMISSIONS = [
  "VIEW_CLASS",
  "MANAGE_STUDENTS",
  "MANAGE_UNITS",
  "MANAGE_TIMETABLE",
  "MANAGE_EXAMS",
  "MANAGE_RESOURCES",
  "VIEW_EXAM_CARDS",
  "MANAGE_ASSISTANTS",
] as const satisfies readonly ClassAssistantPermission[];

type AssistantPermissionInput = ClassAssistantPermission[];

// =====================================================
// VALIDATE PERMISSIONS
// =====================================================

function validatePermissions(
  permissions: unknown
): AssistantPermissionInput {
  if (!Array.isArray(permissions)) {
    throw new AppError(
      "Permissions must be an array.",
      400,
      "INVALID_ASSISTANT_PERMISSIONS"
    );
  }

  const invalidPermissions = permissions.filter(
    (permission) =>
      !AVAILABLE_PERMISSIONS.includes(
        permission as (typeof AVAILABLE_PERMISSIONS)[number]
      )
  );

  if (invalidPermissions.length > 0) {
    throw new AppError(
      "One or more requested permissions are invalid or cannot be delegated.",
      400,
      "INVALID_ASSISTANT_PERMISSIONS"
    );
  }

  return [...new Set(permissions)] as AssistantPermissionInput;
}

// =====================================================
// VERIFY ASSISTANT MANAGEMENT AUTHORITY
// =====================================================


async function authorizeAssistantManagement(
  actor: AuthenticatedUser,
  classListId: string
) {
  const access = await loadClassAccessContext(
    actor,
    classListId
  );

  if (
    !access.isSuperAdmin &&
    !access.isMainRepresentative
  ) {
    throw new AppError(
      "Only the main Class Representative or Super Admin can manage class assistants.",
      403,
      "ASSISTANT_MANAGEMENT_DENIED"
    );
  }

  return access;
}


// =====================================================
// VERIFY DELEGATED PERMISSIONS
// =====================================================

function verifyDelegatedPermissions(
  actorAccess: Awaited<
    ReturnType<typeof loadClassAccessContext>
  >,
  requestedPermissions: AssistantPermissionInput
) {
  // Super Admin and the main Class Rep can grant
  // any available assistant permission.
  if (
    actorAccess.isSuperAdmin ||
    actorAccess.isMainRepresentative
  ) {
    return;
  }

  // Assistants can only delegate permissions they
  // already possess.
  const unauthorizedPermissions = requestedPermissions.filter(
    (permission) =>
      !actorAccess.permissions.includes(permission)
  );

  if (unauthorizedPermissions.length > 0) {
    throw new AppError(
      "You cannot grant permissions that you do not possess.",
      403,
      "CANNOT_DELEGATE_UNOWNED_PERMISSIONS"
    );
  }
}

// =====================================================
// GET CLASS ASSISTANTS
// =====================================================

export async function getClassAssistants(
  actor: AuthenticatedUser,
  classListId: string
) {
  await authorizeAssistantManagement(actor, classListId);

  return prisma.classAssistant.findMany({
    where: {
      classListId,
    },
    select: {
      id: true,
      permissions: true,
      appointedAt: true,
      updatedAt: true,
      revokedAt: true,
      isActive: true,

      user: {
        select: {
          id: true,
          name: true,
          email: true,
          studentProfile: {
            select: {
              eligibleStudent: {
                select: {
                  registrationNumber: true,
                },
              },
            },
          },
        },
      },

      appointedBy: {
        select: {
          id: true,
          name: true,
        },
      },
    },
    orderBy: {
      appointedAt: "desc",
    },
  });
}

// =====================================================
// APPOINT CLASS ASSISTANT
// =====================================================

export async function appointClassAssistant(
  actor: AuthenticatedUser,
  classListId: string,
  assistantUserId: string,
  requestedPermissions: unknown
) {
  const access = await authorizeAssistantManagement(
    actor,
    classListId
  );

  const permissions = validatePermissions(
    requestedPermissions
  );

  verifyDelegatedPermissions(access, permissions);

  // Verify that the selected student has an active
  // account and belongs to this class's eligible list.
  const studentProfile = await prisma.studentProfile.findFirst({
    where: {
      userId: assistantUserId,
      status: "ACTIVE",
      eligibleStudent: {
        is: {
          classListId,
          eligibilityStatus: "ELIGIBLE",
        },
      },
    },
    select: {
      userId: true,
    },
  });

  if (!studentProfile) {
    throw new AppError(
      "The selected user must be an active student on this class's eligible list.",
      400,
      "INVALID_CLASS_ASSISTANT"
    );
  }

  // A main Class Rep cannot also be an assistant.
  const existingRepresentative =
    await prisma.classList.findFirst({
      where: {
        representativeId: assistantUserId,
      },
      select: {
        id: true,
      },
    });

  if (existingRepresentative) {
    throw new AppError(
      "The main Class Representative cannot also be appointed as an assistant.",
      409,
      "USER_ALREADY_CLASS_REP"
    );
  }

  // Each user can have only one assistant appointment
  // because userId is unique in ClassAssistant.
  const existingAppointment =
    await prisma.classAssistant.findUnique({
      where: {
        userId: assistantUserId,
      },
    });

  if (existingAppointment) {
    if (existingAppointment.isActive) {
      throw new AppError(
        "This student is already appointed as a class assistant.",
        409,
        "ASSISTANT_ALREADY_EXISTS"
      );
    }

    if (existingAppointment.classListId !== classListId) {
      throw new AppError(
        "This student has a previous assistant appointment in another class.",
        409,
        "ASSISTANT_PREVIOUSLY_ASSIGNED"
      );
    }

    // Reactivate a previously revoked appointment
    // in the same class.
    return prisma.classAssistant.update({
      where: {
        id: existingAppointment.id,
      },
      data: {
        permissions,
        appointedById: actor.id,
        appointedAt: new Date(),
        revokedAt: null,
        isActive: true,
      },
    });
  }

  return prisma.classAssistant.create({
    data: {
      classListId,
      userId: assistantUserId,
      permissions,
      appointedById: actor.id,
    },
  });
}

// =====================================================
// UPDATE ASSISTANT PERMISSIONS
// =====================================================

export async function updateAssistantPermissions(
  actor: AuthenticatedUser,
  classListId: string,
  assistantId: string,
  requestedPermissions: unknown
) {
  const access = await authorizeAssistantManagement(
    actor,
    classListId
  );

  const permissions = validatePermissions(
    requestedPermissions
  );

  verifyDelegatedPermissions(access, permissions);

  const assistant = await prisma.classAssistant.findFirst({
    where: {
      id: assistantId,
      classListId,
      isActive: true,
      revokedAt: null,
    },
    select: {
      id: true,
    },
  });

  if (!assistant) {
    throw new AppError(
      "Active class assistant not found.",
      404,
      "CLASS_ASSISTANT_NOT_FOUND"
    );
  }

  return prisma.classAssistant.update({
    where: {
      id: assistant.id,
    },
    data: {
      permissions,
    },
  });
}

// =====================================================
// REVOKE ASSISTANT
// =====================================================

export async function revokeClassAssistant(
  actor: AuthenticatedUser,
  classListId: string,
  assistantId: string
) {
  await authorizeAssistantManagement(actor, classListId);

  const assistant = await prisma.classAssistant.findFirst({
    where: {
      id: assistantId,
      classListId,
      isActive: true,
      revokedAt: null,
    },
    select: {
      id: true,
    },
  });

  if (!assistant) {
    throw new AppError(
      "Active class assistant not found.",
      404,
      "CLASS_ASSISTANT_NOT_FOUND"
    );
  }

  return prisma.classAssistant.update({
    where: {
      id: assistant.id,
    },
    data: {
      isActive: false,
      revokedAt: new Date(),
      permissions: [],
    },
  });
}


// =====================================================
// GLOBAL ASSISTANT DIRECTORY - SUPER ADMIN
// =====================================================

export async function getAllClassAssistants(
  query: AssistantDirectoryQuery
) {
  const {
    search,
    status,
    page,
    limit,
  } = query;

  const where = {
    ...(status === "ACTIVE" && {
      isActive: true,
      revokedAt: null,
    }),

    ...(status === "REVOKED" && {
      isActive: false,
    }),

    ...(search && {
      OR: [
        {
          user: {
            name: {
              contains: search,
              mode: "insensitive" as const,
            },
          },
        },
        {
          user: {
            email: {
              contains: search,
              mode: "insensitive" as const,
            },
          },
        },
        {
          user: {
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
        },
        {
          classList: {
            programme: {
              name: {
                contains: search,
                mode: "insensitive" as const,
              },
            },
          },
        },
        {
          classList: {
            programme: {
              code: {
                contains: search,
                mode: "insensitive" as const,
              },
            },
          },
        },
        {
          classList: {
            academicYear: {
              name: {
                contains: search,
                mode: "insensitive" as const,
              },
            },
          },
        },
      ],
    }),
  };

  const skip = (page - 1) * limit;

  const [assistants, total] = await prisma.$transaction([
    prisma.classAssistant.findMany({
      where,

      select: {
        id: true,
        permissions: true,
        appointedAt: true,
        updatedAt: true,
        revokedAt: true,
        isActive: true,

        user: {
          select: {
            id: true,
            name: true,
            email: true,

            studentProfile: {
              select: {
                status: true,
                eligibleStudent: {
                  select: {
                    registrationNumber: true,
                    name: true,
                  },
                },
              },
            },
          },
        },

        classList: {
          select: {
            id: true,
            yearOfStudy: true,
            semester: true,
            status: true,

            programme: {
              select: {
                id: true,
                name: true,
                code: true,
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

            representative: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
          },
        },

        appointedBy: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },

      orderBy: [
        {
          isActive: "desc",
        },
        {
          appointedAt: "desc",
        },
      ],

      skip,
      take: limit,
    }),

    prisma.classAssistant.count({
      where,
    }),
  ]);

  return {
    assistants,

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

