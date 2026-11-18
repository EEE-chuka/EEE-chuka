
import { Router } from "express";

import {
  uploadExamCardController,
  getMyExamCardsController,
  getExamCardByIdController,
  getClassExamCardsController,
  getExamCardDownloadUrlController,
  downloadClassExamCardsZipController,

} from "./exam-card.controller";

import { authMiddleware } from "../auth/auth.middleware";
import { requireOrganizationRole } from "../../middleware/authorization.middleware";
import { examCardUpload } from "../../middleware/exam-card-upload.middlware";
import { requireUploadedFile } from "../../middleware/require-file.middleware";
import { validate } from "../../middleware/validate.middleware";

import {
  examCardIdParamsSchema,
  examCardClassListParamsSchema,
} from "./exam-card.validator";

import { asyncHandler } from "../../utils/asyncHandler";

const router = Router();

// STUDENT — UPLOAD OWN EXAM CARD
router.post(
  "/",
  authMiddleware,
  requireOrganizationRole("STUDENT"),
  examCardUpload.single("file"),
  requireUploadedFile,
  asyncHandler(uploadExamCardController)
);

// STUDENT — GET ALL OWN EXAM CARDS
router.get(
  "/my",
  authMiddleware,
  requireOrganizationRole("STUDENT"),
  asyncHandler(getMyExamCardsController)
);

// CLASS REP, AUTHORIZED ASSISTANT OR SUPER_ADMIN — GET CLASS EXAM CARDS
router.get(
  "/class/:classListId",
  authMiddleware,
  validate(examCardClassListParamsSchema, "params"),
  asyncHandler(getClassExamCardsController)
);

// CLASS REP, AUTHORIZED ASSISTANT OR SUPER_ADMIN — DOWNLOAD ALL CLASS EXAM CARDS
router.get(
  "/class/:classListId/download",
  authMiddleware,
  validate(examCardClassListParamsSchema, "params"),
  asyncHandler(downloadClassExamCardsZipController)
);

// STUDENT OWNER, AUTHORIZED CLASS ASSISTANT, CLASS REP OR SUPER_ADMIN — DOWNLOAD
router.get(
  "/:id/download",
  authMiddleware,
  validate(examCardIdParamsSchema, "params"),
  asyncHandler(getExamCardDownloadUrlController)
);

// STUDENT — GET ONE OF THEIR OWN EXAM CARDS
router.get(
  "/:id",
  authMiddleware,
  requireOrganizationRole("STUDENT"),
  validate(examCardIdParamsSchema, "params"),
  asyncHandler(getExamCardByIdController)
);

export default router;
