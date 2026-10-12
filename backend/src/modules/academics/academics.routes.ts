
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
} from "./academics.controller";

import {
  createAcademicYearSchema,
  createFacultySchema,
  createProgrammeSchema,
  registerClassSchema,
  classListIdParamsSchema,
  createEligibleStudentSchema,
  eligibleStudentsUploadSchema,
} from "./academics.validator";

import { validate } from "../../middleware/validate.middleware";
import { upload } from "../../middleware/upload.middleware";
import { parseEligibleStudentsFileMiddleware } from "../../middleware/parse-file.middleware";
import { validateFileData } from "../../middleware/validate-file.middleware";
import { authMiddleware } from "../auth/auth.middleware";
import { requireClassRepresentative } from "../../middleware/class-rep.middleware";
import { asyncHandler } from "../../utils/asyncHandler";

const router = Router();

// =====================================================
// FACULTIES
// =====================================================

// Faculty creation is intended for authorized administrators.
// Add your existing admin authorization middleware here if available.
router.post(
  "/faculties",
  authMiddleware,
  validate(createFacultySchema),
  asyncHandler(createFacultyController)
);

router.get(
  "/faculties",
  asyncHandler(getFacultiesController)
);

// =====================================================
// PROGRAMMES
// =====================================================

// Programme creation is intended for authorized administrators.
// Add your existing admin authorization middleware here if available.
router.post(
  "/programmes",
  authMiddleware,
  validate(createProgrammeSchema),
  asyncHandler(createProgrammeController)
);

router.get(
  "/programmes",
  asyncHandler(getProgrammesController)
);

// =====================================================
// ACADEMIC YEARS
// =====================================================

// Administrative endpoint; class registration creates its
// academic year automatically.
router.post(
  "/academic-years",
  authMiddleware,
  validate(createAcademicYearSchema),
  asyncHandler(createAcademicYearController)
);

router.get(
  "/academic-years",
  asyncHandler(getAcademicYearsController)
);

// =====================================================
// CLASS REGISTRATION
// =====================================================

// A representative can register only once.
// The academic year and representative ID come from the backend.
router.post(
  "/class-lists/register",
  authMiddleware,
  requireClassRepresentative,
  validate(registerClassSchema),
  asyncHandler(registerClassController)
);

// =====================================================
// REPRESENTATIVE DASHBOARD
// =====================================================

router.get(
  "/my-class",
  authMiddleware,
  requireClassRepresentative,
  asyncHandler(getMyClassController)
);

// =====================================================
// CLASS LISTS
// =====================================================

// Public read endpoints.
router.get(
  "/class-lists",
  asyncHandler(getClassListsController)
);

router.get(
  "/class-lists/:id",
  validate(classListIdParamsSchema, "params"),
  asyncHandler(getClassListByIdController)
);

// =====================================================
// SINGLE ELIGIBLE STUDENT
// =====================================================

router.post(
  "/class-lists/:id/eligible-students",
  authMiddleware,
  requireClassRepresentative,
  validate(classListIdParamsSchema, "params"),
  validate(createEligibleStudentSchema, "body"),
  asyncHandler(createEligibleStudentController)
);

// =====================================================
// BULK ELIGIBLE STUDENT UPLOAD
// =====================================================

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

export default router;
