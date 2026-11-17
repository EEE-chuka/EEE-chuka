
import { randomUUID } from "node:crypto";
import type { UploadApiResponse } from "cloudinary";

import cloudinary from "../../lib/cloudinary";

const HERO_IMAGE_FOLDER = "engineering-hub/hero-slides";

const ALLOWED_FORMATS = ["jpg", "jpeg", "png", "webp"];

/**
 * Upload a homepage hero image to Cloudinary.
 *
 * Original image is retained in Cloudinary.
 * Optimization is applied when delivering the image.
 */
export function uploadHeroImage(
  buffer: Buffer
): Promise<UploadApiResponse> {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        resource_type: "image",
        folder: HERO_IMAGE_FOLDER,
        public_id: randomUUID(),
        allowed_formats: ALLOWED_FORMATS,
        overwrite: false,
      },
      (error, result) => {
        if (error) {
          console.error("Hero image upload failed:", {
            message: error.message,
            name: error.name,
          });

          reject(error);
          return;
        }

        if (!result) {
          reject(
            new Error("Cloudinary returned no upload result.")
          );
          return;
        }

        resolve(result);
      }
    );

    uploadStream.end(buffer);
  });
}

/**
 * Delete a hero image from Cloudinary.
 */
export function deleteHeroImage(
  publicId: string
) {
  return cloudinary.uploader.destroy(publicId, {
    resource_type: "image",
  });
}
