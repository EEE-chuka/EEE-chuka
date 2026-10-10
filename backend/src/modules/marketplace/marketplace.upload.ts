

import { randomUUID } from "node:crypto";
import type { UploadApiResponse } from "cloudinary";
import cloudinary from "../../lib/cloudinary";

const MARKETPLACE_IMAGE_FOLDER = "engineering-hub/marketplace";

const ALLOWED_FORMATS = ["jpg", "jpeg", "png", "webp"];

export function uploadProductImage(
  buffer: Buffer
): Promise<UploadApiResponse> {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        resource_type: "image",
        folder: MARKETPLACE_IMAGE_FOLDER,
        public_id: randomUUID(),
        allowed_formats: ALLOWED_FORMATS,
        overwrite: false,
      },
      (error, result) => {
        if (error) {
          reject(error);
          return;
        }

        if (!result) {
          reject(
            new Error("Cloudinary upload returned no result.")
          );
          return;
        }

        resolve(result);
      }
    );

    uploadStream.end(buffer);
  });
}

export function deleteProductImage(
  publicId: string
): Promise<unknown> {
  return cloudinary.uploader.destroy(publicId, {
    resource_type: "image",
  });
}
