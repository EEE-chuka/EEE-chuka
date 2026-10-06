import { Router } from "express";

import {
  assignOrganizationRoleController,
  removeOrganizationRoleController,
  updatePlatformRoleController,
} from "./user-role.controller";

import {
  organizationRoleParamsSchema,
  organizationRoleSchema,
  platformRoleSchema,
  userIdParamsSchema,
} from "./user-role.validator";
import { authMiddleware } from "../auth/auth.middleware";
import {
  requirePlatformRole,
} from "../../middleware/authorization.middleware";

import { validate } from "../../middleware/validate.middleware";
import { asyncHandler } from "../../utils/asyncHandler";

const router = Router();

/**
 * Assign organizational role
 *
 * ADMIN or SUPER_ADMIN
 */
router.post(
  "/:userId/organization-roles",
  authMiddleware,
  requirePlatformRole("ADMIN", "SUPER_ADMIN"),
  validate(userIdParamsSchema, "params"),
  validate(organizationRoleSchema, "body"),
  asyncHandler(assignOrganizationRoleController)
);

/**
 * Remove organizational role
 *
 * ADMIN or SUPER_ADMIN
 */
router.delete(
  "/:userId/organization-roles/:role",
  authMiddleware,
  requirePlatformRole("ADMIN", "SUPER_ADMIN"),
  validate(
    organizationRoleParamsSchema,
    "params"
  ),
  asyncHandler(removeOrganizationRoleController)
);

/**
 * Change platform role
 *
 * SUPER_ADMIN ONLY
 */
router.patch(
  "/:userId/platform-role",
  authMiddleware,
  requirePlatformRole("SUPER_ADMIN"),
  validate(userIdParamsSchema, "params"),
  validate(platformRoleSchema, "body"),
  asyncHandler(updatePlatformRoleController)
);

export default router;