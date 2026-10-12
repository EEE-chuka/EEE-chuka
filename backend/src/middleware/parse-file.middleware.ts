
import { NextFunction, Request, Response } from "express";
import { parseEligibleStudentsFile } from "../modules/academics/academics.upload";
import { AppError } from "../utils/AppError";

export async function parseEligibleStudentsFileMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    if (!req.file) {
      throw new AppError(
        "A CSV, XLSX, or PDF file is required.",
        400,
        "FILE_REQUIRED"
      );
    }

    const parsedData = await parseEligibleStudentsFile(
      req.file.buffer,
      req.file.originalname
    );

    res.locals.fileData = parsedData;
    next();
  } catch (error) {
    next(error);
  }
}
