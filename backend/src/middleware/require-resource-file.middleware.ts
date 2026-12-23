import { Request, Response, NextFunction } from "express";
import { AppError } from "../utils/AppError";

export function requireResourceFile(
  req: Request,
  _res: Response,
  next: NextFunction
) {
  if (!req.file) {
    return next(
      new AppError(
        "Resource file is required.",
        400,
        "RESOURCE_FILE_REQUIRED"
      )
    );
  }

  next();
}