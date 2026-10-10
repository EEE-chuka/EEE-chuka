

import { Router } from "express";

import {
  createUnitController,
  getClassUnitsController,
  updateUnitController,
  deleteUnitController,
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
router.get(
  "/class/:classListId",
  authMiddleware,
  validate(classListIdParamsSchema, "params"),
  asyncHandler(getClassUnitsController),
);

// POST /api/units/class/:classListId
router.post(
  "/class/:classListId",
  authMiddleware,
  validate(classListIdParamsSchema, "params"),
  validate(createUnitSchema),
  asyncHandler(createUnitController),
);

// PATCH /api/units/class/:classListId/:id
router.patch(
  "/class/:classListId/:id",
  authMiddleware,
  validate(classUnitParamsSchema, "params"),
  validate(updateUnitSchema),
  asyncHandler(updateUnitController),
);

// DELETE /api/units/class/:classListId/:id
router.delete(
  "/class/:classListId/:id",
  authMiddleware,
  validate(classUnitParamsSchema, "params"),
  asyncHandler(deleteUnitController),
);

export default router;
