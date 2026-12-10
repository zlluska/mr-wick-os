import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/modules/core/auth";
import { hasRolePermission } from "@/modules/core/rbac";
import { createAuditLog } from "@/modules/core/audit";
import { buildWhatsAppUrl } from "@/modules/tailoring/utils";
import {
  findServiceOrderByIdOrCode,
  ORDER_FULL_INCLUDE,
} from "@/modules/tailoring/queries";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(_request: Request, context: RouteContext) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Nao autenticado." }, { status: 401 });
    }

    if (!hasRolePermission(user.role, "WHATSAPP_NOTIFY")) {
      return NextResponse.json(
        { error: "Permissao negada para notificar cliente." },
        { status: 403 },
      );
    }

    const { id } = await context.params;
    const order = await findServiceOrderByIdOrCode(id);
    if (!order) {
      return NextResponse.json(
        { error: "Ordem de Servico nao encontrada." },
        { status: 404 },
      );
    }

    const isEligible =
      (order.status === "STAGE_4_QC" && order.qcStatus === "APPROVED") ||
      order.status === "STAGE_5_DELIVERED";

    if (!isEligible) {
      return NextResponse.json(
        {
          error:
            "Notificacao WhatsApp disponivel apenas na Etapa 4 (CQ Aprovado) ou Etapa 5.",
        },
        { status: 422 },
      );
    }

    const url = buildWhatsAppUrl(order.customerPhone, {
      customerName: order.customerName,
      code: order.code,
      totalPieces: order.totalPieces,
      storeAddress: order.unit.address,
    });

    const notifiedAt = new Date();
    const updatedOrder = await prisma.$transaction(async (tx) => {
      const updated = await tx.serviceOrder.update({
        where: { id: order.id },
        data: {
          clientNotifiedAt: notifiedAt,
          clientNotifiedById: user.id,
        },
        include: ORDER_FULL_INCLUDE,
      });

      await createAuditLog(tx, {
        entityType: "SERVICE_ORDER",
        entityId: order.id,
        action: "ORDER_WHATSAPP_NOTIFIED",
        actorId: user.id,
        newState: {
          clientNotifiedAt: notifiedAt,
          customerPhone: order.customerPhone,
        },
        metadata: { whatsappUrl: url },
      });

      return updated;
    });

    return NextResponse.json({
      url,
      notifiedAt: notifiedAt.toISOString(),
      order: updatedOrder,
    });
  } catch (error) {
    console.error(
      "Erro em POST /api/tailoring/orders/[id]/whatsapp-notify:",
      error,
    );
    return NextResponse.json(
      { error: "Erro ao gerar notificacao WhatsApp." },
      { status: 500 },
    );
  }
}
