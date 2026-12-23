
import { Router } from "express";
import { authMiddleware } from "../auth/auth.middleware";
import { validate } from "../../middleware/validate.middleware";
import { asyncHandler } from "../../utils/asyncHandler";
import {
  createInquiryController,
  listInquiriesController,
  closeInquiryController,
  getInquiryContactController,
    initiateInquiryPaymentController,
  getInquiryPaymentStatusController,

} from "./inquiries.controller";
import {
  createInquirySchema,
  listInquiriesQuerySchema,
} from "./inquiries.validator";
import { productIdParamsSchema } from "../marketplace/marketplace.validator";

import { inquiryIdParamsSchema,
      initiateInquiryPaymentSchema,
 } from "./inquiry-payment.validator";
const router = Router();

// Public listing: never returns buyer contact information.
router.get(
  "/",
  validate(listInquiriesQuerySchema, "query"),
  asyncHandler(listInquiriesController),
);

// Creating and closing inquiries requires authentication.
router.post(
  "/",
  authMiddleware,
  validate(createInquirySchema, "body"),
  asyncHandler(createInquiryController),
);

router.patch(
  "/:id/close",
  authMiddleware,
  validate(inquiryIdParamsSchema, "params"),
  asyncHandler(closeInquiryController),
);

router.get(
  "/:id/contact",
  authMiddleware,
  validate(inquiryIdParamsSchema, "params"),
  asyncHandler(getInquiryContactController),
);

router.post(
  "/:id/payments/stk-push",
  authMiddleware,
  validate(inquiryIdParamsSchema, "params"),
  validate(initiateInquiryPaymentSchema, "body"),
  asyncHandler(initiateInquiryPaymentController),
);

router.get(
  "/:id/payments/status",
  authMiddleware,
  validate(inquiryIdParamsSchema, "params"),
  asyncHandler(getInquiryPaymentStatusController),
);


export default router;
