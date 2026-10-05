import { NextFunction, Request, Response } from "express";
import { ZodType } from "zod";

export function validateFileData<T>(
  schema: ZodType<T>
) {
  return (
    req: Request,
    res: Response,
    next: NextFunction
  ) => {
    const result = schema.safeParse(res.locals.fileData);

    if (!result.success) {
      next(result.error);
      return;
    }

    res.locals.fileData = result.data;

    next();
  };
}