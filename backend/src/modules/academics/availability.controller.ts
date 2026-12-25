import type { Response } from "express";
import type { AuthenticatedRequest } from "../auth/auth.types";
import { getParam } from "../../utils/getParam";
import { AppError } from "../../utils/AppError";
import { getClassAvailability, updateClassAvailability } from "./availability.service";

export async function getClassAvailabilityController(req: AuthenticatedRequest, res: Response) {
  if (!req.user) throw new AppError("Authentication is required.", 401, "UNAUTHENTICATED");
  const data = await getClassAvailability(req.user, getParam(req, "classListId"));
  res.status(200).json({ success: true, data });
}

export async function updateClassAvailabilityController(req: AuthenticatedRequest, res: Response) {
  if (!req.user) throw new AppError("Authentication is required.", 401, "UNAUTHENTICATED");
  const data = await updateClassAvailability(req.user, getParam(req, "classListId"), req.body ?? {});
  res.status(200).json({ success: true, message: "Class academic availability updated.", data });
}
