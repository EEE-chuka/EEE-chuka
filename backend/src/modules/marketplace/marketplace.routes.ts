
import { Router } from "express";
import { optionalAuthMiddleware } from "../auth/auth.middleware";
import {
  createProductController,
  deleteProductController,
  getMyProductsController,
  getProductByIdController,
  getProductsController,
  updateProductController,
  initiateAdvertisementPaymentController,
darajaPaymentCallbackController,
getAdvertisementPaymentStatusController,
recordSellerContactClickController
} from "./marketplace.controller";
import { stkPushSchema } from "./marketplace-payment.validator";
import {
  createProductSchema,
  listProductsQuerySchema,
  productIdParamsSchema,
  updateProductSchema,
} from "./marketplace.validator";

import { validate } from "../../middleware/validate.middleware";
import { authMiddleware } from "../auth/auth.middleware";
import { asyncHandler } from "../../utils/asyncHandler";

import { marketplaceImageUpload } from "../../middleware/marketplace-upload.middleware";
import { requireMarketplaceImages } from "../../middleware/require-marketplace-images.middleware";

const router = Router();

// =====================================================
// PUBLIC PRODUCTS
// =====================================================

router.get(
  "/products",
  validate(listProductsQuerySchema, "query"),
  asyncHandler(getProductsController)
);

router.get(
  "/products/:id",
  validate(productIdParamsSchema, "params"),
  asyncHandler(getProductByIdController)
);

// =====================================================
// SELLER PRODUCTS
// =====================================================

router.get(
  "/my-products",
  authMiddleware,
  validate(listProductsQuerySchema, "query"),
  asyncHandler(getMyProductsController)
);

// =====================================================
// CREATE PRODUCT
// =====================================================

router.post(
  "/products",
  authMiddleware,
  marketplaceImageUpload.array("images", 5),
  requireMarketplaceImages,
  validate(createProductSchema, "body"),
  asyncHandler(createProductController)
);

router.post(
  "/products/:id/contact-click",
  optionalAuthMiddleware,
  validate(productIdParamsSchema, "params"),
  asyncHandler(recordSellerContactClickController)
);

// =====================================================
// UPDATE PRODUCT
// =====================================================

router.patch(
  "/products/:id",
  authMiddleware,
  marketplaceImageUpload.array("images", 5),
  validate(productIdParamsSchema, "params"),
  validate(updateProductSchema, "body"),
  asyncHandler(updateProductController)
);

// =====================================================
// DELETE PRODUCT
// =====================================================

router.delete(
  "/products/:id",
  authMiddleware,
  validate(productIdParamsSchema, "params"),
  asyncHandler(deleteProductController)
);


router.post(
  "/payments/callback",
  asyncHandler(darajaPaymentCallbackController)
);

router.post(
  "/products/:id/payments/stk-push",
  authMiddleware,
  validate(productIdParamsSchema, "params"),
  validate(stkPushSchema, "body"),
  asyncHandler(initiateAdvertisementPaymentController)
);

router.get(
  "/products/:id/payments/status",
  authMiddleware,
  validate(productIdParamsSchema, "params"),
  asyncHandler(getAdvertisementPaymentStatusController)
);


export default router;
