import { Request, Response } from "express";

import {
  createAcademicYear,
  createClassList,
  createDepartment,
  createProgramme,
  getAcademicYears,
  getClassListById,
  getClassLists,
  getDepartments,
  getProgrammes,
  createEligibleStudent,
  uploadEligibleStudents,
} from "./academics.service";
import type {
  ClassListIdParams,
   CreateEligibleStudentInput,
} from "./academics.validator";

import { parseEligibleStudentsFile } from "./academics.upload";
// =====================================================
// DEPARTMENTS
// =====================================================

export async function createDepartmentController(
  req: Request,
  res: Response
) {
  const department = await createDepartment(req.body);

  res.status(201).json({
    success: true,
    data: department,
  });
}

export async function getDepartmentsController(
  _req: Request,
  res: Response
) {
  const departments = await getDepartments();

  res.status(200).json({
    success: true,
    data: departments,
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
// CLASS LISTS
// =====================================================

export async function createClassListController(
  req: Request,
  res: Response
) {
  const classList = await createClassList(req.body);

  res.status(201).json({
    success: true,
    data: classList,
  });
}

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
export async function createEligibleStudentController(
  req: Request<ClassListIdParams, any, CreateEligibleStudentInput>,
  res: Response
) {
  const eligibleStudent = await createEligibleStudent(
    req.params.id,
    req.body
  );

  res.status(201).json({
    success: true,
    data: eligibleStudent,
  });
}
export async function uploadEligibleStudentsController(
  req: Request<ClassListIdParams>,
  res: Response
) {
  const result = await uploadEligibleStudents(
    req.params.id,
    res.locals.fileData
  );

  res.status(201).json({
    success: true,
    data: result,
  });
}