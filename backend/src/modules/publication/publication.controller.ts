import { Request, Response } from "express";
import type { AuthenticatedRequest } from "../auth/auth.types";
import * as service from "./publication.service";
import { getParam } from "../../utils/getParam";

export async function articles(req: Request, res: Response) {
  res.json({ success: true, data: await service.listPublicArticles(req.query) });
}
export async function article(req: Request, res: Response) {
  res.json({ success: true, data: await service.getPublicArticle(getParam(req, "slug")) });
}
export async function workspaceArticles(req: AuthenticatedRequest, res: Response) {
  res.json({ success: true, data: await service.listWorkspaceArticles(req.user!) });
}
export async function createArticle(req: AuthenticatedRequest, res: Response) {
  res.status(201).json({ success: true, data: await service.createArticle(req.body, req.user!) });
}
export async function updateArticle(req: AuthenticatedRequest, res: Response) {
  res.json({ success: true, data: await service.updateArticle(getParam(req, "id"), req.body, req.user!) });
}
export async function submitArticle(req: AuthenticatedRequest, res: Response) {
  res.status(201).json({ success: true, data: await service.submitArticle(getParam(req, "id"), req.body, req.user!) });
}
export async function editorialSubmissions(req: AuthenticatedRequest, res: Response) {
  res.json({ success: true, data: await service.listEditorialSubmissions(req.user!) });
}
export async function reviewSubmission(req: AuthenticatedRequest, res: Response) {
  res.status(201).json({ success: true, data: await service.reviewSubmission(getParam(req, "id"), req.body, req.user!) });
}
export async function publishArticle(req: AuthenticatedRequest, res: Response) {
  res.json({ success: true, data: await service.publishArticle(getParam(req, "id"), req.user!) });
}
export async function contributor(req: Request, res: Response) {
  res.json({ success: true, data: await service.getContributor(getParam(req, "slug")) });
}
export async function updateContributorProfile(req: AuthenticatedRequest, res: Response) {
  res.json({ success: true, data: await service.upsertContributorProfile(req.body, req.user!) });
}
export async function topics(_req: Request, res: Response) {
  res.json({ success: true, data: await service.listTopics() });
}
export async function createTopic(req: AuthenticatedRequest, res: Response) {
  res.status(201).json({ success: true, data: await service.createTopic(req.body, req.user!) });
}
export async function series(_req: Request, res: Response) {
  res.json({ success: true, data: await service.listSeries() });
}
export async function createSeries(req: AuthenticatedRequest, res: Response) {
  res.status(201).json({ success: true, data: await service.createSeries(req.body, req.user!) });
}
export async function grantRole(req: AuthenticatedRequest, res: Response) {
  res.status(201).json({ success: true, data: await service.grantPublicationRole(req.body, req.user!) });
}
export async function uploadAsset(req: AuthenticatedRequest, res: Response) {
  res.status(201).json({ success: true, data: await service.uploadArticleAsset(getParam(req, "id"), req.body, req.user!, req.file) });
}

export async function workspaceNews(req: AuthenticatedRequest, res: Response) {
  res.json({ success: true, data: await service.listWorkspaceNews(req.user!) });
}
export async function createNewsDraft(req: AuthenticatedRequest, res: Response) {
  res.status(201).json({ success: true, data: await service.createNewsDraft(req.body, req.user!) });
}
export async function updateNewsDraft(req: AuthenticatedRequest, res: Response) {
  res.json({ success: true, data: await service.updateNewsDraft(getParam(req, "id"), req.body, req.user!) });
}
export async function submitNews(req: AuthenticatedRequest, res: Response) {
  res.status(201).json({ success: true, data: await service.submitNews(getParam(req, "id"), req.body, req.user!) });
}
export async function publishSubmission(req: AuthenticatedRequest, res: Response) {
  res.json({ success: true, data: await service.publishSubmission(getParam(req, "id"), req.user!) });
}

export async function publicSeries(req: Request, res: Response) {
  res.json({ success: true, data: await service.getPublicSeries(getParam(req, "slug")) });
}
export async function articleRevisions(req: AuthenticatedRequest, res: Response) {
  res.json({ success: true, data: await service.listArticleRevisions(getParam(req, "id"), req.user!) });
}
export async function newsRevisions(req: AuthenticatedRequest, res: Response) {
  res.json({ success: true, data: await service.listNewsRevisions(getParam(req, "id"), req.user!) });
}
export async function articleAssets(req: AuthenticatedRequest, res: Response) {
  res.json({ success: true, data: await service.listArticleAssets(getParam(req, "id"), req.user!) });
}
export async function deleteArticleAsset(req: AuthenticatedRequest, res: Response) {
  res.json({ success: true, data: await service.deleteArticleAsset(getParam(req, "id"), getParam(req, "assetId"), req.user!) });
}

export async function createExternalContributor(req: AuthenticatedRequest, res: Response) {
  res.status(201).json({ success: true, data: await service.createExternalContributor(req.body, req.user!) });
}

export async function newsletterIssues(_req: Request, res: Response) {
  res.json({ success: true, data: await service.listPublicNewsletterIssues() });
}
export async function newsletterIssue(req: Request, res: Response) {
  res.json({ success: true, data: await service.getPublicNewsletterIssue(getParam(req, "slug")) });
}
export async function workspaceNewsletterIssues(req: AuthenticatedRequest, res: Response) {
  res.json({ success: true, data: await service.listWorkspaceNewsletterIssues(req.user!) });
}
export async function createNewsletterIssue(req: AuthenticatedRequest, res: Response) {
  res.status(201).json({ success: true, data: await service.createNewsletterIssue(req.body, req.user!) });
}
export async function updateNewsletterIssue(req: AuthenticatedRequest, res: Response) {
  res.json({ success: true, data: await service.updateNewsletterIssue(getParam(req, "id"), req.body, req.user!) });
}
export async function submitNewsletterIssue(req: AuthenticatedRequest, res: Response) {
  res.status(201).json({ success: true, data: await service.submitNewsletterIssue(getParam(req, "id"), req.body, req.user!) });
}
export async function callsForPapers(_req: Request, res: Response) {
  res.json({ success: true, data: await service.listPublicCallsForPapers() });
}
export async function callForPapers(req: Request, res: Response) {
  res.json({ success: true, data: await service.getPublicCallForPapers(getParam(req, "slug")) });
}
export async function workspaceCallsForPapers(req: AuthenticatedRequest, res: Response) {
  res.json({ success: true, data: await service.listWorkspaceCallsForPapers(req.user!) });
}
export async function createCallForPapers(req: AuthenticatedRequest, res: Response) {
  res.status(201).json({ success: true, data: await service.createCallForPapers(req.body, req.user!) });
}
export async function updateCallForPapers(req: AuthenticatedRequest, res: Response) {
  res.json({ success: true, data: await service.updateCallForPapers(getParam(req, "id"), req.body, req.user!) });
}
export async function submitCallForPapers(req: AuthenticatedRequest, res: Response) {
  res.status(201).json({ success: true, data: await service.submitCallForPapers(getParam(req, "id"), req.body, req.user!) });
}
