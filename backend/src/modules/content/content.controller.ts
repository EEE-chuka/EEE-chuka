import { Request, Response } from "express";
import type { AuthenticatedRequest } from "../auth/auth.types";
import * as service from "./content.service";
import { getParam } from "../../utils/getParam";
export async function events(_req: Request, res: Response) {
  res.json({ success: true, data: await service.listEvents() });
}
export async function event(req: Request, res: Response) {
  res.json({
    success: true,
    data: await service.getEvent(getParam(req, "slug")),
  });
}
export async function createEvent(req: AuthenticatedRequest, res: Response) {
  res
    .status(201)
    .json({
      success: true,
      data: await service.createEvent(req.body, req.user!),
    });
}
export async function publishEvent(req: AuthenticatedRequest, res: Response) {
  res.json({
    success: true,
    data: await service.publishEvent(getParam(req, "id"), req.user!),
  });
}
export async function register(req: AuthenticatedRequest, res: Response) {
  res
    .status(201)
    .json({
      success: true,
      data: await service.registerForEvent(getParam(req, "id"), req.user!),
    });
}
export async function news(_req: Request, res: Response) {
  res.json({ success: true, data: await service.listNews() });
}
export async function article(req: Request, res: Response) {
  res.json({
    success: true,
    data: await service.getNews(getParam(req, "slug")),
  });
}
export async function managedNews(req: AuthenticatedRequest, res: Response) {
  res.json({
    success: true,
    data: await service.listManagedNews(req.user!),
  });
}

export async function updateNews(req: AuthenticatedRequest, res: Response) {
  res.json({
    success: true,
    data: await service.updateNews(
      getParam(req, "id"),
      req.body,
      req.user!,
    ),
  });
}

export async function updateNewsStatus(
  req: AuthenticatedRequest,
  res: Response,
) {
  res.json({
    success: true,
    data: await service.updateNewsStatus(
      getParam(req, "id"),
      req.body,
      req.user!,
    ),
  });
}
export async function createNews(req: AuthenticatedRequest, res: Response) {
  res
    .status(201)
    .json({
      success: true,
      data: await service.createNews(req.body, req.user!),
    });
}
export async function publishNews(req: AuthenticatedRequest, res: Response) {
  res.json({
    success: true,
    data: await service.publishNews(getParam(req, "id"), req.user!),
  });
}
export async function report(req: AuthenticatedRequest, res: Response) {
  res
    .status(201)
    .json({
      success: true,
      data: await service.reportContent(req.body, req.user!),
    });
}
export async function reports(req: AuthenticatedRequest, res: Response) {
  res.json({ success: true, data: await service.listReports(req.user!) });
}
export async function moderate(req: AuthenticatedRequest, res: Response) {
  res.json({
    success: true,
    data: await service.moderateReport(
      getParam(req, "id"),
      req.body,
      req.user!,
    ),
  });
}

import * as eventResourceService from "./event-resource.service";

export async function eventResources(req: AuthenticatedRequest, res: Response) {
  const data = await eventResourceService.listEventResources(
    getParam(req, "id"),
    req.user!,
  );
  res.json({ success: true, data });
}

export async function createEventResource(
  req: AuthenticatedRequest,
  res: Response,
) {
  const data = await eventResourceService.createEventResource(
    getParam(req, "id"),
    req.body,
    req.user!,
    req.file,
  );
  res.status(201).json({ success: true, data });
}

export async function updateEventResource(
  req: AuthenticatedRequest,
  res: Response,
) {
  const data = await eventResourceService.updateEventResource(
    getParam(req, "id"),
    getParam(req, "resourceId"),
    req.body,
    req.user!,
  );
  res.json({ success: true, data });
}

export async function deleteEventResource(
  req: AuthenticatedRequest,
  res: Response,
) {
  const data = await eventResourceService.deleteEventResource(
    getParam(req, "id"),
    getParam(req, "resourceId"),
    req.user!,
  );
  res.json({ success: true, data });
}

export async function managedEvents(req: AuthenticatedRequest, res: Response) {
  res.json({ success: true, data: await service.listManagedEvents(req.user!) });
}
export async function updateEvent(req: AuthenticatedRequest, res: Response) {
  res.json({
    success: true,
    data: await service.updateEvent(getParam(req, "id"), req.body, req.user!),
  });
}
export async function updateEventStatus(
  req: AuthenticatedRequest,
  res: Response,
) {
  res.json({
    success: true,
    data: await service.updateEventStatus(
      getParam(req, "id"),
      req.body,
      req.user!,
    ),
  });
}

export async function cancelEventRegistration(req: AuthenticatedRequest, res: Response) {
  res.json({
    success: true,
    data: await service.cancelEventRegistration(getParam(req, "id"), req.user!, req.body?.reason),
  });
}
