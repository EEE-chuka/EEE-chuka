
import type { AuthenticatedUser } from "../auth/auth.types";
import { loadClassAccessContext } from "../auth/class-access.service";
import cloudinary from "../../lib/cloudinary";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/AppError";
import { createAuditLog } from "../audit-logs/audit-logs.writer";
import {
  ResourceSourceType,
  ResourceType,
} from "../../generated/prisma/client";

// ============================================================
// TYPES
// ============================================================

export interface ResourceActor {
  userId: string;
  platformRole: "USER" | "ADMIN" | "SUPER_ADMIN";
  organizationRoles: (
    | "STUDENT"
    | "CLASS_REP"
    | "CLUB_LEADER"
    | "TREASURER"
  )[];
}

interface CreateResourceInput extends ResourceActor {
  title: string;
  description?: string;
  resourceType: ResourceType;
  sourceType: ResourceSourceType;
  unitId: string;
  academicYearId: string;
  semester: number;
  file: Express.Multer.File;
}

interface ResourceFilters {
  unitId?: string;
  resourceType?: ResourceType;
  published?: boolean;
}

// ============================================================
// AUTHORIZATION HELPERS
// ============================================================
function isAdministrator(actor: ResourceActor): boolean {
  return (
    actor.platformRole === "ADMIN" ||
    actor.platformRole === "SUPER_ADMIN"
  );
}

function toAuthenticatedUser(
  actor: ResourceActor
): AuthenticatedUser {
  return {
    id: actor.userId,
    platformRole: actor.platformRole,
    organizationRoles: actor.organizationRoles,
  };
}
/**
 * ADMIN and SUPER_ADMIN have unrestricted resource access.
 *
 * CLASS_REP can manage resources belonging only to
 * their assigned class.
// ============================================================
// AUTHORIZATION HELPERS
// ============================================================

function isAdministrator(actor: ResourceActor): boolean {
  return (
    actor.platformRole === "ADMIN" ||
    actor.platformRole === "SUPER_ADMIN"
  );
}

function toAuthenticatedUser(
  actor: ResourceActor
): AuthenticatedUser {
  return {
    id: actor.userId,
    platformRole: actor.platformRole,
    organizationRoles: actor.organizationRoles,
  };
}

/**
 * Verify that the actor can manage resources belonging
 * to the specified class.
 *
 * ADMIN and SUPER_ADMIN retain unrestricted access.
 * Main Class Reps have full access to their own class.
 * Assistants require MANAGE_RESOURCES.
 */
async function assertCanManageClassResources(
  actor: ResourceActor,
  classListId: string
) {
  if (isAdministrator(actor)) {
    return;
  }

  const access = await loadClassAccessContext(
    toAuthenticatedUser(actor),
    classListId
  );

  if (
    !access.isMainRepresentative &&
    !access.permissions.includes("MANAGE_RESOURCES")
  ) {
    throw new AppError(
      "You do not have permission to manage resources for this class.",
      403,
      "RESOURCE_MANAGEMENT_FORBIDDEN"
    );
  }
}

/**
 * Verify that a resource belongs to a class the actor
 * is authorized to manage.
 */
export async function assertResourceAccess(
  resourceId: string,
  actor: ResourceActor
) {
  const resource = await prisma.academicResource.findUnique({
    where: {
      id: resourceId,
    },
    select: {
      id: true,
      unit: {
        select: {
          classListId: true,
        },
      },
    },
  });

  if (!resource) {
    throw new AppError(
      "Resource not found.",
      404,
      "RESOURCE_NOT_FOUND"
    );
  }

  await assertCanManageClassResources(
    actor,
    resource.unit.classListId
  );
}

// ============================================================
// CREATE RESOURCE
// ============================================================

