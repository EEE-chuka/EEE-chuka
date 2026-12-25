

import { Router } from "express";

import {
  createResourceController,
  getResourcesController,
  getResourceByIdController,
  getPublishedResourcesController,
  getPublishedResourceByIdController,
  getPublishedResourceFileController,
  publishResourceController,
  unpublishResourceController,
  processResourceOcrController,
  updateResourceTextController,
  deleteResourceOriginalController,
  deleteResourceController,
} from "./resource.controller";

import { authMiddleware } from "../auth/auth.middleware";

import { resourceUpload } from "../../middleware/resource-upload.middleware";
import { requireResourceFile } from "../../middleware/require-resource-file.middleware";

import { validate } from "../../middleware/validate.middleware";

import {
  createResourceSchema,
  resourceIdParamsSchema,
  updateResourceTextSchema,
} from "./resource.validator";

import { asyncHandler } from "../../utils/asyncHandler";

const router = Router();

/**
 * ============================================================
 * RESOURCE MANAGEMENT AUTHORIZATION
 * ============================================================
 *
 * ADMIN / SUPER_ADMIN:
 * - Full resource management access.
 *
 * MAIN CLASS REP:
 * - Can manage resources belonging to their assigned class.
 *
 * CLASS ASSISTANT:
 * - Requires MANAGE_RESOURCES permission for the class.
 *
 * Authorization is enforced inside resource.service.ts.
 */

// ============================================================
// CREATE RESOURCE
// ============================================================

router.post(
  "/",
  authMiddleware,
  resourceUpload.single("file"),
  requireResourceFile,
  validate(createResourceSchema),
  asyncHandler(createResourceController)
);

// ============================================================
// GET ALL MANAGED RESOURCES
// ============================================================

router.get(
  "/",
  authMiddleware,
  asyncHandler(getResourcesController)
);

// ============================================================
// STUDENT - GET PUBLISHED RESOURCES
// ============================================================

router.get(
  "/published",
  authMiddleware,
  asyncHandler(getPublishedResourcesController)
);

// ============================================================
// STUDENT - GET ONE PUBLISHED RESOURCE
// ============================================================

router.get(
  "/published/:id",
  authMiddleware,
  validate(resourceIdParamsSchema, "params"),
  asyncHandler(getPublishedResourceByIdController)
);

// ============================================================
// STUDENT - GET AUTHORIZED PDF FILE
// ============================================================

router.get(
  "/:id/file",
  authMiddleware,
  validate(resourceIdParamsSchema, "params"),
  asyncHandler(getPublishedResourceFileController)
);

// ============================================================
// GET RESOURCE BY ID
// ============================================================

router.get(
  "/:id",
  authMiddleware,
  validate(resourceIdParamsSchema, "params"),
  asyncHandler(getResourceByIdController)
);

// ============================================================
// PROCESS OCR
// ============================================================

router.post(
  "/:id/ocr",
  authMiddleware,
  validate(resourceIdParamsSchema, "params"),
  asyncHandler(processResourceOcrController)
);

// ============================================================
// UPDATE EXTRACTED TEXT
// ============================================================

router.patch(
  "/:id/text",
  authMiddleware,
  validate(resourceIdParamsSchema, "params"),
  validate(updateResourceTextSchema),
  asyncHandler(updateResourceTextController)
);

// ============================================================
// PUBLISH RESOURCE
// ============================================================

router.patch(
  "/:id/publish",
  authMiddleware,
  validate(resourceIdParamsSchema, "params"),
  asyncHandler(publishResourceController)
);

// ============================================================
// UNPUBLISH RESOURCE
// ============================================================

router.patch(
  "/:id/unpublish",
  authMiddleware,
  validate(resourceIdParamsSchema, "params"),
  asyncHandler(unpublishResourceController)
);

// ============================================================
// DELETE ORIGINAL IMAGE
// ============================================================

router.delete(
  "/:id/original",
  authMiddleware,
  validate(resourceIdParamsSchema, "params"),
  asyncHandler(deleteResourceOriginalController)
);

// ============================================================
// DELETE ENTIRE RESOURCE
// ============================================================

router.delete(
  "/:id",
  authMiddleware,
  validate(resourceIdParamsSchema, "params"),
  asyncHandler(deleteResourceController)
);

export default router;
