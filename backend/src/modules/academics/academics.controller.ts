
import { Request, Response } from "express";
import type {
  AuthenticatedRequest,
  AuthenticatedUser,
} from "../auth/auth.types";
import { AppError } from "../../utils/AppError";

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
  updateEligibleStudent,
  removeEligibleStudent,
  reviewEligibilityRemoval,
  updateStudentStatus,
  getMyClassOverview,
} from "./academics.service";

import type {
  ClassListIdParams,
  CreateEligibleStudentInput,
  EligibleStudentIdParams,
  EligibleStudentsUpload,
  RemovalRequestIdParams,
  StudentProfileIdParams,
  UpdateEligibleStudentInput,
  ReviewEligibilityRemovalInput,
  UpdateStudentStatusInput,
} from "./academics.validator";

/**
 * Retrieves the authenticated user's ID from authMiddleware.
 *
 * Authentication contract:
 * - authMiddleware attaches the authenticated user to req.user.
 * - Authorization middleware checks req.user.
 * - Controllers pass authenticated user information to services.
 * - Services enforce business rules and access permissions.
 */
function getAuthenticatedUserId(
  req: AuthenticatedRequest
): string {
  const userId = req.user?.id;

  if (!userId) {
    throw new AppError(
      "Authenticated user ID is missing.",
      401,
      "AUTHENTICATION_REQUIRED"
    );
  }

  return userId;
}

function getAuthenticatedUser(
  req: AuthenticatedRequest
): AuthenticatedUser {
  const user = req.user;

  if (!user) {
    throw new AppError(
      "Authenticated user information is missing.",
      401,
      "AUTHENTICATION_REQUIRED"
    );
  }

  return user;
}

/* =========================================================
   FACULTIES
========================================================= */

export async function createFacultyController(
  req: Request,
  res: Response
): Promise<void> {
  const actorId = getAuthenticatedUserId(
    req as AuthenticatedRequest
  );

  const faculty = await createFaculty(req.body, actorId);

  res.status(201).json({
    success: true,
    message: "Faculty created successfully.",
    data: faculty,
  });
}

export async function getFacultiesController(
  _req: Request,
  res: Response
): Promise<void> {
  const faculties = await getFaculties();

  res.status(200).json({
    success: true,
    data: faculties,
  });
}

/* =========================================================
   PROGRAMMES
========================================================= */

export async function createProgrammeController(
  req: Request,
  res: Response
): Promise<void> {
  const actorId = getAuthenticatedUserId(
    req as AuthenticatedRequest
  );

  const programme = await createProgramme(req.body, actorId);

  res.status(201).json({
    success: true,
    message: "Programme created successfully.",
    data: programme,
  });
}

export async function getProgrammesController(
  _req: Request,
  res: Response
): Promise<void> {
  const programmes = await getProgrammes();

  res.status(200).json({
    success: true,
    data: programmes,
  });
}

/* =========================================================
   ACADEMIC YEARS
========================================================= */

export async function createAcademicYearController(
  req: Request,
  res: Response
): Promise<void> {
  const actorId = getAuthenticatedUserId(
    req as AuthenticatedRequest
  );

  const academicYear = await createAcademicYear(
    req.body,
    actorId
  );

  res.status(201).json({
    success: true,
    message: "Academic year saved successfully.",
    data: academicYear,
  });
}

export async function getAcademicYearsController(
  _req: Request,
  res: Response
): Promise<void> {
  const academicYears = await getAcademicYears();

  res.status(200).json({
    success: true,
    data: academicYears,
  });
}

/* =========================================================
   CLASS LISTS
========================================================= */

export async function registerClassController(
  req: Request,
  res: Response
): Promise<void> {
  const representativeId = getAuthenticatedUserId(
    req as AuthenticatedRequest
  );

  const classList = await registerClass(
    representativeId,
    req.body
  );

  res.status(201).json({
    success: true,
    message: "Class registered successfully.",
    data: classList,
  });
}

export async function getMyClassController(
  req: Request,
  res: Response
): Promise<void> {
  const authenticatedUser = getAuthenticatedUser(
    req as AuthenticatedRequest
  );

  const classList = await getMyClass(authenticatedUser);

  res.status(200).json({
    success: true,
    data: classList,
  });
}

export async function getMyClassOverviewController(
  req: Request,
  res: Response
): Promise<void> {
  const authenticatedUser = getAuthenticatedUser(
    req as AuthenticatedRequest
  );

  const overview = await getMyClassOverview(authenticatedUser);

  res.status(200).json({
    success: true,
    data: overview,
  });
}

export async function getClassListsController(
  _req: Request,
  res: Response
): Promise<void> {
  const classLists = await getClassLists();

  res.status(200).json({
    success: true,
    data: classLists,
  });
}

