import { NextFunction, Request, Response } from "express";
import { AppError } from "../utils/AppError";

import type {
  AuthenticatedRequest,
  PlatformRole,
  OrganizationRole,
} from "../modules/auth/auth.types";

/**
 * Require one of the specified platform roles.
 *
 * SUPER_ADMIN automatically has access to everything.
 */
export function requirePlatformRole(
  ...allowedRoles: PlatformRole[]
) {
  return (
    req: Request,
    _res: Response,
    next: NextFunction
  ) => {
    const authenticatedRequest =
      req as AuthenticatedRequest;

    if (!authenticatedRequest.user) {
      return next(
        new AppError(
          "Authentication is required.",
          401,
          "AUTHENTICATION_REQUIRED"
        )
      );
    }

    const { platformRole } =
      authenticatedRequest.user;

    // SUPER_ADMIN has unrestricted platform access
    if (platformRole === "SUPER_ADMIN") {
      return next();
    }

    if (!allowedRoles.includes(platformRole)) {
      return next(
        new AppError(
          "You do not have permission to perform this action.",
          403,
          "FORBIDDEN"
        )
      );
    }

    next();
  };
}

/**
 * Require at least one of the specified organizational roles.
 *
 * SUPER_ADMIN automatically has access.
 */
export function requireOrganizationRole(
  ...allowedRoles: OrganizationRole[]
) {
  return (
    req: Request,
    _res: Response,
    next: NextFunction
  ) => {
    const authenticatedRequest =
      req as AuthenticatedRequest;

    if (!authenticatedRequest.user) {
      return next(
        new AppError(
          "Authentication is required.",
          401,
          "AUTHENTICATION_REQUIRED"
        )
      );
    }

    // SUPER_ADMIN bypasses organizational role checks
    if (
      authenticatedRequest.user.platformRole ===
      "SUPER_ADMIN"
    ) {
      return next();
    }

    const hasRequiredRole = allowedRoles.some(
      (role) =>
        authenticatedRequest.user!.organizationRoles.includes(
          role
        )
    );

    if (!hasRequiredRole) {
      return next(
        new AppError(
          "You do not have the required organizational role.",
          403,
          "ORGANIZATION_ROLE_REQUIRED"
        )
      );
    }

    next();
  };
}
export function requireAnyRole(
  options: {
    platformRoles?: PlatformRole[];
    organizationRoles?: OrganizationRole[];
  }
) {
  return (
    req: Request,
    _res: Response,
    next: NextFunction
  ) => {
    const authenticatedRequest =
      req as AuthenticatedRequest;

    if (!authenticatedRequest.user) {
      return next(
        new AppError(
          "Authentication is required.",
          401,
          "AUTHENTICATION_REQUIRED"
        )
      );
    }

    const user = authenticatedRequest.user;

    // SUPER_ADMIN can access everything
    if (user.platformRole === "SUPER_ADMIN") {
      return next();
    }

    const platformAllowed =
      options.platformRoles?.includes(
        user.platformRole
      ) ?? false;

    const organizationAllowed =
      options.organizationRoles?.some((role) =>
        user.organizationRoles.includes(role)
      ) ?? false;

    if (!platformAllowed && !organizationAllowed) {
      return next(
        new AppError(
          "You do not have permission to perform this action.",
          403,
          "FORBIDDEN"
        )
      );
    }

    next();
  };
}