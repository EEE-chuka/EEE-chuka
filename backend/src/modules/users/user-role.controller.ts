import { Request, Response } from "express";

import {
  assignOrganizationRole,
  removeOrganizationRole,
  updatePlatformRole,
} from "./user-role.service";

import { getParam } from "../../utils/getParam";

import type {
  OrganizationRole,
  PlatformRole,
} from "../../generated/prisma/client";

export async function assignOrganizationRoleController(
  req: Request,
  res: Response
) {
  const userId = getParam(req, "userId");

  const result = await assignOrganizationRole(
    userId,
    req.body.role as OrganizationRole
  );

  res.status(201).json({
    success: true,
    message:
      "Organizational role assigned successfully.",
    data: result,
  });
}

export async function removeOrganizationRoleController(
  req: Request,
  res: Response
) {
  const userId = getParam(req, "userId");
  const role = getParam(req, "role");

  const result = await removeOrganizationRole(
    userId,
    role as OrganizationRole
  );

  res.status(200).json({
    success: true,
    message:
      "Organizational role removed successfully.",
    data: result,
  });
}

export async function updatePlatformRoleController(
  req: Request,
  res: Response
) {
  const userId = getParam(req, "userId");

  const result = await updatePlatformRole(
    userId,
    req.body.platformRole as PlatformRole
  );

  res.status(200).json({
    success: true,
    message: "Platform role updated successfully.",
    data: result,
  });
}