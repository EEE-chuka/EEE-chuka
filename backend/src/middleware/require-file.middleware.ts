import { Request, Response, NextFunction } from "express";
import { AppError } from "../utils/AppError";

export function requireUploadedFile(
  req: Request,
  _res: Response,
  next: NextFunction
) {
  if (!req.file) {
    return next(
      new AppError(
        "Exam card PDF is required.",
        400,
        "FILE_REQUIRED"
      )
    );
  }

  next();
}