
import { Router } from "express";
import { authMiddleware } from "../auth/auth.middleware";
import { requirePlatformRole } from "../../middleware/authorization.middleware";
import { validate } from "../../middleware/validate.middleware";
import { asyncHandler } from "../../utils/asyncHandler";

import {
  getSystemSettingsController,
  updateSystemSettingController,
  listSystemSettingChangesController,
} from "./settings.controller";

import {
  updateSystemSettingSchema,
  systemSettingHistoryQuerySchema,
} from "./settings.validator";

const router = Router();

// System setting history — Super Admin only.
router.get(
  "/history",
  authMiddleware,
  requirePlatformRole("SUPER_ADMIN"),
  validate(systemSettingHistoryQuerySchema, "query"),
  asyncHandler(listSystemSettingChangesController),
);

// Retrieve system settings.
router.get(
  "/",
  authMiddleware,
  requirePlatformRole("ADMIN", "SUPER_ADMIN"),
  asyncHandler(getSystemSettingsController),
);

// Update system settings.
router.patch(
  "/",
  authMiddleware,
  requirePlatformRole("ADMIN", "SUPER_ADMIN"),
  validate(updateSystemSettingSchema, "body"),
  asyncHandler(updateSystemSettingController),
);

export default router;

