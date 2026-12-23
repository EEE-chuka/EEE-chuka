
import { prisma } from "../../lib/prisma";
import cloudinary from "../../lib/cloudinary";
import { AppError } from "../../utils/AppError";
import { createAuditLog } from "../audit-logs/audit-logs.writer";
import {
  deleteHeroImage,
  uploadHeroImage,
} from "./hero.upload";

import type { UploadApiResponse } from "cloudinary";

// ============================================================
// TYPES
// ============================================================

export interface CreateHeroSlideInput {
  title: string;
  description?: string;
  altText?: string;
  buttonText?: string;
  linkUrl?: string;
  sortOrder?: number;
  isActive?: boolean;
  startsAt?: string | null;
  endsAt?: string | null;
}

export type UpdateHeroSlideInput =
  Partial<CreateHeroSlideInput>;

const ALLOWED_IMAGE_FORMATS = new Set([
  "jpg",
  "jpeg",
  "png",
  "webp",
]);

// ============================================================
// VALIDATION HELPERS
// ============================================================

function normalizeHeroSlideInput<T extends Partial<CreateHeroSlideInput>>(
  input: T
): T {
  const rawSortOrder = input.sortOrder as unknown;
  const rawIsActive = input.isActive as unknown;

  let sortOrder: number | undefined;
  let isActive: boolean | undefined;

  if (rawSortOrder !== undefined) {
    sortOrder = Number(rawSortOrder);
  }

  if (rawIsActive !== undefined) {
    if (rawIsActive === true || rawIsActive === "true") {
      isActive = true;
    } else if (
      rawIsActive === false ||
      rawIsActive === "false"
    ) {
      isActive = false;
    } else {
      throw new AppError(
        "isActive must be either true or false.",
        400,
        "INVALID_HERO_ACTIVE_STATUS"
      );
    }
  }

  return {
    ...input,
    sortOrder,
    isActive,
  };
}

function validateHeroSlideInput(
  input: CreateHeroSlideInput
) {
  if (!input.title?.trim()) {
    throw new AppError(
      "Hero slide title is required.",
      400,
      "HERO_TITLE_REQUIRED"
    );
  }

  if (
    input.sortOrder !== undefined &&
    (!Number.isInteger(input.sortOrder) ||
      input.sortOrder < 0)
  ) {
    throw new AppError(
      "Sort order must be a non-negative integer.",
      400,
      "INVALID_HERO_SORT_ORDER"
    );
  }

  if (input.linkUrl) {
    try {
      const url = new URL(input.linkUrl);

      if (!["http:", "https:"].includes(url.protocol)) {
        throw new Error("Invalid protocol");
      }
    } catch {
      throw new AppError(
        "Enter a valid HTTP or HTTPS link URL.",
        400,
        "INVALID_HERO_LINK"
      );
    }
  }

  if (input.buttonText && !input.linkUrl) {
    throw new AppError(
      "A link URL is required when a button is provided.",
      400,
      "HERO_BUTTON_LINK_REQUIRED"
    );
  }

  const startsAt = input.startsAt
    ? new Date(input.startsAt)
    : null;

  const endsAt = input.endsAt
    ? new Date(input.endsAt)
    : null;

  if (startsAt && Number.isNaN(startsAt.getTime())) {
    throw new AppError(
      "Invalid hero slide start date.",
      400,
      "INVALID_HERO_START_DATE"
    );
  }

  if (endsAt && Number.isNaN(endsAt.getTime())) {
    throw new AppError(
      "Invalid hero slide end date.",
      400,
      "INVALID_HERO_END_DATE"
    );
  }

  if (startsAt && endsAt && startsAt >= endsAt) {
    throw new AppError(
      "The end date must be later than the start date.",
      400,
      "INVALID_HERO_SCHEDULE"
    );
  }

  return {
    startsAt,
    endsAt,
  };
}

// ============================================================
// CLOUDINARY HELPERS
// ============================================================

