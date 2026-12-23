
import { Router } from "express";

import { authMiddleware } from "../auth/auth.middleware";
import { requirePlatformRole } from "../../middleware/authorization.middleware";
import { validate } from "../../middleware/validate.middleware";
import { asyncHandler } from "../../utils/asyncHandler";

import { getAuditLogsController } from "./audit-logs.controller";
import { auditLogsQuerySchema } from "./audit-logs.validator";

const router = Router();

router.get(
  "/",
  authMiddleware,
  requirePlatformRole("SUPER_ADMIN"),
  validate(auditLogsQuerySchema, "query"),
  asyncHandler(getAuditLogsController)
);

export default router;
