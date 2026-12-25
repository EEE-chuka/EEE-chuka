import { Router } from "express";
import { authMiddleware } from "../auth/auth.middleware";
import { asyncHandler } from "../../utils/asyncHandler";
import { getClassAvailabilityController, updateClassAvailabilityController } from "./availability.controller";
import { validate } from "../../middleware/validate.middleware";
import { classAvailabilityParamsSchema, updateClassAvailabilitySchema } from "./availability.validator";

const router = Router();

router.get("/:classListId", authMiddleware, validate(classAvailabilityParamsSchema, "params"), asyncHandler(getClassAvailabilityController));
router.patch("/:classListId", authMiddleware, validate(classAvailabilityParamsSchema, "params"), validate(updateClassAvailabilitySchema), asyncHandler(updateClassAvailabilityController));

export default router;
