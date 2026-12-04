import multer from "multer";
import { AppError } from "../../utils/AppError";

const allowedMimeTypes = new Set([
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);

export const publicationUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, callback) => {
    if (!allowedMimeTypes.has(file.mimetype)) {
      callback(new AppError("Only PDF and DOCX publication files are supported.", 400, "UNSUPPORTED_PUBLICATION_FILE"));
      return;
    }
    callback(null, true);
  },
});
