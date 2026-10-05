import express from "express";
import cors from "cors";

import healthRoutes from "./modules/health/health.routes";
import academicsRoutes from "./modules/academics/academics.routes";

import { notFoundMiddleware } from "./middleware/not-found.middleware";
import { errorMiddleware } from "./middleware/error.middleware";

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

// -------------------------
// 404
// -------------------------

app.use(notFoundMiddleware);

// -------------------------
// Global error handler
// -------------------------

app.use(errorMiddleware);

export default app;