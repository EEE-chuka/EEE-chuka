import { Router } from "express";

import {
  createTimetableEntryController,
  getClassTimetableController,
  getTodayTimetableController,
  getTimetableEntryController,
  updateTimetableEntryController,
  deleteTimetableEntryController,

  createExamEntryController,
  getClassExamTimetableController,
  getTodayExamsController,
  getExamEntryController,
  updateExamEntryController,
  deleteExamEntryController,
} from "./timetable.controller";

import { authMiddleware } from "../auth/auth.middleware";

import {
  requireOrganizationRole,
} from "../../middleware/authorization.middleware";

import { validate } from "../../middleware/validate.middleware";

import {
  createTimetableEntrySchema,
  updateTimetableEntrySchema,
  timetableEntryIdParamsSchema,

  createExamEntrySchema,
  updateExamEntrySchema,
  examEntryIdParamsSchema,
} from "./timetable.validator";

import { asyncHandler } from "../../utils/asyncHandler";

const router = Router();

// ============================================================
// CLASS TIMETABLE
// ============================================================

// ------------------------------------------------------------
// TODAY
// ------------------------------------------------------------

router.get(
  "/today",
  authMiddleware,
  asyncHandler(getTodayTimetableController),
);

// ------------------------------------------------------------
// FULL CLASS TIMETABLE
// ------------------------------------------------------------

router.get(
  "/class/:classListId",
  authMiddleware,
  asyncHandler(getClassTimetableController),
);

// ------------------------------------------------------------
// CREATE TIMETABLE ENTRY
// CLASS REPRESENTATIVE ONLY
// ------------------------------------------------------------

router.post(
  "/",
  authMiddleware,
  requireOrganizationRole("CLASS_REP"),
  validate(createTimetableEntrySchema),
  asyncHandler(createTimetableEntryController),
);

// ------------------------------------------------------------
// GET SINGLE TIMETABLE ENTRY
// ------------------------------------------------------------

router.get(
  "/:id",
  authMiddleware,
  validate(timetableEntryIdParamsSchema, "params"),
  asyncHandler(getTimetableEntryController),
);

// ------------------------------------------------------------
// UPDATE TIMETABLE ENTRY
// CLASS REPRESENTATIVE ONLY
// ------------------------------------------------------------

router.patch(
  "/:id",
  authMiddleware,
  requireOrganizationRole("CLASS_REP"),
  validate(timetableEntryIdParamsSchema, "params"),
  validate(updateTimetableEntrySchema),
  asyncHandler(updateTimetableEntryController),
);

// ------------------------------------------------------------
// DELETE TIMETABLE ENTRY
// CLASS REPRESENTATIVE ONLY
// ------------------------------------------------------------

router.delete(
  "/:id",
  authMiddleware,
  requireOrganizationRole("CLASS_REP"),
  validate(timetableEntryIdParamsSchema, "params"),
  asyncHandler(deleteTimetableEntryController),
);

// ============================================================
// EXAM TIMETABLE
// ============================================================

// ------------------------------------------------------------
// TODAY'S EXAMS
// ------------------------------------------------------------

router.get(
  "/exams/today",
  authMiddleware,
  asyncHandler(getTodayExamsController),
);

// ------------------------------------------------------------
// FULL EXAM TIMETABLE
// ------------------------------------------------------------

router.get(
  "/exams/class/:classListId",
  authMiddleware,
  asyncHandler(getClassExamTimetableController),
);

// ------------------------------------------------------------
// CREATE EXAM ENTRY
// CLASS REPRESENTATIVE ONLY
// ------------------------------------------------------------

router.post(
  "/exams",
  authMiddleware,
  requireOrganizationRole("CLASS_REP"),
  validate(createExamEntrySchema),
  asyncHandler(createExamEntryController),
);

// ------------------------------------------------------------
// GET SINGLE EXAM ENTRY
// ------------------------------------------------------------

router.get(
  "/exams/:id",
  authMiddleware,
  validate(examEntryIdParamsSchema, "params"),
  asyncHandler(getExamEntryController),
);

// ------------------------------------------------------------
// UPDATE EXAM ENTRY
// CLASS REPRESENTATIVE ONLY
// ------------------------------------------------------------

router.patch(
  "/exams/:id",
  authMiddleware,
  requireOrganizationRole("CLASS_REP"),
  validate(examEntryIdParamsSchema, "params"),
  validate(updateExamEntrySchema),
  asyncHandler(updateExamEntryController),
);

// ------------------------------------------------------------
// DELETE EXAM ENTRY
// CLASS REPRESENTATIVE ONLY
// ------------------------------------------------------------

router.delete(
  "/exams/:id",
  authMiddleware,
  requireOrganizationRole("CLASS_REP"),
  validate(examEntryIdParamsSchema, "params"),
  asyncHandler(deleteExamEntryController),
);

export default router;