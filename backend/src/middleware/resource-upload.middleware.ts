import multer from "multer";

const storage = multer.memoryStorage();

export const resourceUpload = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024,
  },

  fileFilter: (_req, file, callback) => {
    const allowedMimeTypes = [
      "application/pdf",
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedMimeTypes.includes(file.mimetype)) {
      callback(
        new Error(
          "Only PDF, JPEG, PNG, and WebP files are allowed."
        )
      );

      return;
    }

    callback(null, true);
  },
});