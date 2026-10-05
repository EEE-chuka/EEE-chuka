import { NextFunction, Request, Response } from "express";
import { ZodType } from "zod";

type ValidationTarget = "body" | "params" | "query";

export function validate(
  schema: ZodType,
  target: ValidationTarget = "body"
) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req[target]);

    if (!result.success) {
      next(result.error);
      return;
    }

    req[target] = result.data;

    next();
  };
}