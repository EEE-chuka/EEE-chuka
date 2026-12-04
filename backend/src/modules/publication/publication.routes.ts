import { Router } from "express";
import { authMiddleware } from "../auth/auth.middleware";
import { asyncHandler } from "../../utils/asyncHandler";
import { publicationUpload } from "./publication-upload.middleware";
import * as controller from "./publication.controller";

const router = Router();

// Public catalogue and contributor-facing pages.
router.get("/newsletters", asyncHandler(controller.newsletterIssues));
router.get("/newsletters/:slug", asyncHandler(controller.newsletterIssue));
router.get("/calls-for-papers", asyncHandler(controller.callsForPapers));
router.get("/calls-for-papers/:slug", asyncHandler(controller.callForPapers));
router.get("/articles", asyncHandler(controller.articles));
router.get("/articles/:slug", asyncHandler(controller.article));
router.get("/contributors/:slug", asyncHandler(controller.contributor));
router.post("/contributors", authMiddleware, asyncHandler(controller.createExternalContributor));
router.get("/topics", asyncHandler(controller.topics));
router.get("/series", asyncHandler(controller.series));
router.get("/series/:slug", asyncHandler(controller.publicSeries));

// Authenticated contributor workspace.
router.get("/workspace/articles", authMiddleware, asyncHandler(controller.workspaceArticles));
router.get("/workspace/news", authMiddleware, asyncHandler(controller.workspaceNews));
router.get("/workspace/newsletters", authMiddleware, asyncHandler(controller.workspaceNewsletterIssues));
router.get("/workspace/calls-for-papers", authMiddleware, asyncHandler(controller.workspaceCallsForPapers));
router.put("/contributors/me", authMiddleware, asyncHandler(controller.updateContributorProfile));
router.post("/articles", authMiddleware, asyncHandler(controller.createArticle));
router.post("/news", authMiddleware, asyncHandler(controller.createNewsDraft));
router.post("/newsletters", authMiddleware, asyncHandler(controller.createNewsletterIssue));
router.patch("/newsletters/:id", authMiddleware, asyncHandler(controller.updateNewsletterIssue));
router.post("/newsletters/:id/submit", authMiddleware, asyncHandler(controller.submitNewsletterIssue));
router.post("/calls-for-papers", authMiddleware, asyncHandler(controller.createCallForPapers));
router.patch("/calls-for-papers/:id", authMiddleware, asyncHandler(controller.updateCallForPapers));
router.post("/calls-for-papers/:id/submit", authMiddleware, asyncHandler(controller.submitCallForPapers));
router.patch("/news/:id", authMiddleware, asyncHandler(controller.updateNewsDraft));
router.post("/news/:id/submit", authMiddleware, asyncHandler(controller.submitNews));
router.patch("/articles/:id", authMiddleware, asyncHandler(controller.updateArticle));
router.post("/articles/:id/submit", authMiddleware, asyncHandler(controller.submitArticle));
router.get("/articles/:id/revisions", authMiddleware, asyncHandler(controller.articleRevisions));
router.get("/articles/:id/assets", authMiddleware, asyncHandler(controller.articleAssets));
router.post("/articles/:id/assets", authMiddleware, publicationUpload.single("file"), asyncHandler(controller.uploadAsset));
router.delete("/articles/:id/assets/:assetId", authMiddleware, asyncHandler(controller.deleteArticleAsset));
router.get("/news/:id/revisions", authMiddleware, asyncHandler(controller.newsRevisions));

// Editorial workspace.
router.get("/editorial/submissions", authMiddleware, asyncHandler(controller.editorialSubmissions));
router.post("/editorial/submissions/:id/reviews", authMiddleware, asyncHandler(controller.reviewSubmission));
router.post("/editorial/submissions/:id/publish", authMiddleware, asyncHandler(controller.publishSubmission));
router.post("/articles/:id/publish", authMiddleware, asyncHandler(controller.publishArticle));

// Editorial configuration. Role grants remain restricted to platform administrators.
router.post("/topics", authMiddleware, asyncHandler(controller.createTopic));
router.post("/series", authMiddleware, asyncHandler(controller.createSeries));
router.post("/roles", authMiddleware, asyncHandler(controller.grantRole));

export default router;
