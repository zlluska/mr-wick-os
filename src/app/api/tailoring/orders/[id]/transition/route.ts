import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/modules/core/auth";
import { hasRolePermission } from "@/modules/core/rbac";
import { createAuditLog } from "@/modules/core/audit";
import { transitionOrderSchema } from "@/modules/tailoring/schemas";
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

    const body = await request.json();
    const parsed = transitionOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Transicao invalida." },
        { status: 400 },
      );
    }

    const payload = parsed.data;
    if (!hasRolePermission(user.role, payload.action)) {
      return NextResponse.json(
        {
          error: `Seu perfil (${user.role}) nao possui permissao para executar ${payload.action}.`,
        },
        { status: 403 },
      );
    }

    const now = new Date();
    const updateData: Prisma.ServiceOrderUpdateInput = {};

    switch (payload.action) {
      case "SEND_TO_TAILOR": {
        if (order.status !== "STAGE_1_ENTRY" && order.status !== "REWORK") {
          return NextResponse.json(
            {
              error:
                "Envio ao atelie permitido apenas a partir da Etapa 1 (Entrada) ou Retrabalho.",
            },
            { status: 409 },
          );
        }
        const tailorName = payload.tailorName?.trim() || order.tailorName;
        if (!tailorName) {
          return NextResponse.json(
            { error: "Informe o nome do atelie ou costureira de destino." },
            { status: 400 },
          );
        }

        updateData.status = "STAGE_2_SENT_TO_TAILOR";
        updateData.currentLocation = "TAILOR";
        updateData.sentToTailorAt = now;
        updateData.tailorName = tailorName;
        updateData.sentBy = { connect: { id: user.id } };
        updateData.qcStatus = "PENDING";
        if (payload.batchManifestId) {
          updateData.batchManifest = { connect: { id: payload.batchManifestId } };
        }
        break;
      }

      case "RETURN_FROM_TAILOR": {
        if (order.status !== "STAGE_2_SENT_TO_TAILOR") {
          return NextResponse.json(
            {
              error:
                "Retorno do atelie permitido apenas para OSs na Etapa 2 (Enviado ao Atelie).",
            },
            { status: 409 },
          );
        }

        updateData.status = "STAGE_3_RETURNED_FROM_TAILOR";
        updateData.currentLocation = "STORE";
        updateData.returnedFromTailorAt = now;
        updateData.via3SignedReturned = Boolean(payload.via3SignedReturned);
        updateData.tailorReturnNotes = payload.tailorReturnNotes ?? null;
        updateData.tailorServiceCost =
          payload.tailorServiceCost !== undefined
            ? payload.tailorServiceCost
            : order.tailorServiceCost;
        updateData.tailorConfirmedBy =
          payload.tailorConfirmedBy?.trim() || user.name;
        updateData.qcStatus = "PENDING";
        break;
      }

      case "QC_APPROVE": {
        if (
          order.status !== "STAGE_3_RETURNED_FROM_TAILOR" &&
          order.status !== "STAGE_4_QC"
        ) {
          return NextResponse.json(
            {
              error:
                "Controle de Qualidade permitido apenas apos o retorno do atelie (Etapa 3).",
            },
            { status: 409 },
          );
        }

        updateData.status = "STAGE_4_QC";
        updateData.currentLocation = "STORE";
        updateData.qcReceivedAt = order.qcReceivedAt ?? now;
        updateData.qcStatus = "APPROVED";
        updateData.qcCheckedBy = { connect: { id: user.id } };
        updateData.qcNotes = payload.qcNotes ?? order.qcNotes;
        break;
      }

      case "QC_REPROVE": {
        if (
          order.status !== "STAGE_3_RETURNED_FROM_TAILOR" &&
          order.status !== "STAGE_4_QC"
        ) {
          return NextResponse.json(
            {
              error:
                "Reprovacao no CQ permitida apenas apos retorno do atelie (Etapa 3).",
            },
            { status: 409 },
          );
        }
        if (!payload.qcNotes || payload.qcNotes.trim().length < 3) {
          return NextResponse.json(
            { error: "Informe o motivo da reprovacao no CQ para retrabalho." },
            { status: 400 },
          );
        }

        updateData.status = "REWORK";
        updateData.currentLocation = "STORE";
        updateData.qcReceivedAt = order.qcReceivedAt ?? now;
        updateData.qcStatus = "REPROVED";
        updateData.qcCheckedBy = { connect: { id: user.id } };
        updateData.qcNotes = payload.qcNotes.trim();
        updateData.reworkCount = { increment: 1 };
        break;
      }

      case "DELIVER": {
        if (order.status !== "STAGE_4_QC" || order.qcStatus !== "APPROVED") {
          return NextResponse.json(
            {
              error:
                "A entrega final exige que a OS esteja na Etapa 4 com Controle de Qualidade aprovado.",
            },
            { status: 422 },
          );
        }

        updateData.status = "STAGE_5_DELIVERED";
        updateData.currentLocation = "DELIVERED";
        updateData.deliveredAt = now;
        updateData.deliveredBy = { connect: { id: user.id } };
        updateData.receivedByName =
          payload.receivedByName?.trim() || order.customerName;
        break;
      }

      case "CANCEL": {
        if (
          order.status === "STAGE_5_DELIVERED" ||
          order.status === "CANCELLED"
        ) {
          return NextResponse.json(
            { error: "Nao e possivel cancelar uma OS ja entregue ou cancelada." },
            { status: 409 },
          );
        }
        if (
          !payload.cancellationReason ||
          payload.cancellationReason.trim().length < 5
        ) {
          return NextResponse.json(
            {
              error:
                "Informe uma justificativa com pelo menos 5 caracteres para cancelar a OS.",
            },
            { status: 400 },
          );
        }

        updateData.status = "CANCELLED";
        updateData.cancellationReason = payload.cancellationReason.trim();
        break;
      }
    }

    const updatedOrder = await prisma.$transaction(async (tx) => {
      const updated = await tx.serviceOrder.update({
        where: { id: order.id },
        data: updateData,
        include: ORDER_FULL_INCLUDE,
      });

      await createAuditLog(tx, {
        entityType: "SERVICE_ORDER",
        entityId: order.id,
        action: `ORDER_TRANSITION_${payload.action}`,
        actorId: user.id,
        previousState: {
          status: order.status,
          currentLocation: order.currentLocation,
          qcStatus: order.qcStatus,
          via3SignedReturned: order.via3SignedReturned,
          reworkCount: order.reworkCount,
        },
        newState: {
          status: updated.status,
          currentLocation: updated.currentLocation,
          qcStatus: updated.qcStatus,
          via3SignedReturned: updated.via3SignedReturned,
          reworkCount: updated.reworkCount,
        },
        metadata: payload,
      });

      return updated;
    });

    return NextResponse.json({ order: updatedOrder });
  } catch (error) {
    console.error("Erro em POST /api/tailoring/orders/[id]/transition:", error);
    return NextResponse.json(
      { error: "Erro interno ao transicionar etapa da OS." },
      { status: 500 },
    );
  }
}
