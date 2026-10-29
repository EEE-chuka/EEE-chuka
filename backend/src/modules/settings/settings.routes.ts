
import { Router } from "express";
import { authMiddleware } from "../auth/auth.middleware";
import { requirePlatformRole } from "../../middleware/authorization.middleware";
import { validate } from "../../middleware/validate.middleware";
import { asyncHandler } from "../../utils/asyncHandler";
import {
  getSystemSettingsController,
  updateSystemSettingController,
} from "./settings.controller";
import { updateSystemSettingSchema } from "./settings.validator";

const router = Router();

router.get(
  "/",
  authMiddleware,
  requirePlatformRole("ADMIN", "SUPER_ADMIN"),
  asyncHandler(getSystemSettingsController)
);

router.patch(
  "/",
  authMiddleware,
  requirePlatformRole("ADMIN", "SUPER_ADMIN"),
  validate(updateSystemSettingSchema, "body"),
  asyncHandler(updateSystemSettingController)
);

export default router;
