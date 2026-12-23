
import type { RequestHandler } from "express";
import type { ClassAssistantPermission } from "../../generated/prisma/client";
import { AppError } from "../../utils/AppError";
import type {
  AuthenticatedRequest,
  ClassAccessContext,
} from "./auth.types";
import { loadClassAccessContext } from "./class-access.service";

// =====================================================
// LOAD OR REUSE CLASS ACCESS CONTEXT
// =====================================================

async function getClassAccess(
  req: AuthenticatedRequest,
  classListId: string
): Promise<ClassAccessContext> {
  if (!req.user) {
    throw new AppError(
      "Authentication is required.",
      401,
      "AUTHENTICATION_REQUIRED"
    );
  }

  // Reuse the context if another middleware already loaded it
  // for the same class during this request.
  if (
    req.classAccess &&
    req.classAccess.classListId === classListId
  ) {
    return req.classAccess;
  }

  const access = await loadClassAccessContext(
    req.user,
    classListId
  );

  req.classAccess = access;

  return access;
}

// =====================================================
// REQUIRE CLASS ACCESS
// =====================================================

/**
 * Allows Super Admins, the main Class Rep and appointed
 * assistants to access a class.
 *
 * Assistants must have at least one active appointment.
 */
export function requireClassAccess(
  paramName = "classListId"
): RequestHandler {
  return async (req, _res, next) => {
    try {
      const authReq = req as AuthenticatedRequest;
      const classListId = req.params[paramName];

      if (!classListId || Array.isArray(classListId)) {
        throw new AppError(
          "A valid class ID is required.",
          400,
          "INVALID_CLASS_ID"
        );
      }

      await getClassAccess(authReq, classListId);

      next();
    } catch (error) {
      next(error);
    }
  };
}

// =====================================================
// REQUIRE SPECIFIC CLASS PERMISSION
// =====================================================

/**
 * Checks a specific permission using the class access
 * context already loaded for this request.
 *
 * Super Admins and main Class Reps automatically have
 * full authority over their respective classes.
 */
export function requireClassPermission(
  permission: ClassAssistantPermission,
  paramName = "classListId"
): RequestHandler {
  return async (req, _res, next) => {
    try {
      const authReq = req as AuthenticatedRequest;
      const classListId = req.params[paramName];

      if (!classListId || Array.isArray(classListId)) {
        throw new AppError(
          "A valid class ID is required.",
          400,
          "INVALID_CLASS_ID"
        );
      }

      const access = await getClassAccess(
        authReq,
        classListId
      );

      const allowed =
        access.isSuperAdmin ||
        access.isMainRepresentative ||
        access.permissions.includes(permission);

      if (!allowed) {
        throw new AppError(
          "You do not have permission to perform this action.",
          403,
          "CLASS_PERMISSION_DENIED"
        );
      }

      next();
    } catch (error) {
      next(error);
    }
  };
}

// =====================================================
// REQUIRE MAIN CLASS REP OR SUPER ADMIN
// =====================================================

/**
 * Reserved for operations that assistants must never perform,
 * especially uploading the official eligible class list.
 */
export function requireMainClassRepOrSuperAdmin(
  paramName = "classListId"
): RequestHandler {
  return async (req, _res, next) => {
    try {
      const authReq = req as AuthenticatedRequest;
      const classListId = req.params[paramName];

      if (!classListId || Array.isArray(classListId)) {
        throw new AppError(
          "A valid class ID is required.",
          400,
          "INVALID_CLASS_ID"
        );
      }

      const access = await getClassAccess(
        authReq,
        classListId
      );

      if (
        !access.isSuperAdmin &&
        !access.isMainRepresentative
      ) {
        throw new AppError(
          "Only the main Class Representative or Super Admin can perform this action.",
          403,
          "MAIN_CLASS_REP_REQUIRED"
        );
      }

      next();
    } catch (error) {
      next(error);
    }
  };
}
