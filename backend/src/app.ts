import express from "express";
import cors from "cors";

import healthRoutes from "./modules/health/health.routes";
import academicsRoutes from "./modules/academics/academics.routes";
import authRoutes from "./modules/auth/auth.routes";
import { notFoundMiddleware } from "./middleware/not-found.middleware";
import { errorMiddleware } from "./middleware/error.middleware";
import userRoleRoutes from "./modules/users/user-role.routes";
import examCardRoutes from "./modules/exam-cards/exam-card.routes";
import resourceRoutes from "./modules/resources/resource.routes"
import timetableRoutes from "./modules/timetable/timetable.routes";




const app = express();

app.use(cors());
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
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoleRoutes);
app.use("/api/exam-cards", examCardRoutes);
app.use("/api/resources", resourceRoutes);
app.use("/api/timetable", timetableRoutes);
// -------------------------
// 404
// -------------------------

app.use(notFoundMiddleware);

// -------------------------
// Global error handler
// -------------------------

app.use(errorMiddleware);

export default app;