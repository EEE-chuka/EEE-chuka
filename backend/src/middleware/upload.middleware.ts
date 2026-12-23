
import multer from "multer";
import path from "node:path";
import { AppError } from "../utils/AppError";

const storage = multer.memoryStorage();

const allowedExtensions = [".csv", ".xlsx", ".pdf"];

export const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
  fileFilter: (_req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();

    if (!allowedExtensions.includes(extension)) {
      callback(
        new AppError(
          "Only CSV, XLSX, and PDF files are allowed.",
          400,
          "UNSUPPORTED_FILE_TYPE"
        )
      );
      return;
    }

    callback(null, true);
  },
});
