
import { Request, Response } from "express";
import { getAuditLogs } from "./audit-logs.service";
import type { AuditLogsQuery } from "./audit-logs.validator";

export async function getAuditLogsController(
  _req: Request,
  res: Response
) {
  const query = res.locals.validatedQuery as AuditLogsQuery;

  const result = await getAuditLogs(query);

  res.status(200).json({
    success: true,
    message: "Audit logs retrieved successfully.",
    data: result,
  });
}
