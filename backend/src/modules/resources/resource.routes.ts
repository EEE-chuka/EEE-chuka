import { Router } from "express";

import {
  createResourceController,
  getResourcesController,
  getResourceByIdController,
  getPublishedResourcesController,
  getPublishedResourceByIdController,
  publishResourceController,
  unpublishResourceController,
  processResourceOcrController,
  updateResourceTextController,
  deleteResourceOriginalController,
  deleteResourceController,
} from "./resource.controller";

import { authMiddleware } from "../auth/auth.middleware";

import { requirePlatformRole } from "../../middleware/authorization.middleware";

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
 * ADMIN - CREATE RESOURCE
 * ============================================================
 *
 * Supports:
 * - DIGITAL PDF
 * - IMAGE
 */
router.post(
  "/",
  authMiddleware,
  requirePlatformRole("ADMIN"),
  resourceUpload.single("file"),
  requireResourceFile,
  validate(createResourceSchema),
  asyncHandler(createResourceController)
);

/**
 * ============================================================
 * ADMIN - GET ALL RESOURCES
 * ============================================================
 *
 * Returns:
 * - Published resources
 * - Unpublished resources
 */
router.get(
  "/",
  authMiddleware,
  requirePlatformRole("ADMIN"),
  asyncHandler(getResourcesController)
);

/**
 * ============================================================
 * STUDENT - GET PUBLISHED RESOURCES
 * ============================================================
 *
 * Only student-safe digital data is returned.
 */
router.get(
  "/published",
  authMiddleware,
  asyncHandler(getPublishedResourcesController)
);

/**
 * ============================================================
 * STUDENT - GET ONE PUBLISHED RESOURCE
 * ============================================================
 */
router.get(
  "/published/:id",
  authMiddleware,
  validate(resourceIdParamsSchema, "params"),
  asyncHandler(getPublishedResourceByIdController)
);

/**
 * ============================================================
 * ADMIN - GET RESOURCE BY ID
 * ============================================================
 *
 * Admin can see the complete resource including
 * original file information.
 */
router.get(
  "/:id",
  authMiddleware,
  requirePlatformRole("ADMIN"),
  validate(resourceIdParamsSchema, "params"),
  asyncHandler(getResourceByIdController)
);

/**
 * ============================================================
 * ADMIN - PROCESS OCR
 * ============================================================
 *
 * Only IMAGE resources can be processed.
 */
router.post(
  "/:id/ocr",
  authMiddleware,
  requirePlatformRole("ADMIN"),
  validate(resourceIdParamsSchema, "params"),
  asyncHandler(processResourceOcrController)
);

/**
 * ============================================================
 * ADMIN - UPDATE OCR / DIGITAL TEXT
 * ============================================================
 *
 * Allows an admin to correct OCR output before publishing.
 */
router.patch(
  "/:id/text",
  authMiddleware,
  requirePlatformRole("ADMIN"),
  validate(resourceIdParamsSchema, "params"),
  validate(updateResourceTextSchema),
  asyncHandler(updateResourceTextController)
);

/**
 * ============================================================
 * ADMIN - PUBLISH RESOURCE
 * ============================================================
 */
router.patch(
  "/:id/publish",
  authMiddleware,
  requirePlatformRole("ADMIN"),
  validate(resourceIdParamsSchema, "params"),
  asyncHandler(publishResourceController)
);

/**
 * ============================================================
 * ADMIN - UNPUBLISH RESOURCE
 * ============================================================
 */
router.patch(
  "/:id/unpublish",
  authMiddleware,
  requirePlatformRole("ADMIN"),
  validate(resourceIdParamsSchema, "params"),
  asyncHandler(unpublishResourceController)
);

/**
 * ============================================================
 * ADMIN - DELETE ORIGINAL SOURCE
 * ============================================================
 *
 * Keeps the AcademicResource and digital version.
 */
router.delete(
  "/:id/original",
  authMiddleware,
  requirePlatformRole("ADMIN"),
  validate(resourceIdParamsSchema, "params"),
  asyncHandler(deleteResourceOriginalController)
);

/**
 * ============================================================
 * ADMIN - DELETE ENTIRE RESOURCE
 * ============================================================
 *
 * Deletes both the original source and database record.
 */
router.delete(
  "/:id",
  authMiddleware,
  requirePlatformRole("ADMIN"),
  validate(resourceIdParamsSchema, "params"),
  asyncHandler(deleteResourceController)
);

export default router;