import { Router } from "express";
import { onboardStudentController, getCurrentUserController,
    loginStudentController, registerUserController,  updateUserEmailController, loginUserController
 } from "./auth.controller";
import { studentOnboardingSchema, studentLoginSchema,
    registerSchema, updateEmailSchema,loginSchema
 } from "./auth.validator";
import { validate } from "../../middleware/validate.middleware";
import { asyncHandler } from "../../utils/asyncHandler";
import { authMiddleware } from "./auth.middleware";


const router = Router();

router.post(
  "/student/onboard",
 validate(studentOnboardingSchema),
  asyncHandler(onboardStudentController)
);
router.get(
  "/me",
  authMiddleware,
  asyncHandler(getCurrentUserController)
);

router.patch(
  "/email",
  authMiddleware,
  validate(updateEmailSchema),
  asyncHandler(updateUserEmailController)
);
router.post(
  "/student/login",
  validate(studentLoginSchema),
  asyncHandler(loginStudentController)
);
router.post(
  "/register",
  validate(registerSchema),
  asyncHandler(registerUserController)
);
router.post(
  "/login",
  validate(loginSchema),
  asyncHandler(loginUserController)
);

export default router;