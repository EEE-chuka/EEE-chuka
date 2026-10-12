
import { NextFunction, Request, Response } from "express";
import { AppError } from "../utils/AppError";
import type { AuthenticatedRequest } from "../modules/auth/auth.types";

export function requireClassRepresentative(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  const authenticatedRequest = req as AuthenticatedRequest;
  const user = authenticatedRequest.user;

  if (!user) {
    next(
      new AppError(
        "Authentication is required.",
        401,
        "AUTHENTICATION_REQUIRED"
      )
    );
    return;
  }

  if (!user.organizationRoles.includes("CLASS_REP")) {
    next(
      new AppError(
        "You must be a class representative.",
        403,
        "CLASS_REPRESENTATIVE_REQUIRED"
      )
    );
    return;
  }

  next();
}
