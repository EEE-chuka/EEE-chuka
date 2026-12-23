
import { Request, Response } from "express";
import { getSuperAdminDashboardOverview } from "./dashboard.service";

/**
 * GET /api/super-admin/dashboard/overview
 *
 * Handles the HTTP request and response.
 * All database operations and business logic remain in the service.
 */
export async function getSuperAdminDashboardOverviewController(
  _req: Request,
  res: Response
) {
  const overview = await getSuperAdminDashboardOverview();

  res.status(200).json({
    success: true,
    message: "Dashboard overview retrieved successfully.",
    data: overview,
  });
}
