import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/modules/core/auth";
import { canReleaseFinancePayment } from "@/modules/core/rbac";
import { createAuditLog } from "@/modules/core/audit";
import { financeReleaseSchema } from "@/modules/tailoring/schemas";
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

    if (order.paymentReleased) {
      return NextResponse.json(
        { error: "Pagamento desta OS ja foi liberado anteriormente." },
        { status: 409 },
      );
    }

    const decision = canReleaseFinancePayment(
      { role: user.role },
      {
        via3SignedReturned: order.via3SignedReturned,
        qcStatus: order.qcStatus,
        dailyAuditStatus: order.dailyAuditStatus,
        status: order.status,
      },
    );

    if (!decision.allowed) {
      const statusCode =
        user.role !== "FINANCE" && user.role !== "DIRECTOR" ? 403 : 422;

      await createAuditLog(prisma, {
        entityType: "SERVICE_ORDER",
        entityId: order.id,
        action: "FINANCE_RELEASE_BLOCKED",
        actorId: user.id,
        metadata: {
          reason: decision.reason,
          missingGates: decision.missingGates,
        },
      }).catch(() => undefined);

      return NextResponse.json(
        {
          error: decision.reason,
          missingGates: decision.missingGates,
        },
        { status: statusCode },
      );
    }

    const body = await request.json().catch(() => ({}));
    const parsed = financeReleaseSchema.safeParse(body);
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
          paymentReleased: true,
          paymentReleasedAt: new Date(),
          paymentReleasedById: user.id,
          paymentNotes: parsed.data.notes ?? null,
        },
        include: ORDER_FULL_INCLUDE,
      });

      await createAuditLog(tx, {
        entityType: "SERVICE_ORDER",
        entityId: order.id,
        action: "ORDER_FINANCE_RELEASED",
        actorId: user.id,
        previousState: { paymentReleased: false },
        newState: {
          paymentReleased: true,
          paymentReleasedAt: updated.paymentReleasedAt,
          paymentNotes: updated.paymentNotes,
          tailorServiceCost: updated.tailorServiceCost,
        },
      });

      return updated;
    });

    return NextResponse.json({ order: updatedOrder });
  } catch (error) {
    console.error(
      "Erro em POST /api/tailoring/orders/[id]/finance-release:",
      error,
    );
    return NextResponse.json(
      { error: "Erro ao liberar pagamento da OS." },
      { status: 500 },
    );
  }
}
