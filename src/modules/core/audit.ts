import type { Prisma, PrismaClient } from "@prisma/client";

type PrismaExecutor = PrismaClient | Prisma.TransactionClient;

export interface AuditLogInput {
  entityType: string;
  entityId: string;
  action: string;
  actorId?: string | null;
  previousState?: unknown;
  newState?: unknown;
  metadata?: unknown;
}

function toJsonValue(value: unknown): Prisma.InputJsonValue | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }
  return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
}

/**
 * Grava registro append-only na tabela AuditLog.
 * Nunca existem operacoes de update ou delete para AuditLog.
 */
export async function createAuditLog(
  txOrPrisma: PrismaExecutor,
  input: AuditLogInput,
) {
  return txOrPrisma.auditLog.create({
    data: {
      entityType: input.entityType,
      entityId: input.entityId,
      action: input.action,
      actorId: input.actorId ?? null,
      previousState: toJsonValue(input.previousState),
      newState: toJsonValue(input.newState),
      metadata: toJsonValue(input.metadata),
    },
  });
}