export async function createResource({
  userId,
  platformRole,
  organizationRoles,
  title,
  description,
  resourceType,
  sourceType,
  unitId,
  academicYearId,
  semester,
  file,
}: CreateResourceInput) {
  const actor: ResourceActor = {
    userId,
    platformRole,
    organizationRoles,
  };

  const unit = await prisma.unit.findUnique({
    where: { id: unitId },
    include: {
      classList: {
        select: {
          id: true,
          representativeId: true,
          academicYearId: true,
          semester: true,
        },
      },
    },
  });

  if (!unit) {
    throw new AppError(
      "Unit not found.",
      404,
      "UNIT_NOT_FOUND"
    );
  }

  await assertCanManageClassResources(actor, unit.classList.id);

  if (unit.classList.academicYearId !== academicYearId) {
    throw new AppError(
      "The selected academic year does not belong to this unit's class.",
      400,
      "RESOURCE_ACADEMIC_YEAR_MISMATCH"
    );
  }

  if (unit.classList.semester !== semester) {
    throw new AppError(
      "The selected semester does not match this unit's class.",
      400,
      "RESOURCE_SEMESTER_MISMATCH"
    );
  }

  const academicYear = await prisma.academicYear.findUnique({
    where: { id: academicYearId },
  });

  if (!academicYear) {
    throw new AppError(
      "Academic year not found.",
      404,
      "ACADEMIC_YEAR_NOT_FOUND"
    );
  }

  const hasPdfSignature =
    file.buffer.subarray(0, 5).toString("ascii") === "%PDF-";
  const hasJpegSignature =
    file.buffer[0] === 0xff &&
    file.buffer[1] === 0xd8 &&
    file.buffer[2] === 0xff;
  const hasPngSignature =
    file.buffer.subarray(0, 8).equals(
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
    );
  const hasWebpSignature =
    file.buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    file.buffer.subarray(8, 12).toString("ascii") === "WEBP";

  if (
    sourceType === ResourceSourceType.DIGITAL &&
    (file.mimetype !== "application/pdf" || !hasPdfSignature)
  ) {
    throw new AppError(
      "Digital resources must be uploaded as PDF files.",
      400,
      "INVALID_DIGITAL_RESOURCE_FILE"
    );
  }

  if (
    sourceType === ResourceSourceType.IMAGE &&
    (
      !file.mimetype.startsWith("image/") ||
      !(hasJpegSignature || hasPngSignature || hasWebpSignature)
    )
  ) {
    throw new AppError(
      "Image resources must be uploaded as image files.",
      400,
      "INVALID_IMAGE_RESOURCE_FILE"
    );
  }

  const uploadResult = await uploadResourceToCloudinary(
    file,
    sourceType
  );

  try {
    return await prisma.$transaction(async (tx) => {
      const resource = await tx.academicResource.create({
        data: {
          title,
          description,
          resourceType,
          sourceType,
          unitId,
          academicYearId,
          semester,
          originalFileName: file.originalname,
          originalPublicId: uploadResult.public_id,
          originalUrl: uploadResult.secure_url,
          originalFileSize: file.size,
          mimeType: file.mimetype,
          uploadedById: userId,
          published: false,
        },
        include: {
          unit: true,
          academicYear: true,
        },
      });

      await createAuditLog(tx, {
        action: "RESOURCE_CREATED",
        entityType: "ACADEMIC_RESOURCE",
        entityId: resource.id,
        description: `Uploaded academic resource "${resource.title}".`,
        actorId: userId,
        metadata: {
          title: resource.title,
          resourceType: resource.resourceType,
          sourceType: resource.sourceType,
          unitId: resource.unitId,
          academicYearId: resource.academicYearId,
          semester: resource.semester,
          originalFileName: resource.originalFileName,
          originalFileSize: resource.originalFileSize,
          published: resource.published,
        },
      });

      return resource;
    });
  } catch (error) {
    // Remove the uploaded file if the database transaction fails.
    try {
      await cloudinary.uploader.destroy(uploadResult.public_id, {
        resource_type: "image",
        type:
          sourceType === ResourceSourceType.DIGITAL
            ? "authenticated"
            : "upload",
      });
    } catch {
      // Preserve the original database error.
    }

    throw error;
  }
}

// ============================================================
// CLOUDINARY UPLOAD
// ============================================================


function uploadResourceToCloudinary(
  file: Express.Multer.File,
  sourceType: ResourceSourceType
) {
  return new Promise<{
    public_id: string;
    secure_url: string;
  }>((resolve, reject) => {
    const folder =
      sourceType === ResourceSourceType.IMAGE
        ? "engineering-hub/resources/images"
        : "engineering-hub/resources/digital";

    const stream = cloudinary.uploader.upload_stream(
      {
        // Both PDFs and images use Cloudinary's image resource type.
        // This allows PDFs to be delivered through PDF-compatible URLs.
        resource_type: "image",
        type:
          sourceType === ResourceSourceType.DIGITAL
            ? "authenticated"
            : "upload",
        folder,
      },

      (error, result) => {
        if (error || !result) {
          reject(
            new AppError(
              "Failed to upload resource to storage.",
              500,
              "RESOURCE_STORAGE_UPLOAD_FAILED"
            )
          );

          return;
        }

        resolve({
          public_id: result.public_id,
          secure_url: result.secure_url,
        });
      }
    );

    stream.end(file.buffer);
  });
}


