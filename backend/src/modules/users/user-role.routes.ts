

import { Router } from "express";

import {
  getUsersController,
  assignOrganizationRoleController,
  removeOrganizationRoleController,
  updatePlatformRoleController,
} from "./user-role.controller";

import {
  organizationRoleParamsSchema,
  organizationRoleSchema,
  platformRoleSchema,
  userIdParamsSchema,
  userDirectoryQuerySchema,
} from "./user-role.validator";

import { authMiddleware } from "../auth/auth.middleware";
import { requirePlatformRole } from "../../middleware/authorization.middleware";
import { validate } from "../../middleware/validate.middleware";
import { asyncHandler } from "../../utils/asyncHandler";

const router = Router();

// All user management endpoints require Super Admin.
router.use(authMiddleware);
router.use(requirePlatformRole("SUPER_ADMIN"));

// ==========================================
// GET USER DIRECTORY
// ==========================================

router.get(
  "/",
  validate(userDirectoryQuerySchema, "query"),
  asyncHandler(getUsersController)
);

// ==========================================
// ASSIGN ORGANIZATIONAL ROLE
// ==========================================

router.post(
  "/:userId/organization-roles",
  validate(userIdParamsSchema, "params"),
  validate(organizationRoleSchema, "body"),
  asyncHandler(assignOrganizationRoleController)
);

// ==========================================
// REMOVE ORGANIZATIONAL ROLE
// ==========================================

router.delete(
  "/:userId/organization-roles/:role",
  validate(organizationRoleParamsSchema, "params"),
  asyncHandler(removeOrganizationRoleController)
);

// ==========================================
// UPDATE PLATFORM ROLE
// ==========================================

router.patch(
  "/:userId/platform-role",
  validate(userIdParamsSchema, "params"),
  validate(platformRoleSchema, "body"),
  asyncHandler(updatePlatformRoleController)
);

export default router;
