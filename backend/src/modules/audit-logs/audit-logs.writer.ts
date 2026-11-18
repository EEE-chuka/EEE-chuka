
import { Prisma } from "../../generated/prisma/client";

export type CreateAuditLogInput = {
  action: string;
  entityType: string;
  entityId?: string | null;
  description: string;
  actorId?: string | null;
  metadata?: Prisma.InputJsonValue;
};

/**
 * Writes an audit record using the current database transaction.
 *
 * Keeping the audit write inside the transaction ensures that
 * a successful administrative action and its audit record are
 * committed together.
 */
export async function createAuditLog(
  tx: Prisma.TransactionClient,
  input: CreateAuditLogInput
) {
  return tx.auditLog.create({
    data: {
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId ?? null,
      description: input.description,
      actorId: input.actorId ?? null,
      ...(input.metadata !== undefined && {
        metadata: input.metadata,
      }),
    },
  });
}
