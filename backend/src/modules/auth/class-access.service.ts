
import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/AppError";
import type {
  AuthenticatedUser,
  ClassAccessContext,
} from "./auth.types";

// =====================================================
// LOAD CLASS ACCESS CONTEXT
// =====================================================

/**
 * Loads the authenticated user's access to a specific class.
 *
 * This performs one database query for the class ownership
 * and assistant permission information.
 *
 * The returned context can then be reused by middleware
 * and controllers without additional permission queries.
 */
export async function loadClassAccessContext(
  user: AuthenticatedUser,
  classListId: string
): Promise<ClassAccessContext> {
  if (!classListId) {
    throw new AppError(
      "Class ID is required.",
      400,
      "CLASS_ID_REQUIRED"
    );
  }

  const classList = await prisma.classList.findUnique({
    where: {
      id: classListId,
    },
    select: {
      id: true,
      representativeId: true,

      assistants: {
        where: {
          userId: user.id,
          isActive: true,
          revokedAt: null,
        },
        select: {
          permissions: true,
        },
        take: 1,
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

  const isSuperAdmin =
    user.platformRole === "SUPER_ADMIN";

  const isMainRepresentative =
    classList.representativeId === user.id;

  const assistant = classList.assistants[0];

  const isAssistant = Boolean(assistant);

  // Super Admin and the main representative have full
  // authority over the selected class.
  if (isSuperAdmin || isMainRepresentative) {
    return {
      classListId: classList.id,
      isSuperAdmin,
      isMainRepresentative,
      isAssistant: false,
      permissions: [],
    };
  }

  // An assistant receives only explicitly granted permissions.
  if (assistant) {
    return {
      classListId: classList.id,
      isSuperAdmin: false,
      isMainRepresentative: false,
      isAssistant: true,
      permissions: assistant.permissions,
    };
  }

  throw new AppError(
    "You do not have access to manage this class.",
    403,
    "CLASS_ACCESS_DENIED"
  );
}
