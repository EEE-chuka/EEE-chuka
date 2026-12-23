
import { NextFunction, Request, Response } from "express";
import { verifyToken } from "../../lib/jwt";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/AppError";
import type { AuthenticatedRequest } from "./auth.types";

export async function authMiddleware(
  req: Request,
  _res: Response,
  next: NextFunction
) {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      throw new AppError(
        "Authentication token is required.",
        401,
        "AUTH_TOKEN_REQUIRED"
      );
    }

    if (!authHeader.startsWith("Bearer ")) {
      throw new AppError(
        "Invalid authentication format.",
        401,
        "INVALID_AUTH_FORMAT"
      );
    }

    const token = authHeader.substring(7);

    if (!token) {
      throw new AppError(
        "Authentication token is required.",
        401,
        "AUTH_TOKEN_REQUIRED"
      );
    }

    const payload = verifyToken(token);

    const user = await prisma.user.findUnique({
      where: {
        id: payload.userId,
      },
      select: {
        id: true,
        platformRole: true,
        organizationRoles: {
          select: {
            role: true,
          },
        },
      },
    });

    if (!user) {
      throw new AppError(
        "User account not found.",
        401,
        "USER_NOT_FOUND"
      );
    }

    const authenticatedRequest = req as AuthenticatedRequest;

    authenticatedRequest.user = {
      id: user.id,
      platformRole: user.platformRole,
      organizationRoles: user.organizationRoles.map(
        (organizationRole) => organizationRole.role
      ),
    };

    return next();
  } catch (error) {
    return next(error);
  }
}


export async function optionalAuthMiddleware(
  req: Request,
  _res: Response,
  next: NextFunction
) {
  try {
    const authHeader = req.headers.authorization;

    // Allow anonymous requests.
    if (!authHeader) {
      return next();
    }

    if (!authHeader.startsWith("Bearer ")) {
      throw new AppError(
        "Invalid authentication format.",
        401,
        "INVALID_AUTH_FORMAT"
      );
    }

    const token = authHeader.substring(7);

    if (!token) {
      throw new AppError(
        "Authentication token is required.",
        401,
        "AUTH_TOKEN_REQUIRED"
      );
    }

    const payload = verifyToken(token);

    const user = await prisma.user.findUnique({
      where: {
        id: payload.userId,
      },
      select: {
        id: true,
        platformRole: true,
        organizationRoles: {
          select: {
            role: true,
          },
        },
      },
    });

    if (!user) {
      throw new AppError(
        "User account not found.",
        401,
        "USER_NOT_FOUND"
      );
    }

    const authenticatedRequest = req as AuthenticatedRequest;

    authenticatedRequest.user = {
      id: user.id,
      platformRole: user.platformRole,
      organizationRoles: user.organizationRoles.map(
        (organizationRole) => organizationRole.role
      ),
    };

    return next();
  } catch (error) {
    return next(error);
  }
}

