import { UploadApiResponse } from "cloudinary";
import cloudinary from "./cloudinary";

export function uploadExamCard(
  buffer: Buffer,
  fileName: string
): Promise<UploadApiResponse> {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        resource_type: "raw",
        folder: "engineering-hub/exam-cards",
        public_id: fileName.replace(/\.[^/.]+$/, ""),
        type: "authenticated",
      },
      (error, result) => {
        if (error) {
          reject(error);
          return;
        }

        if (!result) {
          reject(new Error("Cloudinary upload returned no result."));
          return;
        }

        resolve(result);
      }
    );

    uploadStream.end(buffer);
  });
}