// ============================================================
// GET ALL MANAGED RESOURCES
// ============================================================

/**
 * ADMIN:
 * Returns resources across all classes.
 *
 * CLASS_REP:
 * Returns resources belonging only to their assigned class.
 *
 * Both can see published and unpublished resources.
 */
export async function getResources(
  options: ResourceFilters,
  actor: ResourceActor
) {
  const resources = await prisma.academicResource.findMany({
    where: {
      ...(options.unitId
        ? { unitId: options.unitId }
        : {}),

      ...(options.resourceType
        ? { resourceType: options.resourceType }
        : {}),

      ...(options.published !== undefined
        ? { published: options.published }
        : {}),
    },

    include: {
      unit: true,
      academicYear: true,
    },

    orderBy: {
      createdAt: "desc",
    },
  });

  // Administrators can see resources across all classes.
  if (isAdministrator(actor)) {
    return resources;
  }

  // Filter resources according to class-specific permissions.
  const accessibleClassIds = new Set<string>();

  const classListIds = [
    ...new Set(
      resources.map((resource) => resource.unit.classListId)
    ),
  ];

  for (const classListId of classListIds) {
    try {
      await assertCanManageClassResources(
        actor,
        classListId
      );

      accessibleClassIds.add(classListId);
    } catch (error) {
      if (
        error instanceof AppError &&
        (
          error.statusCode === 403 ||
          error.statusCode === 404
        )
      ) {
        continue;
      }

      throw error;
    }
  }

  return resources.filter((resource) =>
    accessibleClassIds.has(resource.unit.classListId)
  );
}

// ============================================================
// GET RESOURCE BY ID - MANAGEMENT
// ============================================================

export async function getResourceById(
  resourceId: string,
  actor: ResourceActor
) {
  await assertResourceAccess(resourceId, actor);

  const resource = await prisma.academicResource.findUnique({
    where: {
      id: resourceId,
    },

    include: {
      unit: true,
      academicYear: true,
    },
  });

  if (!resource) {
    throw new AppError(
      "Resource not found.",
      404,
      "RESOURCE_NOT_FOUND"
    );
  }

  return resource;
}


// ============================================================
// STUDENT RESOURCE AUTHORIZATION
// ============================================================

/**
 * Resolve the authenticated student's approved class list.
 *
 * Required conditions:
 * - Student profile must be ACTIVE.
 * - Eligible student record must be ELIGIBLE.
 * - Class list must be APPROVED.
 */
async function getStudentClassListId(
  userId: string
): Promise<string> {
  const studentProfile = await prisma.studentProfile.findUnique({
    where: {
      userId,
    },

    select: {
      status: true,

      eligibleStudent: {
        select: {
          eligibilityStatus: true,

          classList: {
            select: {
              id: true,
              status: true,
            },
          },
        },
      },
    },
  });

  if (!studentProfile) {
    throw new AppError(
      "Student profile not found.",
      403,
      "STUDENT_PROFILE_REQUIRED"
    );
  }

  if (studentProfile.status !== "ACTIVE") {
    throw new AppError(
      "Your student account is not active.",
      403,
      "STUDENT_ACCOUNT_INACTIVE"
    );
  }

  if (
    studentProfile.eligibleStudent.eligibilityStatus !==
    "ELIGIBLE"
  ) {
    throw new AppError(
       "Your student eligibility is not active.",
      403,
      "STUDENT_NOT_ELIGIBLE"
    );
  }

  const classList =
    studentProfile.eligibleStudent.classList;

  if (classList.status !== "APPROVED") {
    throw new AppError(
      "Your class list has not been approved.",
      403,
      "STUDENT_CLASS_NOT_APPROVED"
    );
  }

  return classList.id;
}

// ============================================================
// STUDENT - GET PUBLISHED RESOURCES
// ============================================================

/**
 * Returns published resources belonging only to
 * the authenticated student's approved class.
 *
 * IMAGE resources:
 * - Return extracted OCR text only.
 * - Never expose the original Cloudinary URL.
 * - Never expose the original Cloudinary public ID.
 *
 * DIGITAL resources:
 * - Return an application-owned file endpoint.
 * - The backend rechecks authorization and streams the PDF.
 */