async function uploadAndValidateHeroImage(
  file: Express.Multer.File
): Promise<UploadApiResponse> {
  if (!file) {
    throw new AppError(
      "A hero image is required.",
      400,
      "HERO_IMAGE_REQUIRED"
    );
  }

  const uploadedImage = await uploadHeroImage(file.buffer);

  if (
    !ALLOWED_IMAGE_FORMATS.has(
      uploadedImage.format.toLowerCase()
    )
  ) {
    await deleteHeroImage(uploadedImage.public_id);

    throw new AppError(
      "Only JPEG, PNG, and WebP images are allowed.",
      400,
      "INVALID_HERO_IMAGE_FORMAT"
    );
  }

  return uploadedImage;
}

async function removeHeroImage(publicId: string) {
  try {
    await deleteHeroImage(publicId);
  } catch (error) {
    console.error(
      "[Homepage] Failed to delete Cloudinary image:",
      {
        publicId,
        error,
      }
    );
  }
}

function getOptimizedImageUrl(publicId: string) {
  return cloudinary.url(publicId, {
    secure: true,
    transformation: [
      {
        width: 1920,
        crop: "limit",
        quality: "auto",
        fetch_format: "auto",
      },
    ],
  });
}

function formatHeroSlide<T extends {
  publicId: string;
  imageUrl: string;
}>(slide: T) {
  return {
    ...slide,
    imageUrl: getOptimizedImageUrl(slide.publicId),
  };
}

// ============================================================
// ADMIN - CREATE HERO SLIDE
// ============================================================

export async function createHeroSlide(
  input: CreateHeroSlideInput,
  file: Express.Multer.File,
  actorId: string,
) {
  const normalizedInput = normalizeHeroSlideInput(input);

  const { startsAt, endsAt } =
    validateHeroSlideInput(normalizedInput);

  const uploadedImage = await uploadAndValidateHeroImage(file);

  try {
    const slide = await prisma.$transaction(async (tx) => {
      const createdSlide = await tx.heroSlide.create({
        data: {
          title: input.title.trim(),
          description: input.description?.trim() || null,
          altText: input.altText?.trim() || null,

          imageUrl: uploadedImage.secure_url,
          publicId: uploadedImage.public_id,
          format: uploadedImage.format,
          width: uploadedImage.width,
          height: uploadedImage.height,
          bytes: uploadedImage.bytes,

          buttonText: input.buttonText?.trim() || null,
          linkUrl: input.linkUrl || null,

          sortOrder: normalizedInput.sortOrder ?? 0,
          isActive: normalizedInput.isActive ?? false,

          startsAt,
          endsAt,
        },
      });

      await createAuditLog(tx, {
        action: "HERO_SLIDE_CREATED",
        entityType: "HERO_SLIDE",
        entityId: createdSlide.id,
        description: `Created homepage hero slide "${createdSlide.title}".`,
        actorId,
        metadata: {
          title: createdSlide.title,
          isActive: createdSlide.isActive,
          sortOrder: createdSlide.sortOrder,
        },
      });

      return createdSlide;
    });

    return formatHeroSlide(slide);
  } catch (error) {
    await removeHeroImage(uploadedImage.public_id);
    throw error;
  }
}

// ============================================================
// ADMIN - GET ALL HERO SLIDES
// ============================================================

export async function listHeroSlides() {
  const slides = await prisma.heroSlide.findMany({
    orderBy: [
      { sortOrder: "asc" },
      { createdAt: "desc" },
    ],
  });

  return slides.map(formatHeroSlide);
}

// ============================================================
// PUBLIC - GET ACTIVE HERO SLIDES
// ============================================================

export async function listActiveHeroSlides() {
  const now = new Date();

  const slides = await prisma.heroSlide.findMany({
    where: {
      isActive: true,

      AND: [
        {
          OR: [
            { startsAt: null },
            { startsAt: { lte: now } },
          ],
        },
        {
          OR: [
            { endsAt: null },
            { endsAt: { gt: now } },
          ],
        },
      ],
    },

    orderBy: [
      { sortOrder: "asc" },
      { createdAt: "desc" },
    ],
  });

  return slides.map(formatHeroSlide);
}

// ============================================================
// ADMIN - UPDATE HERO SLIDE
// ============================================================


