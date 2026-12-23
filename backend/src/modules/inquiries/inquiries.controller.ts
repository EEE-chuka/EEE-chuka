import type { Request, Response } from "express";
import type { AuthenticatedRequest } from "../auth/auth.types";
import { AppError } from "../../utils/AppError";
import {
  createInquiry,
  listOpenInquiries,
  closeInquiry,
   getInquiryContact,
} from "./inquiries.service";
import {
  initiateInquiryPayment,
  getInquiryPaymentStatus,
} from "./inquiry-payment.service";

function getAuthenticatedUserId(req: Request): string {
  const authenticatedRequest = req as AuthenticatedRequest;
  const user = authenticatedRequest.user;

  if (!user) {
    throw new AppError(
      "Authentication is required.",
      401,
      "UNAUTHORIZED",
    );
  }

  return user.id;
}

export async function createInquiryController(
  req: Request,
  res: Response,
) {
  const result = await createInquiry(
    getAuthenticatedUserId(req),
    req.body,
  );

  res.status(201).json({
    success: true,
    data: result,
  });
}

export async function listInquiriesController(
  req: Request,
  res: Response,
) {
  const query = res.locals.validatedQuery;
  const result = await listOpenInquiries(query);

  res.status(200).json({
    success: true,
    data: result,
  });
}

export async function closeInquiryController(
  req: Request,
  res: Response,
) {
  const { id } = req.params as { id: string };

  const result = await closeInquiry(
    id,
    getAuthenticatedUserId(req),
  );

  res.status(200).json({
    success: true,
    message: "Inquiry closed successfully.",
    data: result,
  });
}

export async function getInquiryContactController(
  req: Request,
  res: Response,
) {
  const { id } = req.params as { id: string };

  const result = await getInquiryContact(
    id,
    getAuthenticatedUserId(req),
  );

  res.status(200).json({
    success: true,
    data: result,
  });
}


export async function initiateInquiryPaymentController(
  req: Request,
  res: Response,
) {
  const { id } = req.params as { id: string };

  const result = await initiateInquiryPayment({
    inquiryId: id,
    sellerId: getAuthenticatedUserId(req),
    phoneNumber: req.body.phoneNumber,
  });

  res.status(200).json({
    success: true,
    data: result,
  });
}

export async function getInquiryPaymentStatusController(
  req: Request,
  res: Response,
) {
  const { id } = req.params as { id: string };

  const result = await getInquiryPaymentStatus(
    id,
    getAuthenticatedUserId(req),
  );

  res.status(200).json({
    success: true,
    data: result,
  });
}

