import { createWorker } from "tesseract.js";

import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/AppError";

import { ResourceSourceType } from "../../generated/prisma/client";

export async function processResourceOcr(resourceId: string) {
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

  // OCR only makes sense for uploaded images/scans.
  if (resource.sourceType !== ResourceSourceType.IMAGE) {
    throw new AppError(
      "OCR can only be performed on image resources.",
      400,
      "OCR_NOT_SUPPORTED"
    );
  }

  // The original image must still exist because it is the OCR source.
  if (!resource.originalUrl) {
    throw new AppError(
      "Original resource file is not available.",
      400,
      "ORIGINAL_FILE_NOT_AVAILABLE"
    );
  }

  const worker = await createWorker("eng");

  try {
    const result = await worker.recognize(resource.originalUrl);

    const extractedText = result.data.text.trim();

    if (!extractedText) {
      throw new AppError(
        "No readable text was detected in the image.",
        422,
        "OCR_NO_TEXT_DETECTED"
      );
    }

    /*
     * OCR output is saved as the digital version.
     *
     * We deliberately set published = false because
     * the administrator must review/correct the OCR result
     * before students can see it.
     */
    const updatedResource = await prisma.academicResource.update({
      where: {
        id: resourceId,
      },
      data: {
        extractedText,
        published: false,
      },
    });

    return updatedResource;
  } finally {
    await worker.terminate();
  }
}