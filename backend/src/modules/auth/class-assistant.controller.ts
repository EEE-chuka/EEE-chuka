
import type { Request, Response } from "express";
import { AppError } from "../../utils/AppError";
import type {
  AuthenticatedRequest,
  AuthenticatedUser,
} from "./auth.types";

import {
  appointClassAssistant,
  getClassAssistants,
  revokeClassAssistant,
  updateAssistantPermissions,
  getAllClassAssistants
} from "./class-assistant.service";
import { AssistantDirectoryQuery } from "./class-assitant.validator";
// =====================================================
// AUTHENTICATED USER
// =====================================================

function getAuthenticatedUser(req: Request): AuthenticatedUser {
  const user = (req as AuthenticatedRequest).user;

  if (!user) {
    throw new AppError(
      "Authenticated user information is missing.",
      401,
      "AUTHENTICATION_REQUIRED"
    );
  }

  return user;
}

// =====================================================
// GET CLASS ASSISTANTS
// =====================================================

export async function getClassAssistantsController(
  req: Request<{ classListId: string }>,
  res: Response
): Promise<void> {
  const actor = getAuthenticatedUser(req);

  const assistants = await getClassAssistants(
    actor,
    req.params.classListId
  );

  res.status(200).json({
    success: true,
    data: assistants,
  });
}

// =====================================================
// APPOINT CLASS ASSISTANT
// =====================================================

export async function appointClassAssistantController(
  req: Request<
    { classListId: string },
    unknown,
    {
      assistantUserId?: unknown;
      permissions?: unknown;
    }
  >,
  res: Response
): Promise<void> {
  const actor = getAuthenticatedUser(req);

  const { assistantUserId, permissions } = req.body;

  if (
    typeof assistantUserId !== "string" ||
    assistantUserId.trim().length === 0
  ) {
    throw new AppError(
      "A valid assistant user ID is required.",
      400,
      "ASSISTANT_USER_ID_REQUIRED"
    );
  }

  const assistant = await appointClassAssistant(
    actor,
    req.params.classListId,
    assistantUserId.trim(),
    permissions
  );

  res.status(201).json({
    success: true,
    message: "Class assistant appointed successfully.",
    data: assistant,
  });
}

// =====================================================
// UPDATE ASSISTANT PERMISSIONS
// =====================================================

export async function updateAssistantPermissionsController(
  req: Request<
    {
      classListId: string;
      assistantId: string;
    },
    unknown,
    {
      permissions?: unknown;
    }
  >,
  res: Response
): Promise<void> {
  const actor = getAuthenticatedUser(req);

  const assistant = await updateAssistantPermissions(
    actor,
    req.params.classListId,
    req.params.assistantId,
    req.body.permissions
  );

  res.status(200).json({
    success: true,
    message: "Assistant permissions updated successfully.",
    data: assistant,
  });
}

// =====================================================
// REVOKE CLASS ASSISTANT
// =====================================================

export async function revokeClassAssistantController(
  req: Request<{
    classListId: string;
    assistantId: string;
  }>,
  res: Response
): Promise<void> {
  const actor = getAuthenticatedUser(req);

  const assistant = await revokeClassAssistant(
    actor,
    req.params.classListId,
    req.params.assistantId
  );

  res.status(200).json({
    success: true,
    message: "Class assistant access revoked successfully.",
    data: assistant,
  });
}


// =====================================================
// GLOBAL ASSISTANT DIRECTORY - SUPER ADMIN
// =====================================================

export async function getAllClassAssistantsController(
  _req: Request,
  res: Response
): Promise<void> {
  const query = res.locals.validatedQuery as AssistantDirectoryQuery;

  const result = await getAllClassAssistants(query);

  res.status(200).json({
    success: true,
    message: "Class assistants retrieved successfully.",
    data: result.assistants,
    pagination: result.pagination,
  });
}

