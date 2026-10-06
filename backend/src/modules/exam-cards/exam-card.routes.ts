import { Router } from "express";

import {
  uploadExamCardController,
  getMyExamCardsController,
  getExamCardByIdController,
  getClassExamCardsController,
  getExamCardDownloadUrlController,
} from "./exam-card.controller";

import { authMiddleware } from "../auth/auth.middleware";
import { requireOrganizationRole } from "../../middleware/authorization.middleware";
import { examCardUpload } from "../../middleware/exam-card-upload.middlware";
import { requireUploadedFile } from "../../middleware/require-file.middleware";
import { validate } from "../../middleware/validate.middleware";
import { requireClassExamCardAccess } from "../../middleware/class-exam-card.middleware";

import {
  examCardIdParamsSchema,
  examCardClassListParamsSchema,
} from "./exam-card.validator";

import { asyncHandler } from "../../utils/asyncHandler";

const router = Router();

router.post(
  "/",
  authMiddleware,
  requireOrganizationRole("STUDENT"),
  examCardUpload.single("file"),
  requireUploadedFile,
  asyncHandler(uploadExamCardController)
);

router.get(
  "/my",
  authMiddleware,
  requireOrganizationRole("STUDENT"),
  asyncHandler(getMyExamCardsController)
);

router.get(
  "/class/:classListId",
  authMiddleware,
  validate(examCardClassListParamsSchema, "params"),
  requireClassExamCardAccess,
  asyncHandler(getClassExamCardsController)
);

router.get(
  "/:id/download",
  authMiddleware,
  validate(examCardIdParamsSchema, "params"),
  asyncHandler(getExamCardDownloadUrlController)
);

// STUDENT — GET ONE OF MY EXAM CARDS
router.get(
  "/:id",
  authMiddleware,
  requireOrganizationRole("STUDENT"),
  validate(examCardIdParamsSchema, "params"),
  asyncHandler(getExamCardByIdController)
);

export default router;