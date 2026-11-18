import { Request, Response } from "express";
import type { AuthenticatedRequest } from "../auth/auth.types";
import * as service from "./content.service";
export async function events(_req: Request, res: Response) { res.json({ success: true, data: await service.listEvents() }); }
export async function event(req: Request, res: Response) { res.json({ success: true, data: await service.getEvent(req.params.slug) }); }
export async function createEvent(req: AuthenticatedRequest, res: Response) { res.status(201).json({ success: true, data: await service.createEvent(req.body, req.user!) }); }
export async function publishEvent(req: AuthenticatedRequest, res: Response) { res.json({ success: true, data: await service.publishEvent(req.params.id, req.user!) }); }
export async function register(req: AuthenticatedRequest, res: Response) { res.status(201).json({ success: true, data: await service.registerForEvent(req.params.id, req.user!) }); }
export async function news(_req: Request, res: Response) { res.json({ success: true, data: await service.listNews() }); }
export async function article(req: Request, res: Response) { res.json({ success: true, data: await service.getNews(req.params.slug) }); }
export async function createNews(req: AuthenticatedRequest, res: Response) { res.status(201).json({ success: true, data: await service.createNews(req.body, req.user!) }); }
export async function publishNews(req: AuthenticatedRequest, res: Response) { res.json({ success: true, data: await service.publishNews(req.params.id, req.user!) }); }
export async function report(req: AuthenticatedRequest, res: Response) { res.status(201).json({ success: true, data: await service.reportContent(req.body, req.user!) }); }
export async function reports(req: AuthenticatedRequest, res: Response) { res.json({ success: true, data: await service.listReports(req.user!) }); }
export async function moderate(req: AuthenticatedRequest, res: Response) { res.json({ success: true, data: await service.moderateReport(req.params.id, req.body, req.user!) }); }
