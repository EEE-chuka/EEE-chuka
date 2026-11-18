
import { Request, Response } from "express";

import {
  getUsers,
  assignOrganizationRole,
  removeOrganizationRole,
  updatePlatformRole,
} from "./user-role.service";

import { getParam } from "../../utils/getParam";
import { AppError } from "../../utils/AppError";

import type { AuthenticatedRequest } from "../auth/auth.types";

import type {
  OrganizationRole,
  PlatformRole,
} from "../../generated/prisma/client";

import type {
  UserDirectoryQuery,
} from "./user-role.validator";

function getActorId(req: Request): string {
  const user = (req as AuthenticatedRequest).user;

  if (!user) {
    throw new AppError(
      "Authentication is required.",
      401,
      "AUTHENTICATION_REQUIRED"
    );
  }

  return user.id;
}

// ==========================================
// GET USERS
// ==========================================

export async function getUsersController(
  req: Request,
  res: Response
) {
  const query = res.locals.validatedQuery as UserDirectoryQuery;

  const result = await getUsers(query);

  res.status(200).json({
    success: true,
    message: "Users retrieved successfully.",
    data: result.users,
    pagination: result.pagination,
  });
}

// ==========================================
// ASSIGN ORGANIZATIONAL ROLE
// ==========================================

export async function assignOrganizationRoleController(
  req: Request,
  res: Response
) {
  const userId = getParam(req, "userId");
  const actorId = getActorId(req);

  const result = await assignOrganizationRole(
    userId,
    req.body.role as OrganizationRole,
    actorId,
    req.body.classListId as string | undefined
  );

  res.status(201).json({
    success: true,
    message: "Organizational role assigned successfully.",
    data: result,
  });
}

// ==========================================
// REMOVE ORGANIZATIONAL ROLE
// ==========================================

export async function removeOrganizationRoleController(
  req: Request,
  res: Response
) {
  const userId = getParam(req, "userId");
  const role = getParam(req, "role");
  const actorId = getActorId(req);

  const result = await removeOrganizationRole(
    userId,
    role as OrganizationRole,
    actorId
  );

  res.status(200).json({
    success: true,
    message: "Organizational role removed successfully.",
    data: result,
  });
}

// ==========================================
// UPDATE PLATFORM ROLE
// ==========================================

export async function updatePlatformRoleController(
  req: Request,
  res: Response
) {
  const userId = getParam(req, "userId");
  const actorId = getActorId(req);

  const result = await updatePlatformRole(
    userId,
    req.body.platformRole as PlatformRole,
    actorId
  );

  res.status(200).json({
    success: true,
    message: "Platform role updated successfully.",
    data: result,
  });
}

