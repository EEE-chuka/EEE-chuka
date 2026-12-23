

import { Router } from "express";

import { authMiddleware } from "./auth.middleware";

import {
  requireClassAccess,
  requireMainClassRepOrSuperAdmin,
} from "./class-access.middleware";

import { requirePlatformRole } from "../../middleware/authorization.middleware";
import { validate } from "../../middleware/validate.middleware";
import { asyncHandler } from "../../utils/asyncHandler";

import { assistantDirectoryQuerySchema } from "./class-assitant.validator";

import {
  getAllClassAssistantsController,
  getClassAssistantsController,
  appointClassAssistantController,
  updateAssistantPermissionsController,
  revokeClassAssistantController,
} from "./class-assistant.controller";

const router = Router();

// All routes require authentication.
router.use(authMiddleware);

// =====================================================
// GLOBAL ASSISTANT DIRECTORY - SUPER ADMIN ONLY
// GET /api/classes/assistants
// =====================================================

router.get(
  "/assistants",
  requirePlatformRole("SUPER_ADMIN"),
  validate(assistantDirectoryQuerySchema, "query"),
  asyncHandler(getAllClassAssistantsController)
);

// =====================================================
// CLASS-SPECIFIC ASSISTANT MANAGEMENT
// =====================================================

// List assistants for a class.
router.get(
  "/:classListId/assistants",
  requireClassAccess("classListId"),
  getClassAssistantsController
);

// Appoint an assistant.
router.post(
  "/:classListId/assistants",
  requireMainClassRepOrSuperAdmin("classListId"),
  appointClassAssistantController
);

// Update assistant permissions.
router.patch(
  "/:classListId/assistants/:assistantId/permissions",
  requireMainClassRepOrSuperAdmin("classListId"),
  updateAssistantPermissionsController
);

// Revoke assistant appointment.
router.delete(
  "/:classListId/assistants/:assistantId",
  requireMainClassRepOrSuperAdmin("classListId"),
  revokeClassAssistantController
);

export default router;
