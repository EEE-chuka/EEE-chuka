
import { Response } from "express";
import type { AuthenticatedRequest } from "../auth/auth.types";
import { getParam } from "../../utils/getParam";

import {
  createTimetableEntry,
  getClassTimetable,
  getTodayTimetable,
  getTimetableEntry,
  updateTimetableEntry,
  deleteTimetableEntry,
  createExamEntry,
  getClassExamTimetable,
  getTodayExams,
  getExamEntry,
  updateExamEntry,
  deleteExamEntry,
} from "./timetable.service";

// ============================================================
// CREATE TIMETABLE ENTRY
// ============================================================

export async function createTimetableEntryController(
  req: AuthenticatedRequest,
  res: Response,
) {
  const entry = await createTimetableEntry(
    req.user!,
    req.body,
  );

  res.status(201).json({
    success: true,
    message: "Timetable entry created successfully.",
    data: entry,
  });
}

// ============================================================
// GET FULL CLASS TIMETABLE
// ============================================================

export async function getClassTimetableController(
  req: AuthenticatedRequest,
  res: Response,
) {
  const classListId = getParam(req, "classListId");

  const timetable = await getClassTimetable(
    req.user!,
    classListId,
  );

  res.status(200).json({
    success: true,
    data: timetable,
  });
}

// ============================================================
// GET TODAY'S PERSONAL TIMETABLE
// ============================================================

export async function getTodayTimetableController(
  req: AuthenticatedRequest,
  res: Response,
) {
  const timetable = await getTodayTimetable(
    req.user!.id,
  );

  res.status(200).json({
    success: true,
    data: timetable,
  });
}

// ============================================================
// GET SINGLE TIMETABLE ENTRY
// ============================================================

export async function getTimetableEntryController(
  req: AuthenticatedRequest,
  res: Response,
) {
  const entryId = getParam(req, "id");

  const entry = await getTimetableEntry(
    req.user!,
    entryId,
  );

  res.status(200).json({
    success: true,
    data: entry,
  });
}

// ============================================================
// UPDATE TIMETABLE ENTRY
// ============================================================

export async function updateTimetableEntryController(
  req: AuthenticatedRequest,
  res: Response,
) {
  const entryId = getParam(req, "id");

  const entry = await updateTimetableEntry(
    req.user!,
    entryId,
    req.body,
  );

  res.status(200).json({
    success: true,
    message: "Timetable entry updated successfully.",
    data: entry,
  });
}

// ============================================================
// DELETE TIMETABLE ENTRY
// ============================================================

export async function deleteTimetableEntryController(
  req: AuthenticatedRequest,
  res: Response,
) {
  const entryId = getParam(req, "id");

  await deleteTimetableEntry(
    req.user!,
    entryId,
  );

  res.status(200).json({
    success: true,
    message: "Timetable entry deleted successfully.",
  });
}

// ============================================================
// CREATE EXAM ENTRY
// ============================================================

export async function createExamEntryController(
  req: AuthenticatedRequest,
  res: Response,
) {
  const entry = await createExamEntry(
    req.user!,
    req.body,
  );

  res.status(201).json({
    success: true,
    message: "Exam timetable entry created successfully.",
    data: entry,
  });
}

// ============================================================
// GET FULL CLASS EXAM TIMETABLE
// ============================================================

export async function getClassExamTimetableController(
  req: AuthenticatedRequest,
  res: Response,
) {
  const classListId = getParam(req, "classListId");

  const timetable = await getClassExamTimetable(
    req.user!,
    classListId,
  );

  res.status(200).json({
    success: true,
    data: timetable,
  });
}

// ============================================================
// GET TODAY'S PERSONAL EXAMS
// ============================================================

export async function getTodayExamsController(
  req: AuthenticatedRequest,
  res: Response,
) {
  const exams = await getTodayExams(
    req.user!.id,
  );

  res.status(200).json({
    success: true,
    data: exams,
  });
}

// ============================================================
// GET SINGLE EXAM ENTRY
// ============================================================

export async function getExamEntryController(
  req: AuthenticatedRequest,
  res: Response,
) {
  const entryId = getParam(req, "id");

  const entry = await getExamEntry(
    req.user!,
    entryId,
  );

  res.status(200).json({
    success: true,
    data: entry,
  });
}

// ============================================================
// UPDATE EXAM ENTRY
// ============================================================

export async function updateExamEntryController(
  req: AuthenticatedRequest,
  res: Response,
) {
  const entryId = getParam(req, "id");

  const entry = await updateExamEntry(
    req.user!,
    entryId,
    req.body,
  );

  res.status(200).json({
    success: true,
    message: "Exam timetable entry updated successfully.",
    data: entry,
  });
}

// ============================================================
// DELETE EXAM ENTRY
// ============================================================

export async function deleteExamEntryController(
  req: AuthenticatedRequest,
  res: Response,
) {
  const entryId = getParam(req, "id");

  await deleteExamEntry(
    req.user!,
    entryId,
  );

  res.status(200).json({
    success: true,
    message: "Exam timetable entry deleted successfully.",
  });
}
