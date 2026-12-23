
import { Request, Response } from "express";
import type { AuthenticatedRequest } from "../auth/auth.types";
import { AppError } from "../../utils/AppError";
import {
  getSystemSettings,
  updateSystemSetting,
  listSystemSettingChanges,

} from "./settings.service";
import type { UpdateSystemSettingInput } from "./settings.validator";

function getActor(req: Request) {
  const user = (req as AuthenticatedRequest).user;

  if (!user) {
    throw new AppError(
      "Authentication is required.",
      401,
      "AUTHENTICATION_REQUIRED"
    );
  }

  return user;
}

export async function getSystemSettingsController(
  _req: Request,
  res: Response
) {
  const settings = await getSystemSettings();

  res.status(200).json({
    success: true,
    data: settings,
  });
}

export async function updateSystemSettingController(
  req: Request,
  res: Response
) {
  const actor = getActor(req);
  const input = req.body as UpdateSystemSettingInput;

  const setting = await updateSystemSetting(input, actor);

  res.status(200).json({
    success: true,
    message: "System setting updated successfully.",
    data: setting,
  });
}


export async function listSystemSettingChangesController(
  _req: Request,
  res: Response,
) {
  const query = res.locals.validatedQuery;

  const result = await listSystemSettingChanges(query);

  res.status(200).json({
    success: true,
    data: result,
  });
}

