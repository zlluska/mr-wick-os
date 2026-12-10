import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/modules/core/auth";
import { canPerformDailyAudit } from "@/modules/core/rbac";
import { createAuditLog } from "@/modules/core/audit";
import { dailyAuditSchema } from "@/modules/tailoring/schemas";
import {
  findServiceOrderByIdOrCode,
  ORDER_FULL_INCLUDE,
} from "@/modules/tailoring/queries";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(request: Request, context: RouteContext) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Nao autenticado." }, { status: 401 });
    }

    const { id } = await context.params;
    const order = await findServiceOrderByIdOrCode(id);
    if (!order) {
      return NextResponse.json(
        { error: "Ordem de Servico nao encontrada." },
        { status: 404 },
      );
    }

    const decision = canPerformDailyAudit(
      { id: user.id, role: user.role },
      { sellerId: order.sellerId },
    );

    if (!decision.allowed) {
      await createAuditLog(prisma, {
        entityType: "SERVICE_ORDER",
        entityId: order.id,
        action: "AUDIT_08H_BLOCKED",
        actorId: user.id,
        metadata: {
          reason: decision.reason,
          sellerId: order.sellerId,
          actorRole: user.role,
        },
      }).catch(() => undefined);

      return NextResponse.json({ error: decision.reason }, { status: 403 });
    }

    if (order.status === "CANCELLED") {
      return NextResponse.json(
        { error: "Nao e possivel auditar uma OS cancelada." },
        { status: 409 },
      );
    }

    const body = await request.json();
    const parsed = dailyAuditSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Dados invalidos." },
        { status: 400 },
      );
    }

    const updatedOrder = await prisma.$transaction(async (tx) => {
      const updated = await tx.serviceOrder.update({
        where: { id: order.id },
        data: {
          dailyAuditDate: new Date(),
          dailyAuditStatus: parsed.data.status,
          dailyAuditById: user.id,
          dailyAuditNotes: parsed.data.notes ?? null,
        },
        include: ORDER_FULL_INCLUDE,
      });

      await createAuditLog(tx, {
        entityType: "SERVICE_ORDER",
        entityId: order.id,
        action: "ORDER_DAILY_AUDIT_08H",
        actorId: user.id,
        previousState: {
          dailyAuditStatus: order.dailyAuditStatus,
          dailyAuditNotes: order.dailyAuditNotes,
        },
        newState: {
          dailyAuditStatus: updated.dailyAuditStatus,
          dailyAuditNotes: updated.dailyAuditNotes,
        },
      });

      return updated;
    });

    return NextResponse.json({ order: updatedOrder });
  } catch (error) {
    console.error("Erro em POST /api/tailoring/orders/[id]/audit-08h:", error);
    return NextResponse.json(
      { error: "Erro ao registrar Auditoria 08h00." },
      { status: 500 },
    );
  }
}
