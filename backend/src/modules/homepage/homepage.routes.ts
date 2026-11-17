
import { Router } from "express";

import {
  getActiveHeroSlidesController,
  getHeroSlidesController,
  createHeroSlideController,
  updateHeroSlideController,
  deleteHeroSlideController,
} from "./homepage.controller";

import { authMiddleware } from "../auth/auth.middleware";
import { requirePlatformRole } from "../../middleware/authorization.middleware";
import { marketplaceImageUpload } from "../../middleware/marketplace-upload.middleware";
import { asyncHandler } from "../../utils/asyncHandler";

const router = Router();

// =====================================================
// PUBLIC HOMEPAGE HERO SLIDES
// =====================================================

router.get(
  "/slides/active",
  asyncHandler(getActiveHeroSlidesController)
);

// =====================================================
// ADMIN HERO SLIDE MANAGEMENT
// ADMIN / SUPER_ADMIN
// =====================================================

router.get(
  "/slides",
  authMiddleware,
  requirePlatformRole("ADMIN"),
  asyncHandler(getHeroSlidesController)
);

// =====================================================
// CREATE HERO SLIDE
// =====================================================

router.post(
  "/slides",
  authMiddleware,
  requirePlatformRole("ADMIN"),
  marketplaceImageUpload.single("image"),
  asyncHandler(createHeroSlideController)
);

// =====================================================
// UPDATE HERO SLIDE
// =====================================================

router.patch(
  "/slides/:id",
  authMiddleware,
  requirePlatformRole("ADMIN"),
  marketplaceImageUpload.single("image"),
  asyncHandler(updateHeroSlideController)
);

// =====================================================
// DELETE HERO SLIDE
// =====================================================

router.delete(
  "/slides/:id",
  authMiddleware,
  requirePlatformRole("ADMIN"),
  asyncHandler(deleteHeroSlideController)
);

export default router;
