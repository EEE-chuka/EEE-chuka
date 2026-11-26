import { Router } from "express";
import { authMiddleware } from "../auth/auth.middleware";
import { asyncHandler } from "../../utils/asyncHandler";
import { eventResourceUpload } from "../../middleware/event-resource-upload.middleware";
import * as controller from "./content.controller";

const router = Router();

router.get("/events", asyncHandler(controller.events));
router.get(
  "/events/manage",
  authMiddleware,
  asyncHandler(controller.managedEvents),
);
router.get("/events/:slug", asyncHandler(controller.event));
router.post("/events", authMiddleware, asyncHandler(controller.createEvent));
router.patch(
  "/events/:id",
  authMiddleware,
  asyncHandler(controller.updateEvent),
);
router.patch(
  "/events/:id/status",
  authMiddleware,
  asyncHandler(controller.updateEventStatus),
);
router.post(
  "/events/:id/publish",
  authMiddleware,
  asyncHandler(controller.publishEvent),
);
router.post(
  "/events/:id/register",
  authMiddleware,
  asyncHandler(controller.register),
);

// Event resource management
router.get(
  "/events/:id/resources",
  authMiddleware,
  asyncHandler(controller.eventResources),
);
router.post(
  "/events/:id/resources",
  authMiddleware,
  eventResourceUpload.single("file"),
  asyncHandler(controller.createEventResource),
);
router.patch(
  "/events/:id/resources/:resourceId",
  authMiddleware,
  asyncHandler(controller.updateEventResource),
);
router.delete(
  "/events/:id/resources/:resourceId",
  authMiddleware,
  asyncHandler(controller.deleteEventResource),
);

// News public routes
router.get("/news", asyncHandler(controller.news));

// News administration — keep /manage before /:slug
router.get(
  "/news/manage",
  authMiddleware,
  asyncHandler(controller.managedNews),
);

router.get("/news/:slug", asyncHandler(controller.article));

// News management operations
router.post("/news", authMiddleware, asyncHandler(controller.createNews));

router.patch(
  "/news/:id",
  authMiddleware,
  asyncHandler(controller.updateNews),
);

router.post(
  "/news/:id/publish",
  authMiddleware,
  asyncHandler(controller.publishNews),
);

router.patch(
  "/news/:id/status",
  authMiddleware,
  asyncHandler(controller.updateNewsStatus),
);
router.post("/reports", authMiddleware, asyncHandler(controller.report));
router.get(
  "/moderation/reports",
  authMiddleware,
  asyncHandler(controller.reports),
);

router.patch(
  "/moderation/reports/:id",
  authMiddleware,
  asyncHandler(controller.moderate),
);

export default router;
