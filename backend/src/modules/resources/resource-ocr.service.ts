

import axios from "axios";
import sharp from "sharp";
import { createWorker } from "tesseract.js";

import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/AppError";

import { ResourceSourceType } from "../../generated/prisma/client";

import {
  assertResourceAccess,
  type ResourceActor,
} from "./resource.service";

// ============================================================
// OCR WORKER
// ============================================================

// Reuse one English worker throughout the server's lifetime.
let workerPromise: ReturnType<typeof createWorker> | null = null;

// Prevent simultaneous jobs from competing for the same worker.
let ocrQueue: Promise<void> = Promise.resolve();

async function recognizeImage(imageBuffer: Buffer): Promise<string> {
  const task = ocrQueue.then(async () => {
    if (!workerPromise) {
      workerPromise = createWorker("eng").catch((error) => {
        workerPromise = null;
        throw error;
      });
    }

    const worker = await workerPromise;
    const result = await worker.recognize(imageBuffer);

    return result.data.text.trim();
  });

  // Keep the queue usable even when an OCR job fails.
  ocrQueue = task.then(
    () => undefined,
    () => undefined
  );

  return task;
}

// ============================================================
// IMAGE DOWNLOAD
// ============================================================

async function downloadResourceImage(url: string): Promise<Buffer> {
  try {
    const response = await axios.get<ArrayBuffer>(url, {
      responseType: "arraybuffer",
      timeout: 30000,
      maxContentLength: 10 * 1024 * 1024,
      maxBodyLength: 10 * 1024 * 1024,
    });

    return Buffer.from(response.data);
  } catch {
    throw new AppError(
      "Failed to retrieve the original image for OCR.",
      502,
      "OCR_IMAGE_DOWNLOAD_FAILED"
    );
  }
}

// ============================================================
// IMAGE PREPROCESSING
// ============================================================

async function preprocessImage(imageBuffer: Buffer): Promise<Buffer> {
  try {
    return await sharp(imageBuffer, {
      failOn: "none",
      limitInputPixels: 40000000,
    })
      // Correct rotation using image EXIF metadata.
      .rotate()

      // Keep images large enough for printed text recognition.
      .resize({
        width: 3000,
        withoutEnlargement: true,
        fit: "inside",
      })

      // Improve text visibility.
      .grayscale()
      .normalize()
      .sharpen()

      // Produce a consistent image format for OCR.
      .jpeg({
        quality: 90,
        mozjpeg: true,
      })
      .toBuffer();
  } catch {
    throw new AppError(
      "Failed to prepare the image for text recognition.",
      422,
      "OCR_IMAGE_PROCESSING_FAILED"
    );
  }
}

// ============================================================
// PROCESS RESOURCE OCR
// ============================================================

export async function processResourceOcr(
  resourceId: string,
  actor: ResourceActor
) {
  // ----------------------------------------------------------
  // Verify authorization and class ownership
  // ----------------------------------------------------------

  await assertResourceAccess(resourceId, actor);

  // ----------------------------------------------------------
  // Retrieve resource
  // ----------------------------------------------------------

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

  // ----------------------------------------------------------
  // Validate resource type
  // ----------------------------------------------------------

  if (resource.sourceType !== ResourceSourceType.IMAGE) {
    throw new AppError(
      "OCR can only be performed on image resources.",
      400,
      "OCR_NOT_SUPPORTED"
    );
  }

  // ----------------------------------------------------------
  // Validate original image availability
  // ----------------------------------------------------------

  if (!resource.originalUrl) {
    throw new AppError(
      "Original resource file is not available.",
      400,
      "ORIGINAL_FILE_NOT_AVAILABLE"
    );
  }

  // ----------------------------------------------------------
  // Download and preprocess image
  // ----------------------------------------------------------

  const originalImage = await downloadResourceImage(
    resource.originalUrl
  );

  const processedImage = await preprocessImage(originalImage);

  // ----------------------------------------------------------
  // Perform OCR using the reusable worker
  // ----------------------------------------------------------

  const extractedText = await recognizeImage(processedImage);

  if (!extractedText) {
    throw new AppError(
      "No readable text was detected in the image.",
      422,
      "OCR_NO_TEXT_DETECTED"
    );
  }

  // ----------------------------------------------------------
  // Save extracted text
  // ----------------------------------------------------------

  return prisma.academicResource.update({
    where: {
      id: resourceId,
    },

    data: {
      extractedText,

      // OCR output must be reviewed before publication.
      published: false,
    },
  });
}
