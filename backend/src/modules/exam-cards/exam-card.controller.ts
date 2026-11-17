
import { Response } from "express";

import {
  uploadExamCard,
  getMyExamCards,
  getExamCardById,
  getClassExamCards,
  getExamCardDownloadUrl,
} from "./exam-card.service";

import type { AuthenticatedRequest } from "../auth/auth.types";
import { getParam } from "../../utils/getParam";

export async function uploadExamCardController(
  req: AuthenticatedRequest,
  res: Response
) {
  const examCard = await uploadExamCard({
    userId: req.user!.id,
    file: req.file!,
  });

  res.status(201).json({
    success: true,
    message: "Exam card uploaded successfully.",
    data: examCard,
  });
}

export async function getMyExamCardsController(
  req: AuthenticatedRequest,
  res: Response
) {
  const examCards = await getMyExamCards(req.user!.id);

  res.status(200).json({
    success: true,
    data: examCards,
  });
}

export async function getExamCardByIdController(
  req: AuthenticatedRequest,
  res: Response
) {
  const examCardId = getParam(req, "id");

  const examCard = await getExamCardById(
    req.user!.id,
    examCardId
  );

  res.status(200).json({
    success: true,
    data: examCard,
  });
}

export async function getClassExamCardsController(
  req: AuthenticatedRequest,
  res: Response
) {
  const classListId = getParam(req, "classListId");

  const examCards = await getClassExamCards(
    req.user!,
    classListId
  );

  res.status(200).json({
    success: true,
    data: examCards,
  });
}

export async function getExamCardDownloadUrlController(
  req: AuthenticatedRequest,
  res: Response
) {
  const examCardId = getParam(req, "id");

  const result = await getExamCardDownloadUrl(
    req.user!,
    examCardId
  );

  res.status(200).json({
    success: true,
    data: result,
  });
}
