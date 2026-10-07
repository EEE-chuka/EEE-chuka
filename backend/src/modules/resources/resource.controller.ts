import { Response } from "express";

import type { AuthenticatedRequest } from "../auth/auth.types";

import { getParam } from "../../utils/getParam";

import {
  createResource,
  getResources,
  getResourceById,
  getPublishedResources,
  getPublishedResourceById,
  publishResource,
  unpublishResource,
  updateResourceText,
  deleteResourceOriginal,
  deleteResource,
} from "./resource.service";

import { processResourceOcr } from "./resource-ocr.service";

/**
 * ============================================================
 * CREATE RESOURCE
 * ============================================================
 *
 * HTTP responsibility:
 * - Read request data
 * - Call service
 * - Return HTTP response
 */

export async function createResourceController(
  req: AuthenticatedRequest,
  res: Response
) {
  const resource = await createResource({
    userId: req.user!.id,

    title: req.body.title,
    description: req.body.description,

    resourceType: req.body.resourceType,
    sourceType: req.body.sourceType,

    unitId: req.body.unitId,
    academicYearId: req.body.academicYearId,
    semester: req.body.semester,

    file: req.file!,
  });

  res.status(201).json({
    success: true,
    message: "Academic resource uploaded successfully.",
    data: resource,
  });
}

/**
 * ============================================================
 * ADMIN - GET ALL RESOURCES
 * ============================================================
 */

export async function getResourcesController(
  req: AuthenticatedRequest,
  res: Response
) {
  const resources = await getResources({
    unitId:
      typeof req.query.unitId === "string"
        ? req.query.unitId
        : undefined,

    resourceType:
      typeof req.query.resourceType === "string"
        ? (req.query.resourceType as any)
        : undefined,

    published:
      typeof req.query.published === "string"
        ? req.query.published === "true"
        : undefined,
  });

  res.status(200).json({
    success: true,
    data: resources,
  });
}

/**
 * ============================================================
 * ADMIN - GET RESOURCE BY ID
 * ============================================================
 */

export async function getResourceByIdController(
  req: AuthenticatedRequest,
  res: Response
) {
  const resourceId = getParam(req, "id");

  const resource = await getResourceById(resourceId);

  res.status(200).json({
    success: true,
    data: resource,
  });
}

/**
 * ============================================================
 * STUDENT - GET PUBLISHED RESOURCES
 * ============================================================
 *
 * Only student-safe digital data is returned by the service.
 */

export async function getPublishedResourcesController(
  req: AuthenticatedRequest,
  res: Response
) {
  const resources = await getPublishedResources({
    unitId:
      typeof req.query.unitId === "string"
        ? req.query.unitId
        : undefined,

    resourceType:
      typeof req.query.resourceType === "string"
        ? (req.query.resourceType as any)
        : undefined,
  });

  res.status(200).json({
    success: true,
    data: resources,
  });
}

/**
 * ============================================================
 * STUDENT - GET ONE PUBLISHED RESOURCE
 * ============================================================
 */

export async function getPublishedResourceByIdController(
  req: AuthenticatedRequest,
  res: Response
) {
  const resourceId = getParam(req, "id");

  const resource = await getPublishedResourceById(
    resourceId
  );

  res.status(200).json({
    success: true,
    data: resource,
  });
}

/**
 * ============================================================
 * ADMIN - PUBLISH RESOURCE
 * ============================================================
 */

export async function publishResourceController(
  req: AuthenticatedRequest,
  res: Response
) {
  const resourceId = getParam(req, "id");

  const resource = await publishResource(resourceId);

  res.status(200).json({
    success: true,
    message: "Academic resource published successfully.",
    data: resource,
  });
}

/**
 * ============================================================
 * ADMIN - UNPUBLISH RESOURCE
 * ============================================================
 */

export async function unpublishResourceController(
  req: AuthenticatedRequest,
  res: Response
) {
  const resourceId = getParam(req, "id");

  const resource = await unpublishResource(resourceId);

  res.status(200).json({
    success: true,
    message: "Academic resource unpublished successfully.",
    data: resource,
  });
}

/**
 * ============================================================
 * ADMIN - PROCESS OCR
 * ============================================================
 */

export async function processResourceOcrController(
  req: AuthenticatedRequest,
  res: Response
) {
  const resourceId = getParam(req, "id");

  const resource = await processResourceOcr(resourceId);

  res.status(200).json({
    success: true,
    message:
      "Resource OCR processing completed successfully.",
    data: resource,
  });
}

/**
 * ============================================================
 * ADMIN - UPDATE OCR / DIGITAL TEXT
 * ============================================================
 */

export async function updateResourceTextController(
  req: AuthenticatedRequest,
  res: Response
) {
  const resourceId = getParam(req, "id");

  const resource = await updateResourceText(
    resourceId,
    req.body.extractedText
  );

  res.status(200).json({
    success: true,
    message:
      "Resource digital text updated successfully.",
    data: resource,
  });
}

/**
 * ============================================================
 * ADMIN - DELETE ORIGINAL SOURCE
 * ============================================================
 *
 * Deletes the original uploaded file while keeping
 * the AcademicResource record and digital version.
 */

export async function deleteResourceOriginalController(
  req: AuthenticatedRequest,
  res: Response
) {
  const resourceId = getParam(req, "id");

  const resource = await deleteResourceOriginal(
    resourceId
  );

  res.status(200).json({
    success: true,
    message:
      "Original resource file deleted successfully.",
    data: resource,
  });
}

/**
 * ============================================================
 * ADMIN - DELETE ENTIRE RESOURCE
 * ============================================================
 *
 * Deletes the original storage file and the database record.
 */

export async function deleteResourceController(
  req: AuthenticatedRequest,
  res: Response
) {
  const resourceId = getParam(req, "id");

  await deleteResource(resourceId);

  res.status(200).json({
    success: true,
    message: "Academic resource deleted successfully.",
  });
}