/**
 * Retrieves a specific class list.
 *
 * The authenticated user is passed to the service, where access
 * permissions are enforced before eligible student records are returned.
 *
 * Access rules:
 * - ADMIN and SUPER_ADMIN can view any class list.
 * - Main CLASS_REP can view their own class list.
 * - Assistants with VIEW_CLASS can view their assigned class.
 */
export async function getClassListByIdController(
  req: Request<ClassListIdParams>,
  res: Response
): Promise<void> {
  const authenticatedUser = getAuthenticatedUser(
    req as AuthenticatedRequest
  );

  const classList = await getClassListById(
    req.params.id,
    authenticatedUser
  );

  res.status(200).json({
    success: true,
    data: classList,
  });
}

/* =========================================================
   ELIGIBLE STUDENTS
========================================================= */

export async function createEligibleStudentController(
  req: Request<
    ClassListIdParams,
    any,
    CreateEligibleStudentInput
  >,
  res: Response
): Promise<void> {
  const authenticatedUser = getAuthenticatedUser(
    req as AuthenticatedRequest
  );

  const student = await createEligibleStudent(
    req.params.id,
    authenticatedUser,
    req.body
  );

  res.status(201).json({
    success: true,
    message: "Eligible student created successfully.",
    data: student,
  });
}

/**
 * Uploads multiple eligible students.
 *
 * Middleware flow:
 * 1. Multer receives the uploaded file.
 * 2. parseEligibleStudentsFileMiddleware parses the file.
 * 3. validateFileData validates the parsed records.
 * 4. Validated records are stored in res.locals.fileData.
 * 5. This controller passes the validated records to the service.
 *
 * Only the main Class Rep is allowed to upload the official class list.
 */
export async function uploadEligibleStudentsController(
  req: Request<ClassListIdParams>,
  res: Response
): Promise<void> {
  const representativeId = getAuthenticatedUserId(
    req as AuthenticatedRequest
  );

  const uploadData = res.locals.fileData as
    | EligibleStudentsUpload
    | undefined;

  if (
    !uploadData ||
    !Array.isArray(uploadData) ||
    uploadData.length === 0
  ) {
    throw new AppError(
      "Parsed eligible-student upload data is missing or invalid.",
      400,
      "ELIGIBLE_STUDENT_UPLOAD_DATA_MISSING"
    );
  }

  const result = await uploadEligibleStudents(
    req.params.id,
    representativeId,
    uploadData
  );

  res.status(201).json({
    success: true,
    message: "Eligible students uploaded successfully.",
    data: result,
  });
}

/* =========================================================
   UPDATE ELIGIBLE STUDENT
========================================================= */

export async function updateEligibleStudentController(
  req: Request<
    EligibleStudentIdParams,
    any,
    UpdateEligibleStudentInput
  >,
  res: Response
): Promise<void> {
  const authenticatedUser = getAuthenticatedUser(
    req as AuthenticatedRequest
  );

  const student = await updateEligibleStudent(
    req.params.id,
    authenticatedUser,
    req.body
  );

  res.status(200).json({
    success: true,
    message: "Eligible student updated successfully.",
    data: student,
  });
}

/* =========================================================
   REMOVE ELIGIBLE STUDENT
========================================================= */

export async function removeEligibleStudentController(
  req: Request<EligibleStudentIdParams>,
  res: Response
): Promise<void> {
  const authenticatedUser = getAuthenticatedUser(
    req as AuthenticatedRequest
  );

  const result = await removeEligibleStudent(
    req.params.id,
    authenticatedUser
  );

  res.status(200).json({
    success: true,
    message: result.message,
    data: result,
  });
}

/* =========================================================
   REVIEW ELIGIBILITY REMOVAL REQUEST
========================================================= */

export async function reviewEligibilityRemovalController(
  req: Request<
    RemovalRequestIdParams,
    any,
    ReviewEligibilityRemovalInput
  >,
  res: Response
): Promise<void> {
  const administratorId = getAuthenticatedUserId(
    req as AuthenticatedRequest
  );

  const result = await reviewEligibilityRemoval(
    req.params.id,
    administratorId,
    req.body
  );

  res.status(200).json({
    success: true,
    message: "Eligibility removal request reviewed successfully.",
    data: result,
  });
}

/* =========================================================
   UPDATE STUDENT STATUS
========================================================= */

export async function updateStudentStatusController(
  req: Request<
    StudentProfileIdParams,
    any,
    UpdateStudentStatusInput
  >,
  res: Response
): Promise<void> {
  const administratorId = getAuthenticatedUserId(
    req as AuthenticatedRequest
  );

  const student = await updateStudentStatus(
    req.params.id,
    administratorId,
    req.body
  );

  res.status(200).json({
    success: true,
    message: "Student status updated successfully.",
    data: student,
  });
}


