import { Router } from "express";

import {
  createAcademicYearController,
  createClassListController,
  createDepartmentController,
  createProgrammeController,
  getAcademicYearsController,
  getClassListByIdController,
  getClassListsController,
  getDepartmentsController,
  getProgrammesController,
  createEligibleStudentController,
  uploadEligibleStudentsController,
} from "./academics.controller";

import {
  createAcademicYearSchema,
  createClassListSchema,
  createDepartmentSchema,
  createProgrammeSchema,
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
// DEPARTMENTS
// =====================================================

router.post(
  "/departments",
  validate(createDepartmentSchema),
  asyncHandler(createDepartmentController)
);

router.get(
  "/departments",
  asyncHandler(getDepartmentsController)
);

// =====================================================
// PROGRAMMES
// =====================================================

router.post(
  "/programmes",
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

router.post(
  "/academic-years",
  validate(createAcademicYearSchema),
  asyncHandler(createAcademicYearController)
);

router.get(
  "/academic-years",
  asyncHandler(getAcademicYearsController)
);

// =====================================================
// CLASS LISTS
// =====================================================

router.post(
  "/class-lists",
  validate(createClassListSchema),
  asyncHandler(createClassListController)
);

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