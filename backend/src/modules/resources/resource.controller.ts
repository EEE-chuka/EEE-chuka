
import { Response } from "express";
import axios from "axios";

import { AuthenticatedRequest } from "../auth/auth.types";

import { AppError } from "../../utils/AppError";
import { getParam } from "../../utils/getParam";

import {
  createResource,
  getResources,
  getResourceById,
  getPublishedResources,
  getPublishedResourceById,
  getPublishedResourceFile,
  publishResource,
  unpublishResource,
  updateResourceText,
  deleteResourceOriginal,
  deleteResource,
  ResourceActor,
} from "./resource.service";
import { processResourceOcr } from "./resource-ocr.service";
// ============================================================
// AUTHENTICATION HELPERS
// ============================================================

function getAuthenticatedUserId(
  req: AuthenticatedRequest
): string {
  if (!req.user?.id) {
    throw new AppError(
      "Authentication is required.",
      401,
      "UNAUTHENTICATED"
    );
  }

  return req.user.id;
}

function getResourceActor(
  req: AuthenticatedRequest
): ResourceActor {
  if (!req.user) {
    throw new AppError(
      "Authentication is required.",
      401,
      "UNAUTHENTICATED"
    );
  }

  return {
    userId: req.user.id,
    platformRole: req.user.platformRole,
    organizationRoles: req.user.organizationRoles,
  };
}

// ============================================================
// CREATE RESOURCE
// ============================================================

export async function createResourceController(
  req: AuthenticatedRequest,
  res: Response
) {
  const actor = getResourceActor(req);

  if (!req.file) {
    throw new AppError(
      "Resource file is required.",
      400,
      "RESOURCE_FILE_REQUIRED"
    );
  }

  const resource = await createResource({
    ...actor,
    ...req.body,
    file: req.file,
  });

  res.status(201).json({
    success: true,
    data: resource,
  });
}

// ============================================================
// GET ALL MANAGED RESOURCES
// ============================================================

export async function getResourcesController(
  req: AuthenticatedRequest,
  res: Response
) {
  const actor = getResourceActor(req);

  const resources = await getResources(
    {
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
    },
    actor
  );

  res.status(200).json({
    success: true,
    data: resources,
  });
}

// ============================================================
// GET RESOURCE BY ID - MANAGEMENT
// ============================================================

export async function getResourceByIdController(
  req: AuthenticatedRequest,
  res: Response
) {
  const actor = getResourceActor(req);
  const resourceId = getParam(req, "id");

  const resource = await getResourceById(
    resourceId,
    actor
  );

  res.status(200).json({
    success: true,
    data: resource,
  });
}

// ============================================================
// STUDENT - GET PUBLISHED RESOURCES
// ============================================================

export async function getPublishedResourcesController(
  req: AuthenticatedRequest,
  res: Response
) {
  const userId = getAuthenticatedUserId(req);

  const resources = await getPublishedResources(
    userId,
    {
      unitId:
        typeof req.query.unitId === "string"
          ? req.query.unitId
          : undefined,

      resourceType:
        typeof req.query.resourceType === "string"
          ? (req.query.resourceType as any)
          : undefined,
    }
  );

  res.status(200).json({
    success: true,
    data: resources,
  });
}

// ============================================================
// STUDENT - GET ONE PUBLISHED RESOURCE
// ============================================================

export async function getPublishedResourceByIdController(
  req: AuthenticatedRequest,
  res: Response
) {
  const userId = getAuthenticatedUserId(req);
  const resourceId = getParam(req, "id");

  const resource = await getPublishedResourceById(
    resourceId,
    userId
  );

  res.status(200).json({
    success: true,
    data: resource,
  });
}

// ============================================================
// STUDENT - STREAM AUTHORIZED PDF
// ============================================================

export async function getPublishedResourceFileController(
  req: AuthenticatedRequest,
  res: Response
) {
  const userId = getAuthenticatedUserId(req);
  const resourceId = getParam(req, "id");
  const file = await getPublishedResourceFile(resourceId, userId);

  try {
    const upstream = await axios.get(file.url, {
      responseType: "stream",
      timeout: 30000,
      headers: req.headers.range ? { Range: req.headers.range } : undefined,
      validateStatus: (status) => status === 200 || status === 206,
    });

    res.status(upstream.status);
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `inline; filename="${file.fileName.replace(/["\\\\\r\n]/g, "_")}"`
    );
    res.setHeader("Cache-Control", "private, no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");
    for (const header of ["content-length", "content-range", "accept-ranges"]) {
      const value = upstream.headers[header];
      if (value) res.setHeader(header, value);
    }

    upstream.data.on("error", () => res.destroy());
    upstream.data.pipe(res);
  } catch {
    if (!res.headersSent) {
      res.status(502).json({
        success: false,
        message: "Unable to retrieve the academic resource file.",
      });
    } else {
      res.destroy();
    }
  }
}

// ============================================================
// PROCESS RESOURCE OCR
// ============================================================

export async function processResourceOcrController(
  req: AuthenticatedRequest,
  res: Response
) {
  const actor = getResourceActor(req);
  const resourceId = getParam(req, "id");

  const resource = await processResourceOcr(
    resourceId,
    actor
  );

  res.status(200).json({
    success: true,
    data: resource,
  });
}

// ============================================================
// UPDATE RESOURCE TEXT
// ============================================================

export async function updateResourceTextController(
  req: AuthenticatedRequest,
  res: Response
) {
  const actor = getResourceActor(req);
  const resourceId = getParam(req, "id");

  const resource = await updateResourceText(
    resourceId,
    req.body.extractedText,
    actor
  );

  res.status(200).json({
    success: true,
    data: resource,
  });
}

// ============================================================
// PUBLISH RESOURCE
// ============================================================

export async function publishResourceController(
  req: AuthenticatedRequest,
  res: Response
) {
  const actor = getResourceActor(req);
  const resourceId = getParam(req, "id");

  const resource = await publishResource(
    resourceId,
    actor
  );

  res.status(200).json({
    success: true,
    data: resource,
  });
}

// ============================================================
// UNPUBLISH RESOURCE
// ============================================================

export async function unpublishResourceController(
  req: AuthenticatedRequest,
  res: Response
) {
  const actor = getResourceActor(req);
  const resourceId = getParam(req, "id");

  const resource = await unpublishResource(
    resourceId,
    actor
  );

  res.status(200).json({
    success: true,
    data: resource,
  });
}

// ============================================================
// DELETE ORIGINAL RESOURCE FILE
// ============================================================

export async function deleteResourceOriginalController(
  req: AuthenticatedRequest,
  res: Response
) {
  const actor = getResourceActor(req);
  const resourceId = getParam(req, "id");

  const resource = await deleteResourceOriginal(
    resourceId,
    actor
  );

  res.status(200).json({
    success: true,
    data: resource,
  });
}

// ============================================================
// DELETE ENTIRE RESOURCE
// ============================================================

export async function deleteResourceController(
  req: AuthenticatedRequest,
  res: Response
) {
  const actor = getResourceActor(req);
  const resourceId = getParam(req, "id");

  await deleteResource(resourceId, actor);

  res.status(200).json({
    success: true,
    message: "Resource deleted successfully.",
  });
}