export async function getPublishedResources(
  userId: string,
  options?: {
    unitId?: string;
    resourceType?: ResourceType;
  }
) {
  const classListId = await getStudentClassListId(userId);

  const resources = await prisma.academicResource.findMany({
    where: {
      published: true,

      unit: {
        is: {
          classListId,
        },
      },

      ...(options?.unitId
        ? {
            unitId: options.unitId,
          }
        : {}),

      ...(options?.resourceType
        ? {
            resourceType: options.resourceType,
          }
        : {}),
    },

    include: {
      unit: true,
      academicYear: true,
    },

    orderBy: {
      createdAt: "desc",
    },
  });

  return resources.map(toStudentResource);
}

// ============================================================
// STUDENT - GET ONE PUBLISHED RESOURCE
// ============================================================

export async function getPublishedResourceById(
  resourceId: string,
  userId: string
) {
  const classListId = await getStudentClassListId(userId);

  const resource = await prisma.academicResource.findFirst({
    where: {
      id: resourceId,
      published: true,

      unit: {
        is: {
          classListId,
        },
      },
    },

    include: {
      unit: true,
      academicYear: true,
    },
  });

  if (!resource) {
    throw new AppError(
      "Resource not found.",
      404,
      "RESOURCE_NOT_FOUND"
    );
  }

  return toStudentResource(resource);
}

/**
 * Resolve a published digital resource for an authorized student.
 * The Cloudinary URL remains server-side and is never returned to the browser.
 */
export async function getPublishedResourceFile(
  resourceId: string,
  userId: string
) {
  const classListId = await getStudentClassListId(userId);
  const resource = await prisma.academicResource.findFirst({
    where: {
      id: resourceId,
      published: true,
      sourceType: ResourceSourceType.DIGITAL,
      unit: { is: { classListId } },
    },
    select: {
      originalUrl: true,
      originalFileName: true,
      originalPublicId: true,
      mimeType: true,
    },
  });

  if (!resource?.originalUrl) {
    throw new AppError("Resource file not found.", 404, "RESOURCE_FILE_NOT_FOUND");
  }

  const storedUrl = new URL(resource.originalUrl);
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  if (
    storedUrl.protocol !== "https:" ||
    storedUrl.hostname !== "res.cloudinary.com" ||
    !cloudName ||
    !storedUrl.pathname.startsWith(`/${cloudName}/`)
  ) {
    throw new AppError("Resource storage URL is invalid.", 502, "RESOURCE_STORAGE_URL_INVALID");
  }

  // New academic PDFs use Cloudinary authenticated delivery. Legacy upload-type
  // PDFs remain supported during the transition, but their URLs stay server-side.
  const deliveryType = storedUrl.pathname.split("/")[3];
  const downloadUrl =
    deliveryType === "authenticated" && resource.originalPublicId
      ? cloudinary.utils.private_download_url(
          resource.originalPublicId,
          "pdf",
          {
            resource_type: "image",
            type: "authenticated",
            expires_at: Math.floor(Date.now() / 1000) + 60,
          }
        )
      : storedUrl.toString();

  return {
    url: downloadUrl,
    fileName: resource.originalFileName || "academic-resource.pdf",
  };
}

// ============================================================
// STUDENT RESOURCE TRANSFORMATION
// ============================================================

function toStudentResource(resource: {
  id: string;
  title: string;
  description: string | null;
  resourceType: ResourceType;
  sourceType: ResourceSourceType;
  unitId: string;
  academicYearId: string;
  semester: number;
  originalFileName: string | null;
  originalPublicId: string | null;
  originalUrl: string | null;
  extractedText: string | null;
  published: boolean;
  createdAt: Date;
  updatedAt: Date;
  unit: unknown;
  academicYear: unknown;
}) {
  // IMAGE resources expose OCR text only.
  if (resource.sourceType === ResourceSourceType.IMAGE) {
    return {
      id: resource.id,
      title: resource.title,
      description: resource.description,

      resourceType: resource.resourceType,
      sourceType: resource.sourceType,

      unit: resource.unit,
      academicYear: resource.academicYear,
      semester: resource.semester,

      extractedText: resource.extractedText,

      published: resource.published,

      createdAt: resource.createdAt,
      updatedAt: resource.updatedAt,
    };
  }

  // DIGITAL resources expose the direct Cloudinary PDF URL.
  return {
    id: resource.id,
    title: resource.title,
    description: resource.description,

    resourceType: resource.resourceType,
    sourceType: resource.sourceType,

    unit: resource.unit,
    academicYear: resource.academicYear,
    semester: resource.semester,

    fileUrl: `/api/resources/${resource.id}/file`,
    fileName: resource.originalFileName,

    published: resource.published,

    createdAt: resource.createdAt,
    updatedAt: resource.updatedAt,
  };
}


