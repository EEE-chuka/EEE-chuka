
import { Router } from "express";

import {
  getSuperAdminDashboardOverviewController,
} from "./dashboard.controller";

import { authMiddleware } from "../auth/auth.middleware";
import { requirePlatformRole } from "../../middleware/authorization.middleware";
import { asyncHandler } from "../../utils/asyncHandler";

const router = Router();

/**
 * Super Admin dashboard overview.
 *
 * GET /api/super-admin/dashboard/overview
 *
 * Authentication and Super Admin authorization are required.
 */
router.get(
  "/overview",
  authMiddleware,
  requirePlatformRole("SUPER_ADMIN"),
  asyncHandler(getSuperAdminDashboardOverviewController)
);

export default router;
