import { Router } from "express";
import { authMiddleware } from "../auth/auth.middleware";
import { asyncHandler } from "../../utils/asyncHandler";
import { getClassAvailabilityController, updateClassAvailabilityController } from "./availability.controller";

const router = Router();

router.get("/:classListId", authMiddleware, asyncHandler(getClassAvailabilityController));
router.patch("/:classListId", authMiddleware, asyncHandler(updateClassAvailabilityController));

export default router;
