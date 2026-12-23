

import type { Response } from "express";
import type { AuthenticatedRequest } from "../auth/auth.types";
import { getParam } from "../../utils/getParam";

import {
  createUnit,
  getClassUnits,
  updateUnit,
  deleteUnit,
  getMyUnits,
} from "./units.service";

// ============================================================
// CREATE UNIT
// ============================================================

export async function createUnitController(
  req: AuthenticatedRequest,
  res: Response,
) {
  const classListId = getParam(req, "classListId");

  const unit = await createUnit(
    req.user!.id,
    classListId,
    req.body,
  );

  res.status(201).json({
    success: true,
    message: "Unit created successfully.",
    data: unit,
  });
}

// ============================================================
// GET CLASS UNITS
// ============================================================

export async function getClassUnitsController(
  req: AuthenticatedRequest,
  res: Response,
) {
  const classListId = getParam(req, "classListId");

  const units = await getClassUnits(
    req.user!.id,
    classListId,
  );

  res.status(200).json({
    success: true,
    data: units,
  });
}

// ============================================================
// UPDATE UNIT
// ============================================================

export async function updateUnitController(
  req: AuthenticatedRequest,
  res: Response,
) {
  const classListId = getParam(req, "classListId");
  const unitId = getParam(req, "id");

  const unit = await updateUnit(
    req.user!.id,
    classListId,
    unitId,
    req.body,
  );

  res.status(200).json({
    success: true,
    message: "Unit updated successfully.",
    data: unit,
  });
}

// ============================================================
// DELETE UNIT
// ============================================================

export async function deleteUnitController(
  req: AuthenticatedRequest,
  res: Response,
) {
  const classListId = getParam(req, "classListId");
  const unitId = getParam(req, "id");

  await deleteUnit(
    req.user!.id,
    classListId,
    unitId,
  );

  res.status(200).json({
    success: true,
    message: "Unit deleted successfully.",
  });
}

// ============================================================
// GET MY UNITS — STUDENT
// ============================================================

export async function getMyUnitsController(
  req: AuthenticatedRequest,
  res: Response,
) {
  const units = await getMyUnits(req.user!.id);

  res.status(200).json({
    success: true,
    data: units,
  });
}
