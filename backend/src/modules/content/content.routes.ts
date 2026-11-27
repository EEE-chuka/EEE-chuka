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
router.post(
  "/events/:id/register/cancel",
  authMiddleware,
  asyncHandler(controller.cancelEventRegistration),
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


import * as eventEcosystem from "./event-ecosystem.controller";

// Event finance and payment workflows.
router.put("/events/:id/finance", authMiddleware, asyncHandler(eventEcosystem.configureFinance));
router.get("/events/:id/finance/me", authMiddleware, asyncHandler(eventEcosystem.myFinance));
router.get("/events/:id/finance/report", authMiddleware, asyncHandler(eventEcosystem.financeReport));
router.post("/events/:id/payments/stk", authMiddleware, asyncHandler(eventEcosystem.startStk));
router.post("/events/:id/payments/manual", authMiddleware, asyncHandler(eventEcosystem.manualPayment));
router.patch("/events/payments/:paymentId/review", authMiddleware, asyncHandler(eventEcosystem.reviewPayment));
router.post("/events/payments/:paymentId/refunds", authMiddleware, asyncHandler(eventEcosystem.requestRefund));
router.patch("/events/refunds/:refundId/review", authMiddleware, asyncHandler(eventEcosystem.reviewRefund));
router.patch("/events/refunds/:refundId/process", authMiddleware, asyncHandler(eventEcosystem.processRefund));

// Registration passes, check-in and attendance.
router.get("/events/:id/pass", authMiddleware, asyncHandler(eventEcosystem.myPass));
router.get("/events/:id/registrations", authMiddleware, asyncHandler(eventEcosystem.registrations));
router.get("/events/:id/attendance", authMiddleware, asyncHandler(eventEcosystem.attendance));
router.post("/events/:id/check-in/qr", authMiddleware, asyncHandler(eventEcosystem.checkIn));
router.post("/events/:id/check-in/manual", authMiddleware, asyncHandler(eventEcosystem.manualCheckIn));

// Certificates and public verification.
router.put("/events/:id/certificates/config", authMiddleware, asyncHandler(eventEcosystem.configureCertificates));
router.post("/events/:id/certificates/issue", authMiddleware, asyncHandler(eventEcosystem.issueCertificates));
router.patch("/events/certificates/:certificateId/revoke", authMiddleware, asyncHandler(eventEcosystem.revokeCertificate));
router.get("/events/certificates/verify/:code", asyncHandler(eventEcosystem.verifyCertificate));

// Event albums and reminders.
router.get("/events/:id/albums/manage", authMiddleware, asyncHandler(eventEcosystem.managedAlbums));
router.get("/events/:id/albums", asyncHandler(eventEcosystem.publicAlbums));
router.post("/events/:id/albums", authMiddleware, asyncHandler(eventEcosystem.createAlbum));
router.patch("/events/albums/:albumId", authMiddleware, asyncHandler(eventEcosystem.updateAlbum));
router.post("/events/:id/reminders", authMiddleware, asyncHandler(eventEcosystem.createReminder));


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
