import { Request, Response } from "express";
import type { AuthenticatedRequest } from "../auth/auth.types";
import { getParam } from "../../utils/getParam";
import * as service from "./event-ecosystem.service";

const actor = (req: AuthenticatedRequest) => req.user!;

export async function configureFinance(req: AuthenticatedRequest, res: Response) {
  res.json({ success: true, data: await service.configureEventFinance(getParam(req, "id"), req.body, actor(req)) });
}
export async function myFinance(req: AuthenticatedRequest, res: Response) {
  res.json({ success: true, data: await service.getMyEventFinance(getParam(req, "id"), actor(req)) });
}
export async function financeReport(req: AuthenticatedRequest, res: Response) {
  res.json({ success: true, data: await service.getEventFinanceReport(getParam(req, "id"), actor(req)) });
}
export async function startStk(req: AuthenticatedRequest, res: Response) {
  res.status(201).json({ success: true, data: await service.startEventStkPayment(getParam(req, "id"), req.body, actor(req)) });
}
export async function manualPayment(req: AuthenticatedRequest, res: Response) {
  res.status(201).json({ success: true, data: await service.submitManualEventPayment(getParam(req, "id"), req.body, actor(req)) });
}
export async function reviewPayment(req: AuthenticatedRequest, res: Response) {
  res.json({ success: true, data: await service.reviewEventPayment(getParam(req, "paymentId"), req.body, actor(req)) });
}
export async function requestRefund(req: AuthenticatedRequest, res: Response) {
  res.status(201).json({ success: true, data: await service.requestEventRefund(getParam(req, "paymentId"), req.body, actor(req)) });
}
export async function reviewRefund(req: AuthenticatedRequest, res: Response) {
  res.json({ success: true, data: await service.reviewEventRefund(getParam(req, "refundId"), req.body, actor(req)) });
}
export async function checkIn(req: AuthenticatedRequest, res: Response) {
  res.status(201).json({ success: true, data: await service.checkInEventRegistration(getParam(req, "id"), req.body, actor(req)) });
}
export async function manualCheckIn(req: AuthenticatedRequest, res: Response) {
  res.status(201).json({ success: true, data: await service.manualEventCheckIn(getParam(req, "id"), req.body, actor(req)) });
}
export async function attendance(req: AuthenticatedRequest, res: Response) {
  res.json({ success: true, data: await service.getEventAttendance(getParam(req, "id"), actor(req)) });
}
export async function myPass(req: AuthenticatedRequest, res: Response) {
  res.json({ success: true, data: await service.getMyEventPass(getParam(req, "id"), actor(req)) });
}
export async function registrations(req: AuthenticatedRequest, res: Response) {
  res.json({ success: true, data: await service.listEventRegistrations(getParam(req, "id"), actor(req)) });
}
export async function configureCertificates(req: AuthenticatedRequest, res: Response) {
  res.json({ success: true, data: await service.configureEventCertificates(getParam(req, "id"), req.body, actor(req)) });
}
export async function issueCertificates(req: AuthenticatedRequest, res: Response) {
  res.status(201).json({ success: true, data: await service.issueEventCertificates(getParam(req, "id"), req.body, actor(req)) });
}
export async function verifyCertificate(req: Request, res: Response) {
  res.json({ success: true, data: await service.verifyEventCertificate(getParam(req, "code")) });
}
export async function revokeCertificate(req: AuthenticatedRequest, res: Response) {
  res.json({ success: true, data: await service.revokeEventCertificate(getParam(req, "certificateId"), req.body, actor(req)) });
}
export async function createAlbum(req: AuthenticatedRequest, res: Response) {
  res.status(201).json({ success: true, data: await service.createEventAlbum(getParam(req, "id"), req.body, actor(req)) });
}
export async function listAlbums(req: AuthenticatedRequest, res: Response) {
  res.json({ success: true, data: await service.listEventAlbums(getParam(req, "id"), actor(req)) });
}
export async function publicAlbums(req: Request, res: Response) {
  res.json({ success: true, data: await service.listEventAlbums(getParam(req, "id")) });
}
export async function updateAlbum(req: AuthenticatedRequest, res: Response) {
  res.json({ success: true, data: await service.updateEventAlbum(getParam(req, "albumId"), req.body, actor(req)) });
}
export async function createReminder(req: AuthenticatedRequest, res: Response) {
  res.status(201).json({ success: true, data: await service.createEventReminder(getParam(req, "id"), req.body, actor(req)) });
}

export async function processRefund(req: AuthenticatedRequest, res: Response) {
  res.json({ success: true, data: await service.processEventRefund(getParam(req, "refundId"), req.body, actor(req)) });
}

export async function managedAlbums(req: AuthenticatedRequest, res: Response) {
  res.json({ success: true, data: await service.listEventAlbums(getParam(req, "id"), actor(req)) });
}