export async function updateHeroSlide(
  slideId: string,
  input: UpdateHeroSlideInput,
  actorId: string,
  file?: Express.Multer.File,
) {
  const normalizedInput = normalizeHeroSlideInput(input);

  const existingSlide = await prisma.heroSlide.findUnique({
    where: { id: slideId },
  });

  if (!existingSlide) {
    throw new AppError(
      "Hero slide not found.",
      404,
      "HERO_SLIDE_NOT_FOUND",
    );
  }

  const { startsAt, endsAt } = validateHeroSlideInput({
    title: normalizedInput.title ?? existingSlide.title,
    description: normalizedInput.description,
    altText: normalizedInput.altText,
    buttonText: normalizedInput.buttonText,
    linkUrl: normalizedInput.linkUrl,
    sortOrder: normalizedInput.sortOrder,
    startsAt:
      normalizedInput.startsAt !== undefined
        ? normalizedInput.startsAt
        : existingSlide.startsAt?.toISOString() ?? null,
    endsAt:
      normalizedInput.endsAt !== undefined
        ? normalizedInput.endsAt
        : existingSlide.endsAt?.toISOString() ?? null,
  });

  let uploadedImage: UploadApiResponse | undefined;

  if (file) {
    uploadedImage = await uploadAndValidateHeroImage(file);
  }

  try {
    const updatedSlide = await prisma.$transaction(async (tx) => {
      const updated = await tx.heroSlide.update({
        where: { id: slideId },
        data: {
          ...(normalizedInput.title !== undefined && {
            title: normalizedInput.title.trim(),
          }),

          ...(normalizedInput.description !== undefined && {
            description: normalizedInput.description.trim() || null,
          }),

          ...(normalizedInput.altText !== undefined && {
            altText: normalizedInput.altText.trim() || null,
          }),

          ...(normalizedInput.buttonText !== undefined && {
            buttonText: normalizedInput.buttonText.trim() || null,
          }),

          ...(normalizedInput.linkUrl !== undefined && {
            linkUrl: normalizedInput.linkUrl || null,
          }),

          ...(normalizedInput.sortOrder !== undefined && {
            sortOrder: normalizedInput.sortOrder,
          }),

          ...(normalizedInput.isActive !== undefined && {
            isActive: normalizedInput.isActive,
          }),

          ...(normalizedInput.startsAt !== undefined && {
            startsAt,
          }),

          ...(normalizedInput.endsAt !== undefined && {
            endsAt,
          }),

          ...(uploadedImage && {
            imageUrl: uploadedImage.secure_url,
            publicId: uploadedImage.public_id,
            format: uploadedImage.format,
            width: uploadedImage.width,
            height: uploadedImage.height,
            bytes: uploadedImage.bytes,
          }),
        },
      });

      await createAuditLog(tx, {
        action: "HERO_SLIDE_UPDATED",
        entityType: "HERO_SLIDE",
        entityId: updated.id,
        description: `Updated homepage hero slide "${updated.title}".`,
        actorId,
        metadata: {
          previousTitle: existingSlide.title,
          newTitle: updated.title,
          previousIsActive: existingSlide.isActive,
          newIsActive: updated.isActive,
          imageReplaced: Boolean(uploadedImage),
        },
      });

      return updated;
    });

    if (uploadedImage) {
      await removeHeroImage(existingSlide.publicId);
    }

    return formatHeroSlide(updatedSlide);
  } catch (error) {
    if (uploadedImage) {
      await removeHeroImage(uploadedImage.public_id);
    }

    throw error;
  }
}


// ============================================================
// ADMIN - DELETE HERO SLIDE
// ============================================================

export async function deleteHeroSlide(
  slideId: string,
  actorId: string,
) {
  const existingSlide = await prisma.heroSlide.findUnique({
    where: { id: slideId },
  });

  if (!existingSlide) {
    throw new AppError(
      "Hero slide not found.",
      404,
      "HERO_SLIDE_NOT_FOUND",
    );
  }

  await prisma.$transaction(async (tx) => {
    await tx.heroSlide.delete({
      where: { id: slideId },
    });

    await createAuditLog(tx, {
      action: "HERO_SLIDE_DELETED",
      entityType: "HERO_SLIDE",
      entityId: slideId,
      description: `Deleted homepage hero slide "${existingSlide.title}".`,
      actorId,
      metadata: {
        title: existingSlide.title,
        publicId: existingSlide.publicId,
      },
    });
  });

  await removeHeroImage(existingSlide.publicId);

  return {
    message: "Hero slide deleted successfully.",
  };
}
