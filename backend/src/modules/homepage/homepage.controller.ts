
import { Request, Response } from "express";
import type { AuthenticatedRequest } from "../auth/auth.types";

import {
  createHeroSlide,
  deleteHeroSlide,
  listActiveHeroSlides,
  listHeroSlides,
  updateHeroSlide,
} from "./homepage.service";

import type {
  CreateHeroSlideInput,
  UpdateHeroSlideInput,
} from "./homepage.service";

// =====================================================
// PUBLIC HOMEPAGE HERO SLIDES
// =====================================================

export async function getActiveHeroSlidesController(
  _req: Request,
  res: Response,
) {
  const slides = await listActiveHeroSlides();

  res.status(200).json({
    success: true,
    data: slides,
  });
}

// =====================================================
// ADMIN HERO SLIDE MANAGEMENT
// =====================================================

export async function getHeroSlidesController(
  _req: AuthenticatedRequest,
  res: Response,
) {
  const slides = await listHeroSlides();

  res.status(200).json({
    success: true,
    data: slides,
  });
}

export async function createHeroSlideController(
  req: AuthenticatedRequest,
  res: Response,
) {
  const slide = await createHeroSlide(
    req.body as CreateHeroSlideInput,
    req.file as Express.Multer.File,
  );

  res.status(201).json({
    success: true,
    data: slide,
  });
}

export async function updateHeroSlideController(
  req: AuthenticatedRequest & Request<{ id: string }>,
  res: Response,
) {
  const slide = await updateHeroSlide(
    req.params.id,
    req.body as UpdateHeroSlideInput,
    req.file as Express.Multer.File | undefined,
  );

  res.status(200).json({
    success: true,
    data: slide,
  });
}

export async function deleteHeroSlideController(
  req: AuthenticatedRequest & Request<{ id: string }>,
  res: Response,
) {
  const result = await deleteHeroSlide(req.params.id);

  res.status(200).json({
    success: true,
    data: result,
  });
}
