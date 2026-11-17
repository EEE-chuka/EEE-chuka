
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

// TODAY'S PERSONAL TIMETABLE
router.get(
  "/today",
  authMiddleware,
  asyncHandler(getTodayTimetableController),
);

// FULL CLASS TIMETABLE
router.get(
  "/class/:classListId",
  authMiddleware,
  asyncHandler(getClassTimetableController),
);

// CREATE TIMETABLE ENTRY
// Authorization is enforced in the service using MANAGE_TIMETABLE.
router.post(
  "/",
  authMiddleware,
  validate(createTimetableEntrySchema),
  asyncHandler(createTimetableEntryController),
);

// GET SINGLE TIMETABLE ENTRY
router.get(
  "/:id",
  authMiddleware,
  validate(timetableEntryIdParamsSchema, "params"),
  asyncHandler(getTimetableEntryController),
);

// UPDATE TIMETABLE ENTRY
// Authorization is enforced in the service using MANAGE_TIMETABLE.
router.patch(
  "/:id",
  authMiddleware,
  validate(timetableEntryIdParamsSchema, "params"),
  validate(updateTimetableEntrySchema),
  asyncHandler(updateTimetableEntryController),
);

// DELETE TIMETABLE ENTRY
// Authorization is enforced in the service using MANAGE_TIMETABLE.
router.delete(
  "/:id",
  authMiddleware,
  validate(timetableEntryIdParamsSchema, "params"),
  asyncHandler(deleteTimetableEntryController),
);

// ============================================================
// EXAM TIMETABLE
// ============================================================

// TODAY'S PERSONAL EXAMS
router.get(
  "/exams/today",
  authMiddleware,
  asyncHandler(getTodayExamsController),
);

// FULL CLASS EXAM TIMETABLE
router.get(
  "/exams/class/:classListId",
  authMiddleware,
  asyncHandler(getClassExamTimetableController),
);

// CREATE EXAM ENTRY
// Authorization is enforced in the service using MANAGE_EXAMS.
router.post(
  "/exams",
  authMiddleware,
  validate(createExamEntrySchema),
  asyncHandler(createExamEntryController),
);

// GET SINGLE EXAM ENTRY
router.get(
  "/exams/:id",
  authMiddleware,
  validate(examEntryIdParamsSchema, "params"),
  asyncHandler(getExamEntryController),
);

// UPDATE EXAM ENTRY
// Authorization is enforced in the service using MANAGE_EXAMS.
router.patch(
  "/exams/:id",
  authMiddleware,
  validate(examEntryIdParamsSchema, "params"),
  validate(updateExamEntrySchema),
  asyncHandler(updateExamEntryController),
);

// DELETE EXAM ENTRY
// Authorization is enforced in the service using MANAGE_EXAMS.
router.delete(
  "/exams/:id",
  authMiddleware,
  validate(examEntryIdParamsSchema, "params"),
  asyncHandler(deleteExamEntryController),
);

export default router;
