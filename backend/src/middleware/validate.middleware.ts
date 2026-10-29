
import { NextFunction, Request, Response } from "express";
import { ZodType } from "zod";

type ValidationTarget = "body" | "params" | "query";

export function validate(
  schema: ZodType,
  target: ValidationTarget = "body"
) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req[target]);

    if (!result.success) {
      next(result.error);
      return;
    }

    if (target === "body") {
      req.body = result.data;
    } else if (target === "params") {
      Object.assign(req.params, result.data);
    } else {
      res.locals.validatedQuery = result.data;
    }

    next();
  };
}
