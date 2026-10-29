

import { Router } from "express";

import {
  createUnitController,
  getClassUnitsController,
  updateUnitController,
  deleteUnitController,
  getMyUnitsController,
} from "./units.controller";

import { authMiddleware } from "../auth/auth.middleware";
import { validate } from "../../middleware/validate.middleware";
import { asyncHandler } from "../../utils/asyncHandler";

import {
  classListIdParamsSchema,
  classUnitParamsSchema,
  createUnitSchema,
  updateUnitSchema,
} from "./units.validator";

const router = Router();

// GET /api/units/class/:classListId
// Retrieve units belonging to a specific class list.
router.get(
  "/class/:classListId",
  authMiddleware,
  validate(classListIdParamsSchema, "params"),
  asyncHandler(getClassUnitsController),
);

// POST /api/units/class/:classListId
// Create a unit for a specific class list.
router.post(
  "/class/:classListId",
  authMiddleware,
  validate(classListIdParamsSchema, "params"),
  validate(createUnitSchema),
  asyncHandler(createUnitController),
);

// PATCH /api/units/class/:classListId/:id
// Update a unit belonging to the selected class list.
router.patch(
  "/class/:classListId/:id",
  authMiddleware,
  validate(classUnitParamsSchema, "params"),
  validate(updateUnitSchema),
  asyncHandler(updateUnitController),
);

// DELETE /api/units/class/:classListId/:id
// Delete a unit belonging to the selected class list.
router.delete(
  "/class/:classListId/:id",
  authMiddleware,
  validate(classUnitParamsSchema, "params"),
  asyncHandler(deleteUnitController),
);

// GET /api/units/my-units
// Retrieve units belonging to the authenticated student's class.
router.get(
  "/my-units",
  authMiddleware,
  asyncHandler(getMyUnitsController),
);

export default router;
