import { NextFunction, Request, Response } from "express";

import { parseEligibleStudentsFile } from "../modules/academics/academics.parser";

export function parseEligibleStudentsFileMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
) {
  if (!req.file) {
    next(
      new Error("A CSV or XLSX file is required.")
    );

    return;
  }

  try {
    const parsedData = parseEligibleStudentsFile(
      req.file.buffer
    );

    res.locals.fileData = parsedData;

    next();
  } catch (error) {
    next(error);
  }
}