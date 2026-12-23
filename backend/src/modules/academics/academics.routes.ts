
import { Router } from "express";

import {
  createAcademicYearController,
  createFacultyController,
  createProgrammeController,
  getAcademicYearsController,
  getClassListByIdController,
  getClassListsController,
  getFacultiesController,
  getProgrammesController,
  registerClassController,
  getMyClassController,
  createEligibleStudentController,
  uploadEligibleStudentsController,
  getMyClassOverviewController,
  updateEligibleStudentController,
  removeEligibleStudentController,
  reviewEligibilityRemovalController,
  updateStudentStatusController,
} from "./academics.controller";

import {
  createAcademicYearSchema,
  createFacultySchema,
  createProgrammeSchema,
  registerClassSchema,
  classListIdParamsSchema,
  createEligibleStudentSchema,
  eligibleStudentsUploadSchema,
  eligibleStudentIdParamsSchema,
  updateEligibleStudentSchema,
  requestEligibilityRemovalSchema,
  removalRequestIdParamsSchema,
  reviewEligibilityRemovalSchema,
  studentProfileIdParamsSchema,
  updateStudentStatusSchema,
} from "./academics.validator";

import { validate } from "../../middleware/validate.middleware";
import { upload } from "../../middleware/upload.middleware";
import { parseEligibleStudentsFileMiddleware } from "../../middleware/parse-file.middleware";
import { validateFileData } from "../../middleware/validate-file.middleware";

import {
  requireClassPermission,
} from "../auth/class-access.middleware";

import { authMiddleware } from "../auth/auth.middleware";
import { requireClassRepresentative } from "../../middleware/class-rep.middleware";

import {
  requirePlatformRole,
} from "../../middleware/authorization.middleware";

import { asyncHandler } from "../../utils/asyncHandler";

const router = Router();

// =====================================================
// FACULTIES
// =====================================================

// ADMIN and SUPER_ADMIN only.
router.post(
  "/faculties",
  authMiddleware,
  requirePlatformRole("ADMIN"),
  validate(createFacultySchema),
  asyncHandler(createFacultyController)
);

// Public faculty directory.
router.get(
  "/faculties",
  asyncHandler(getFacultiesController)
);

// =====================================================
// PROGRAMMES
// =====================================================

// ADMIN and SUPER_ADMIN only.
router.post(
  "/programmes",
  authMiddleware,
  requirePlatformRole("ADMIN"),
  validate(createProgrammeSchema),
  asyncHandler(createProgrammeController)
);

// Public programme directory.
router.get(
  "/programmes",
  asyncHandler(getProgrammesController)
);

// =====================================================
// ACADEMIC YEARS
// =====================================================

// ADMIN and SUPER_ADMIN only.
router.post(
  "/academic-years",
  authMiddleware,
  requirePlatformRole("ADMIN"),
  validate(createAcademicYearSchema),
  asyncHandler(createAcademicYearController)
);

// Public academic-year directory.
router.get(
  "/academic-years",
  asyncHandler(getAcademicYearsController)
);

// =====================================================
// CLASS REGISTRATION
// =====================================================

// Only the main Class Rep can register a class.
router.post(
  "/class-lists/register",
  authMiddleware,
  requireClassRepresentative,
  validate(registerClassSchema),
  asyncHandler(registerClassController)
);

// =====================================================
// CLASS REPRESENTATIVE / ASSISTANT DASHBOARD
// =====================================================

// Authentication is required.
// The service will resolve the user's own class and enforce
// main representative or assistant access permissions.
router.get(
  "/my-class/overview",
  authMiddleware,
  asyncHandler(getMyClassOverviewController)
);

router.get(
  "/my-class",
  authMiddleware,
  asyncHandler(getMyClassController)
);

// =====================================================
// CLASS LISTS
// =====================================================

// Public class-list directory.
// This endpoint must not return eligible student records.
router.get(
  "/class-lists",
  asyncHandler(getClassListsController)
);

// Class-list details.
// Access is checked using VIEW_CLASS permission.
router.get(
  "/class-lists/:id",
  authMiddleware,
  requireClassPermission("VIEW_CLASS", "id"),
  validate(classListIdParamsSchema, "params"),
  asyncHandler(getClassListByIdController)
);

// =====================================================
// CREATE ELIGIBLE STUDENT
// =====================================================

// Main representative, Super Admin, or an assistant with
// MANAGE_STUDENTS permission.
router.post(
  "/class-lists/:id/eligible-students",
  authMiddleware,
  requireClassPermission("MANAGE_STUDENTS", "id"),
  validate(classListIdParamsSchema, "params"),
  validate(createEligibleStudentSchema),
  asyncHandler(createEligibleStudentController)
);

// =====================================================
// BULK ELIGIBLE STUDENT UPLOAD
// =====================================================

// Only the main Class Rep can upload the official class list.
router.post(
  "/class-lists/:id/eligible-students/upload",
  authMiddleware,
  requireClassRepresentative,
  validate(classListIdParamsSchema, "params"),
  upload.single("file"),
  parseEligibleStudentsFileMiddleware,
  validateFileData(eligibleStudentsUploadSchema),
  asyncHandler(uploadEligibleStudentsController)
);

// =====================================================
// UPDATE ELIGIBLE STUDENT
// =====================================================

// The service resolves the student's class and checks
// MANAGE_STUDENTS permission.
router.patch(
  "/eligible-students/:id",
  authMiddleware,
  validate(eligibleStudentIdParamsSchema, "params"),
  validate(updateEligibleStudentSchema),
  asyncHandler(updateEligibleStudentController)
);

// =====================================================
// REMOVE ELIGIBLE STUDENT
// =====================================================

// The service resolves the student's class and checks
// MANAGE_STUDENTS permission.
router.post(
  "/eligible-students/:id/removal-request",
  authMiddleware,
  validate(eligibleStudentIdParamsSchema, "params"),
  validate(requestEligibilityRemovalSchema),
  asyncHandler(removeEligibleStudentController)
);

// =====================================================
// REVIEW ELIGIBILITY REMOVAL REQUEST
// =====================================================

// ADMIN and SUPER_ADMIN only.
router.patch(
  "/eligibility-removal-requests/:id/review",
  authMiddleware,
  requirePlatformRole("ADMIN"),
  validate(removalRequestIdParamsSchema, "params"),
  validate(reviewEligibilityRemovalSchema),
  asyncHandler(reviewEligibilityRemovalController)
);

// =====================================================
// UPDATE STUDENT ACCOUNT STATUS
// =====================================================

// ADMIN and SUPER_ADMIN only.
router.patch(
  "/student-profiles/:id/status",
  authMiddleware,
  requirePlatformRole("ADMIN"),
  validate(studentProfileIdParamsSchema, "params"),
  validate(updateStudentStatusSchema),
  asyncHandler(updateStudentStatusController)
);

export default router;


