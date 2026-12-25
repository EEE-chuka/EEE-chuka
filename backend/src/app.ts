
import express from "express";
import cors from "cors";

import healthRoutes from "./modules/health/health.routes";
import academicsRoutes from "./modules/academics/academics.routes";
import availabilityRoutes from "./modules/academics/availability.routes";
import authRoutes from "./modules/auth/auth.routes";
import userRoleRoutes from "./modules/users/user-role.routes";
import examCardRoutes from "./modules/exam-cards/exam-card.routes";
import resourceRoutes from "./modules/resources/resource.routes";
import timetableRoutes from "./modules/timetable/timetable.routes";
import marketplaceRoutes from "./modules/marketplace/marketplace.routes";
import settingsRoutes from "./modules/settings/settings.routes";
import inquiriesRoutes from "./modules/inquiries/inquiries.routes";
import unitsRoutes from "./modules/units/units.routes";
import homepageRoutes from "./modules/homepage/homepage.routes";
import { notFoundMiddleware } from "./middleware/not-found.middleware";
import { errorMiddleware } from "./middleware/error.middleware";
import superAdminDashboardRoutes from "./modules/super-admin/dashboard.routes";
import classAssistantRoutes from "./modules/auth/class-assistant.routes";
import auditLogRoutes from "./modules/audit-logs/audit-logs.routes";
import contentRoutes from "./modules/content/content.routes";
import publicationRoutes from "./modules/publication/publication.routes";



const app = express();

// -------------------------
// CORS Configuration
// -------------------------

const allowedOrigins = [
  "http://localhost:3000",
  "http://127.0.0.1:3000",
  ...(process.env.FRONTEND_URL
    ? process.env.FRONTEND_URL.split(",").map((url) => url.trim())
    : []),
];

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests without an Origin header, such as server-to-server calls.
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(
        new Error(`CORS blocked this origin: ${origin}`),
      );
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: [
      "Content-Type",
      "Authorization",
      "ngrok-skip-browser-warning",
    ],
    optionsSuccessStatus: 204,
  }),
);

// -------------------------
// Body Parsing
// -------------------------

app.use(express.json());

// -------------------------
// Root
// -------------------------

app.get("/", (_req, res) => {
  res.json({
    success: true,
    message: "Engineering Hub API is running",
  });
});

// -------------------------
// Routes
// -------------------------

app.use("/api/health", healthRoutes);
app.use("/api/academics", academicsRoutes);
app.use("/api/academics/availability", availabilityRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoleRoutes);
app.use("/api/exam-cards", examCardRoutes);
app.use("/api/resources", resourceRoutes);
app.use("/api/timetable", timetableRoutes);
app.use("/api/marketplace", marketplaceRoutes);
app.use("/api/settings", settingsRoutes);
app.use("/api/inquiries", inquiriesRoutes);
app.use("/api/homepage", homepageRoutes);
app.use("/api/units", unitsRoutes);
app.use("/api/super-admin/dashboard", superAdminDashboardRoutes);
app.use("/api/classes", classAssistantRoutes);
app.use("/api/audit-logs", auditLogRoutes);
app.use("/api/content", contentRoutes);
app.use("/api/publication", publicationRoutes);
// -------------------------
// 404
// -------------------------

app.use(notFoundMiddleware);

// -------------------------
// Global Error Handler
// -------------------------

app.use(errorMiddleware);

export default app;
