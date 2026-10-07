import { Request } from "express";

export function getParam(req: Request, name: string): string {
  const value = req.params[name];

  if (Array.isArray(value)) {
    if (!value[0]) {
      throw new Error(`Missing route parameter: ${name}`);
    }

    return value[0];
  }

  if (!value) {
    throw new Error(`Missing route parameter: ${name}`);
  }

  return value;
}