// ============================================================
// PUBLISH RESOURCE
// ============================================================

export async function publishResource(
  resourceId: string,
  actor: ResourceActor
) {
  await assertResourceAccess(resourceId, actor);

  const resource = await prisma.academicResource.findUnique({
    where: { id: resourceId },
  });

  if (!resource) {
    throw new AppError(
      "Resource not found.",
      404,
      "RESOURCE_NOT_FOUND"
    );
  }

  // IMAGE resources require reviewed OCR text.
  if (resource.sourceType === ResourceSourceType.IMAGE) {
    if (!resource.extractedText?.trim()) {
      throw new AppError(
        "This image resource must be processed and reviewed before publishing.",
        400,
        "RESOURCE_NOT_READY_FOR_PUBLICATION"
      );
    }
  }

  return prisma.$transaction(async (tx) => {
    const updated = await tx.academicResource.update({
      where: { id: resourceId },
      data: { published: true },
    });

    if (!resource.published) {
      await createAuditLog(tx, {
        action: "RESOURCE_PUBLISHED",
        entityType: "ACADEMIC_RESOURCE",
        entityId: resourceId,
        description: `Published academic resource "${resource.title}".`,
        actorId: actor.userId,
        metadata: {
          title: resource.title,
          unitId: resource.unitId,
          resourceType: resource.resourceType,
          sourceType: resource.sourceType,
          published: true,
        },
      });
    }

    return updated;
  });
}

// ============================================================
// UNPUBLISH RESOURCE
// ============================================================

export async function unpublishResource(
  resourceId: string,
  actor: ResourceActor
) {
  await assertResourceAccess(resourceId, actor);

  const resource = await prisma.academicResource.findUnique({
    where: { id: resourceId },
  });

  if (!resource) {
    throw new AppError(
      "Resource not found.",
      404,
      "RESOURCE_NOT_FOUND"
    );
  }

  return prisma.$transaction(async (tx) => {
    const updated = await tx.academicResource.update({
      where: { id: resourceId },
      data: { published: false },
    });

    if (resource.published) {
      await createAuditLog(tx, {
        action: "RESOURCE_UNPUBLISHED",
        entityType: "ACADEMIC_RESOURCE",
        entityId: resourceId,
        description: `Unpublished academic resource "${resource.title}".`,
        actorId: actor.userId,
        metadata: {
          title: resource.title,
          unitId: resource.unitId,
          resourceType: resource.resourceType,
          sourceType: resource.sourceType,
          published: false,
        },
      });
    }

    return updated;
  });
}

// ============================================================
// UPDATE OCR / DIGITAL TEXT
// ============================================================

export async function updateResourceText(
  resourceId: string,
  extractedText: string,
  actor: ResourceActor
) {
  await assertResourceAccess(resourceId, actor);

  const resource = await prisma.academicResource.findUnique({
    where: { id: resourceId },
  });

  if (!resource) {
    throw new AppError(
      "Resource not found.",
      404,
      "RESOURCE_NOT_FOUND"
    );
  }

  if (resource.sourceType !== ResourceSourceType.IMAGE) {
    throw new AppError(
      "Only image resources have editable extracted text.",
      400,
      "RESOURCE_TEXT_NOT_EDITABLE"
    );
  }

  if (!extractedText.trim()) {
    throw new AppError(
      "Extracted text cannot be empty.",
      400,
      "RESOURCE_TEXT_EMPTY"
    );
  }

  const normalizedText = extractedText.trim();

  return prisma.$transaction(async (tx) => {
    const updated = await tx.academicResource.update({
      where: { id: resourceId },
      data: {
        extractedText: normalizedText,

        // Changes require another review before publication.
        published: false,
      },
    });

    const textChanged =
      resource.extractedText !== normalizedText;

    const publicationReset = resource.published;

    if (textChanged || publicationReset) {
      await createAuditLog(tx, {
        action: "RESOURCE_TEXT_UPDATED",
        entityType: "ACADEMIC_RESOURCE",
        entityId: resourceId,
        description: `Updated extracted text for "${resource.title}".`,
        actorId: actor.userId,
        metadata: {
          title: resource.title,
          unitId: resource.unitId,
          previousTextLength: resource.extractedText?.length ?? 0,
          newTextLength: normalizedText.length,
          publicationReset,
        },
      });
    }

    return updated;
  });
}

