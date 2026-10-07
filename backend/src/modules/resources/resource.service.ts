import cloudinary from "../../lib/cloudinary";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/AppError";
import {
  ResourceSourceType,
  ResourceType,
} from "../../generated/prisma/client";

interface CreateResourceInput {
  userId: string;
  title: string;
  description?: string;
  resourceType: ResourceType;
  sourceType: ResourceSourceType;
  unitId: string;
  academicYearId: string;
  semester: number;
  file: Express.Multer.File;
}

/**
 * ============================================================
 * CREATE RESOURCE
 * ============================================================
 */

export async function createResource({
  userId,
  title,
  description,
  resourceType,
  sourceType,
  unitId,
  academicYearId,
  semester,
  file,
}: CreateResourceInput) {
  const unit = await prisma.unit.findUnique({
    where: { id: unitId },
  });

  if (!unit) {
    throw new AppError(
      "Unit not found.",
      404,
      "UNIT_NOT_FOUND"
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

  /*
   * DIGITAL resources currently use PDF files.
   */
  if (
    sourceType === ResourceSourceType.DIGITAL &&
    file.mimetype !== "application/pdf"
  ) {
    throw new AppError(
      "Digital resources must be uploaded as PDF files.",
      400,
      "INVALID_DIGITAL_RESOURCE_FILE"
    );
  }

  /*
   * IMAGE resources must actually be images.
   */
  if (
    sourceType === ResourceSourceType.IMAGE &&
    !file.mimetype.startsWith("image/")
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

  const resource = await prisma.academicResource.create({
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

      uploadedById: userId,

      /*
       * Every newly uploaded resource requires
       * admin review before students can see it.
       */
      published: false,
    },

    include: {
      unit: true,
      academicYear: true,
    },
  });

  return resource;
}

/**
 * ============================================================
 * CLOUDINARY UPLOAD
 * ============================================================
 */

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
        resource_type:
          sourceType === ResourceSourceType.IMAGE
            ? "image"
            : "raw",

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

/**
 * ============================================================
 * ADMIN - GET ALL RESOURCES
 * ============================================================
 *
 * Admins can see both published and unpublished resources.
 */

export async function getResources(options?: {
  unitId?: string;
  resourceType?: ResourceType;
  published?: boolean;
}) {
  return prisma.academicResource.findMany({
    where: {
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

      ...(options?.published !== undefined
        ? {
            published: options.published,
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
}

/**
 * ============================================================
 * ADMIN - GET RESOURCE BY ID
 * ============================================================
 *
 * Admins can see the complete resource, including
 * the original file information and extracted text.
 */

export async function getResourceById(
  resourceId: string
) {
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

/**
 * ============================================================
 * STUDENT - GET PUBLISHED RESOURCES
 * ============================================================
 *
 * IMPORTANT:
 * Students never receive:
 *
 * - originalPublicId
 * - originalUrl
 * - originalFileName
 *
 * for IMAGE resources.
 */

export async function getPublishedResources(options?: {
  unitId?: string;
  resourceType?: ResourceType;
}) {
  const resources = await prisma.academicResource.findMany({
    where: {
      published: true,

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

/**
 * ============================================================
 * STUDENT - GET ONE PUBLISHED RESOURCE
 * ============================================================
 */

export async function getPublishedResourceById(
  resourceId: string
) {
  const resource = await prisma.academicResource.findFirst({
    where: {
      id: resourceId,
      published: true,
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
 * ============================================================
 * STUDENT RESOURCE TRANSFORMATION
 * ============================================================
 *
 * DIGITAL:
 * Student receives the digital PDF URL.
 *
 * IMAGE:
 * Student receives ONLY the extracted digital text.
 *
 * The original image is never returned.
 */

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

  return {
    id: resource.id,
    title: resource.title,
    description: resource.description,

    resourceType: resource.resourceType,
    sourceType: resource.sourceType,

    unit: resource.unit,
    academicYear: resource.academicYear,
    semester: resource.semester,

    /*
     * For DIGITAL resources the uploaded PDF itself
     * is the student-facing digital resource.
     */
    digitalUrl: resource.originalUrl,
    fileName: resource.originalFileName,

    published: resource.published,

    createdAt: resource.createdAt,
    updatedAt: resource.updatedAt,
  };
}

/**
 * ============================================================
 * PUBLISH RESOURCE
 * ============================================================
 */

export async function publishResource(
  resourceId: string
) {
  const resource = await prisma.academicResource.findUnique({
    where: {
      id: resourceId,
    },
  });

  if (!resource) {
    throw new AppError(
      "Resource not found.",
      404,
      "RESOURCE_NOT_FOUND"
    );
  }

  /*
   * IMAGE resources cannot be published until OCR
   * has produced digital text.
   */
  if (resource.sourceType === ResourceSourceType.IMAGE) {
    if (!resource.extractedText?.trim()) {
      throw new AppError(
        "This image resource must be processed and reviewed before publishing.",
        400,
        "RESOURCE_NOT_READY_FOR_PUBLICATION"
      );
    }
  }

  return prisma.academicResource.update({
    where: {
      id: resourceId,
    },

    data: {
      published: true,
    },
  });
}

/**
 * ============================================================
 * UNPUBLISH RESOURCE
 * ============================================================
 */

export async function unpublishResource(
  resourceId: string
) {
  const resource = await prisma.academicResource.findUnique({
    where: {
      id: resourceId,
    },
  });

  if (!resource) {
    throw new AppError(
      "Resource not found.",
      404,
      "RESOURCE_NOT_FOUND"
    );
  }

  return prisma.academicResource.update({
    where: {
      id: resourceId,
    },

    data: {
      published: false,
    },
  });
}

/**
 * ============================================================
 * UPDATE OCR / DIGITAL TEXT
 * ============================================================
 */

export async function updateResourceText(
  resourceId: string,
  extractedText: string
) {
  const resource = await prisma.academicResource.findUnique({
    where: {
      id: resourceId,
    },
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

  return prisma.academicResource.update({
    where: {
      id: resourceId,
    },

    data: {
      extractedText: extractedText.trim(),

      /*
       * Any modification requires another admin review
       * before the resource becomes visible.
       */
      published: false,
    },
  });
}

/**
 * ============================================================
 * DELETE ORIGINAL SOURCE ONLY
 * ============================================================
 *
 * The AcademicResource database record remains.
 *
 * This is useful after an IMAGE resource has been
 * successfully converted into its digital version.
 */

export async function deleteResourceOriginal(resourceId: string) {
  const resource = await prisma.academicResource.findUnique({
    where: {
      id: resourceId,
    },
  });

  if (!resource) {
    throw new AppError(
      "Resource not found.",
      404,
      "RESOURCE_NOT_FOUND"
    );
  }

  // For DIGITAL resources, the original PDF is the
  // student-facing digital resource itself.
  //
  // Deleting it would make the published resource unusable.
  if (resource.sourceType === ResourceSourceType.DIGITAL) {
    throw new AppError(
      "The original file of a digital resource cannot be deleted because it is the student-facing digital version.",
      400,
      "DIGITAL_RESOURCE_ORIGINAL_REQUIRED"
    );
  }

  // At this point the resource must be an IMAGE resource.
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

  return prisma.academicResource.update({
    where: {
      id: resourceId,
    },
    data: {
      originalFileName: null,
      originalPublicId: null,
      originalUrl: null,
    },
  });
}

/**
 * ============================================================
 * DELETE ENTIRE RESOURCE
 * ============================================================
 *
 * Deletes:
 *
 * 1. Original Cloudinary file
 * 2. AcademicResource database record
 */

export async function deleteResource(
  resourceId: string
) {
  const resource = await prisma.academicResource.findUnique({
    where: {
      id: resourceId,
    },
  });

  if (!resource) {
    throw new AppError(
      "Resource not found.",
      404,
      "RESOURCE_NOT_FOUND"
    );
  }

  if (resource.originalPublicId) {
    const destroyResult = await cloudinary.uploader.destroy(
      resource.originalPublicId,
      {
        resource_type:
          resource.sourceType === ResourceSourceType.IMAGE
            ? "image"
            : "raw",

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
        "RESOURCE_STORAGE_DELETE_FAILED"
      );
    }
  }

  await prisma.academicResource.delete({
    where: {
      id: resourceId,
    },
  });
}