

import { Request, Response } from "express";

import {
  createAcademicYear,
  createFaculty,
  createProgramme,
  getAcademicYears,
  getClassListById,
  getClassLists,
  getFaculties,
  getProgrammes,
  getMyClass,
  registerClass,
  createEligibleStudent,
  uploadEligibleStudents,
} from "./academics.service";

import type {
  ClassListIdParams,
  CreateEligibleStudentInput,
} from "./academics.validator";

import type { AuthenticatedRequest } from "../auth/auth.types";
import { AppError } from "../../utils/AppError";

// =====================================================
// AUTHENTICATED USER
// =====================================================

function getAuthenticatedUserId(req: Request): string {
  const authenticatedRequest = req as AuthenticatedRequest;
  const userId = authenticatedRequest.user?.id;

  if (!userId) {
    throw new AppError(
      "Authenticated user ID is missing.",
      401,
      "AUTHENTICATION_REQUIRED"
    );
  }

  return userId;
}

// =====================================================
// FACULTIES
// =====================================================

export async function createFacultyController(
  req: Request,
  res: Response
) {
  const faculty = await createFaculty(req.body);

  res.status(201).json({
    success: true,
    data: faculty,
  });
}

export async function getFacultiesController(
  _req: Request,
  res: Response
) {
  const faculties = await getFaculties();

  res.status(200).json({
    success: true,
    data: faculties,
  });
}

// =====================================================
// PROGRAMMES
// =====================================================

export async function createProgrammeController(
  req: Request,
  res: Response
) {
  const programme = await createProgramme(req.body);

  res.status(201).json({
    success: true,
    data: programme,
  });
}

export async function getProgrammesController(
  _req: Request,
  res: Response
) {
  const programmes = await getProgrammes();

  res.status(200).json({
    success: true,
    data: programmes,
  });
}

// =====================================================
// ACADEMIC YEARS
// =====================================================

export async function createAcademicYearController(
  req: Request,
  res: Response
) {
  const academicYear = await createAcademicYear(req.body);

  res.status(201).json({
    success: true,
    data: academicYear,
  });
}

export async function getAcademicYearsController(
  _req: Request,
  res: Response
) {
  const academicYears = await getAcademicYears();

  res.status(200).json({
    success: true,
    data: academicYears,
  });
}

// =====================================================
// CLASS REGISTRATION
// =====================================================

export async function registerClassController(
  req: Request,
  res: Response
) {
  const representativeId = getAuthenticatedUserId(req);

  const classList = await registerClass(
    representativeId,
    req.body
  );

  res.status(201).json({
    success: true,
    data: classList,
  });
}

// =====================================================
// CLASS LISTS
// =====================================================

export async function getClassListsController(
  _req: Request,
  res: Response
) {
  const classLists = await getClassLists();

  res.status(200).json({
    success: true,
    data: classLists,
  });
}

export async function getClassListByIdController(
  req: Request<ClassListIdParams>,
  res: Response
) {
  const classList = await getClassListById(req.params.id);

  res.status(200).json({
    success: true,
    data: classList,
  });
}

// =====================================================
// REPRESENTATIVE DASHBOARD
// =====================================================

export async function getMyClassController(
  req: Request,
  res: Response
) {
  const representativeId = getAuthenticatedUserId(req);

  const classList = await getMyClass(representativeId);

  res.status(200).json({
    success: true,
    data: classList,
  });
}

// =====================================================
// ELIGIBLE STUDENTS
// =====================================================

export async function createEligibleStudentController(
  req: Request<
    ClassListIdParams,
    any,
    CreateEligibleStudentInput
  >,
  res: Response
) {
  const representativeId = getAuthenticatedUserId(req);

  const eligibleStudent = await createEligibleStudent(
    req.params.id,
    representativeId,
    req.body
  );

  res.status(201).json({
    success: true,
    data: eligibleStudent,
  });
}

// =====================================================
// BULK ELIGIBLE STUDENT UPLOAD
// =====================================================

export async function uploadEligibleStudentsController(
  req: Request<ClassListIdParams>,
  res: Response
) {
  const representativeId = getAuthenticatedUserId(req);

  const result = await uploadEligibleStudents(
    req.params.id,
    representativeId,
    res.locals.fileData
  );

  res.status(201).json({
    success: true,
    data: result,
  });
}