// ============================================================
// DELETE ORIGINAL SOURCE ONLY
// ============================================================

export async function deleteResourceOriginal(
  resourceId: string,
  actor: ResourceActor
) {
  await assertResourceAccess(resourceId, actor);

  const resource = await prisma.academicResource.findUnique({
    where: { id: resourceId },
  });

  if (!resource) {
    throw new AppError(
      "Resource not found.",
      404,
      "RESOURCE_NOT_FOUND"
    );
  }

  if (resource.sourceType === ResourceSourceType.DIGITAL) {
    throw new AppError(
      "The original file of a digital resource cannot be deleted because it is the student-facing digital version.",
      400,
      "DIGITAL_RESOURCE_ORIGINAL_REQUIRED"
    );
  }

  if (!resource.originalPublicId) {
    throw new AppError(
      "Original file does not exist.",
      404,
      "ORIGINAL_FILE_NOT_FOUND"
    );
  }

  const destroyResult = await cloudinary.uploader.destroy(
    resource.originalPublicId,
    {
      resource_type: "image",
      type: "upload",
    }
  );

  if (
    destroyResult.result !== "ok" &&
    destroyResult.result !== "not found"
  ) {
    throw new AppError(
      "Failed to delete the original resource file.",
      500,
      "ORIGINAL_FILE_DELETE_FAILED"
    );
  }

  return prisma.$transaction(async (tx) => {
    const updated = await tx.academicResource.update({
      where: { id: resourceId },
      data: {
        originalFileName: null,
        originalPublicId: null,
        originalUrl: null,
      },
    });

    await createAuditLog(tx, {
      action: "RESOURCE_ORIGINAL_FILE_DELETED",
      entityType: "ACADEMIC_RESOURCE",
      entityId: resourceId,
      description: `Deleted the original image file for "${resource.title}".`,
      actorId: actor.userId,
      metadata: {
        title: resource.title,
        originalFileName: resource.originalFileName,
        originalPublicId: resource.originalPublicId,
        sourceType: resource.sourceType,
      },
    });

    return updated;
  });
}

// ============================================================
// DELETE ENTIRE RESOURCE
// ============================================================


export async function deleteResource(
  resourceId: string,
  actor: ResourceActor
) {
  await assertResourceAccess(resourceId, actor);

  const resource = await prisma.academicResource.findUnique({
    where: { id: resourceId },
  });

  if (!resource) {
    throw new AppError(
      "Resource not found.",
      404,
      "RESOURCE_NOT_FOUND"
    );
  }

  if (resource.originalPublicId) {
    let destroyResult = await cloudinary.uploader.destroy(
      resource.originalPublicId,
      {
        resource_type: "image",
        type:
          resource.sourceType === ResourceSourceType.DIGITAL
            ? "authenticated"
            : "upload",
      }
    );

    // Older academic PDFs were uploaded with public delivery.
    if (
      destroyResult.result === "not found" &&
      resource.sourceType === ResourceSourceType.DIGITAL
    ) {
      destroyResult = await cloudinary.uploader.destroy(
        resource.originalPublicId,
        {
          resource_type: "image",
          type: "upload",
        }
      );
    }

    // Preserve compatibility with the earliest raw-PDF upload workflow.
    if (
      destroyResult.result === "not found" &&
      resource.sourceType === ResourceSourceType.DIGITAL
    ) {
      destroyResult = await cloudinary.uploader.destroy(
        resource.originalPublicId,
        {
          resource_type: "raw",
          type: "upload",
        }
      );
    }

    if (
      destroyResult.result !== "ok" &&
      destroyResult.result !== "not found"
    ) {
      throw new AppError(
        "Failed to delete the original resource file.",
        500,
        "RESOURCE_STORAGE_DELETE_FAILED"
      );
    }
  }

  await prisma.$transaction(async (tx) => {
    await tx.academicResource.delete({
      where: { id: resourceId },
    });

    await createAuditLog(tx, {
      action: "RESOURCE_DELETED",
      entityType: "ACADEMIC_RESOURCE",
      entityId: resourceId,
      description: `Deleted academic resource "${resource.title}".`,
      actorId: actor.userId,
      metadata: {
        title: resource.title,
        resourceType: resource.resourceType,
        sourceType: resource.sourceType,
        unitId: resource.unitId,
        academicYearId: resource.academicYearId,
        semester: resource.semester,
        originalFileName: resource.originalFileName,
        published: resource.published,
      },
    });
  });
}

