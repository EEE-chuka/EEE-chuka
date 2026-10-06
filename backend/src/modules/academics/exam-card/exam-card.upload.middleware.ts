import { NextFunction, Request, Response } from "express";

export function validateExamCardFile(
  req: Request,
  _res: Response,
  next: NextFunction
) {
  if (!req.file) {
    next(new Error("Exam card PDF is required."));
    return;
  }

  if (req.file.mimetype !== "application/pdf") {
    next(new Error("Only PDF exam cards are allowed."));
    return;
  }

  next();
}