
import type { Request, Response, NextFunction } from "express";
import { AppError } from "../utils/AppError";

export function requireMarketplaceImages(
  req: Request,
  _res: Response,
  next: NextFunction
) {
  if (!Array.isArray(req.files) || req.files.length === 0) {
    next(new AppError("At least one product image is required.", 400));
    return;
  }

  next();
}
