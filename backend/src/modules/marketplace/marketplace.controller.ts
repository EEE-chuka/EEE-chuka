


import { Request, Response } from "express";
import type { AuthenticatedRequest } from "../auth/auth.types";

import {
  createProduct,
  deleteProduct,
  getPublicProductById,
  listMyProducts,
  listPublicProducts,
  updateProduct,
  recordMarketplaceSellerContactClick 
} from "./marketplace.service";

import type {
  CreateProductInput,
  ListProductsQuery,
  UpdateProductInput,
} from "./marketplace.validator";

import {
  initiateAdvertisementPayment,
  getAdvertisementPaymentStatus,
} from "./marketplace-payment.service";

import { processDarajaCallbackByCheckout } from "../payments/daraja-callback.service";

import type { StkPushInput } from "./marketplace-payment.validator";

// =====================================================
// PUBLIC PRODUCTS
// =====================================================

export async function getProductsController(
  req: Request,
  res: Response,
) {
  const products = await listPublicProducts(
    req.query as unknown as ListProductsQuery,
  );

  res.status(200).json({
    success: true,
    data: products,
  });
}

export async function getProductByIdController(
  req: Request<{ id: string }>,
  res: Response,
) {
  const product = await getPublicProductById(req.params.id);

  res.status(200).json({
    success: true,
    data: product,
  });
}

export async function recordSellerContactClickController(
  req: Request<{ id: string }> & Partial<AuthenticatedRequest>,
  res: Response,
) {
  const result = await recordMarketplaceSellerContactClick(
    req.params.id,
    req.user?.id ?? null,
  );

  res.status(200).json({
    success: true,
    data: result,
  });
}

// =====================================================
// SELLER PRODUCTS
// =====================================================

export async function getMyProductsController(
  req: AuthenticatedRequest,
  res: Response,
) {
  const products = await listMyProducts(
    req.user!.id,
    req.query as unknown as ListProductsQuery,
  );

  res.status(200).json({
    success: true,
    data: products,
  });
}

export async function createProductController(
  req: AuthenticatedRequest,
  res: Response,
) {
  const product = await createProduct(
    req.user!.id,
    req.body as CreateProductInput,
    req.files as Express.Multer.File[],
  );

  res.status(201).json({
    success: true,
    data: product,
  });
}

export async function updateProductController(
  req: AuthenticatedRequest & Request<{ id: string }>,
  res: Response,
) {
  const product = await updateProduct(
    req.params.id,
    req.user!.id,
    req.body as UpdateProductInput,
    (req.files as Express.Multer.File[] | undefined) ?? [],
  );

  res.status(200).json({
    success: true,
    data: product,
  });
}

export async function deleteProductController(
  req: AuthenticatedRequest & Request<{ id: string }>,
  res: Response,
) {
  const result = await deleteProduct(
    req.params.id,
    req.user!.id,
  );

  res.status(200).json({
    success: true,
    data: result,
  });
}

// =====================================================
// MARKETPLACE ADVERTISEMENT PAYMENTS
// =====================================================

export async function initiateAdvertisementPaymentController(
  req: AuthenticatedRequest & Request<{ id: string }>,
  res: Response,
) {
  const payment = await initiateAdvertisementPayment(
    req.params.id,
    req.user!.id,
    req.body as StkPushInput,
  );

  res.status(200).json({
    success: true,
    data: payment,
  });
}

export async function getAdvertisementPaymentStatusController(
  req: AuthenticatedRequest & Request<{ id: string }>,
  res: Response,
) {
  const payment = await getAdvertisementPaymentStatus(
    req.params.id,
    req.user!.id,
  );

  res.status(200).json({
    success: true,
    data: payment,
  });
}

// =====================================================
// SHARED DARAJA CALLBACK
// Handles marketplace and inquiry payments
// =====================================================

export async function darajaPaymentCallbackController(
  req: Request,
  res: Response,
) {
  const result = await processDarajaCallbackByCheckout(req.body);

  res.status(200).json({
    success: true,
    data: result,
  });
}
