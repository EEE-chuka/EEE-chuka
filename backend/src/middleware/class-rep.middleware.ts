import { NextFunction, Request, Response } from "express";
import { prisma } from "../lib/prisma";
import { AppError } from "../utils/AppError";

import type { AuthenticatedRequest } from "../modules/auth/auth.types";

export async function requireClassRepresentative(
  req: Request,
  _res: Response,
  next: NextFunction
) {
  try {
    const authenticatedRequest =
      req as AuthenticatedRequest;

    if (!authenticatedRequest.user) {
      throw new AppError(
        "Authentication is required.",
        401,
        "AUTHENTICATION_REQUIRED"
      );
    }

    // SUPER_ADMIN can access every class
    if (
      authenticatedRequest.user.platformRole ===
      "SUPER_ADMIN"
    ) {
      return next();
    }

    // Express can type params as string | string[]
    const classListId = Array.isArray(req.params.id)
      ? req.params.id[0]
      : req.params.id;

    if (!classListId) {
      throw new AppError(
        "Class list ID is required.",
        400,
        "CLASS_LIST_ID_REQUIRED"
      );
    }

    const classList = await prisma.classList.findUnique({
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
        "Class list not found.",
        404,
        "CLASS_LIST_NOT_FOUND"
      );
    }

    const isClassRep =
      authenticatedRequest.user.organizationRoles.includes(
        "CLASS_REP"
      );

    if (!isClassRep) {
      throw new AppError(
        "You must be a class representative.",
        403,
        "CLASS_REPRESENTATIVE_REQUIRED"
      );
    }

    if (
      classList.representativeId !==
      authenticatedRequest.user.id
    ) {
      throw new AppError(
        "You are not the representative of this class.",
        403,
        "CLASS_REPRESENTATIVE_SCOPE_DENIED"
      );
    }

    next();
  } catch (error) {
    next(error);
  }
}