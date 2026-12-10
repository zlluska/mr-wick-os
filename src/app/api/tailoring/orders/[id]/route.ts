import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/modules/core/auth";
import { canDeleteServiceOrder, canEditServiceOrder } from "@/modules/core/rbac";
import { createAuditLog } from "@/modules/core/audit";
import { updateServiceOrderSchema } from "@/modules/tailoring/schemas";
import {
  findServiceOrderByIdOrCode,
  ORDER_FULL_INCLUDE,
} from "@/modules/tailoring/queries";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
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

    const auditLogs = await prisma.auditLog.findMany({
      where: {
        entityType: "SERVICE_ORDER",
        entityId: order.id,
      },
      include: {
        actor: { select: { id: true, name: true, role: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ order, auditLogs });
  } catch (error) {
    console.error("Erro em GET /api/tailoring/orders/[id]:", error);
    return NextResponse.json(
      { error: "Erro ao carregar Ordem de Servico." },
      { status: 500 },
    );
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Nao autenticado." }, { status: 401 });
    }

    if (!canEditServiceOrder(user.role)) {
      return NextResponse.json(
        { error: "Permissao negada para editar Ordem de Servico." },
        { status: 403 },
      );
    }

    const { id } = await context.params;
    const existing = await findServiceOrderByIdOrCode(id);
    if (!existing) {
      return NextResponse.json(
        { error: "Ordem de Servico nao encontrada." },
        { status: 404 },
      );
    }

    if (
      existing.status === "STAGE_5_DELIVERED" ||
      existing.status === "CANCELLED"
    ) {
      return NextResponse.json(
        { error: "Nao e possivel editar uma OS entregue ou cancelada." },
        { status: 409 },
      );
    }

    const body = await request.json();
    const parsed = updateServiceOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message ?? "Dados invalidos para edicao.",
          issues: parsed.error.issues,
        },
        { status: 400 },
      );
    }

    const data = parsed.data;
    if (data.items) {
      const itemNumbers = data.items.map((item) => item.itemNumber);
      if (new Set(itemNumbers).size !== itemNumbers.length) {
        return NextResponse.json(
          { error: "Numeros dos itens (1 a 10) nao podem se repetir." },
          { status: 400 },
        );
      }
    }

    const purchasedAt = data.purchasedAt ? new Date(data.purchasedAt) : undefined;
    const expectedReturnAt = data.expectedReturnAt
      ? new Date(data.expectedReturnAt)
      : undefined;

    if (
      (purchasedAt && Number.isNaN(purchasedAt.getTime())) ||
      (expectedReturnAt && Number.isNaN(expectedReturnAt.getTime()))
    ) {
      return NextResponse.json(
        { error: "Formato de data invalido." },
        { status: 400 },
      );
    }

    const updatedOrder = await prisma.$transaction(async (tx) => {
      if (data.items) {
        await tx.serviceOrderItem.deleteMany({
          where: { serviceOrderId: existing.id },
        });
      }

      const computedPieces = data.items
        ? data.items.reduce((acc, item) => acc + item.quantity, 0)
        : existing.totalPieces;

      const updated = await tx.serviceOrder.update({
        where: { id: existing.id },
        data: {
          customerName: data.customerName ?? existing.customerName,
          customerPhone: data.customerPhone ?? existing.customerPhone,
          sellerId: data.sellerId ?? existing.sellerId,
          sellerPhone:
            data.sellerPhone !== undefined ? data.sellerPhone : existing.sellerPhone,
          purchasedAt: purchasedAt ?? existing.purchasedAt,
          expectedReturnAt: expectedReturnAt ?? existing.expectedReturnAt,
          totalPieces: data.totalPieces ?? computedPieces,
          hasPriorImperfection:
            data.hasPriorImperfection !== undefined
              ? data.hasPriorImperfection
              : existing.hasPriorImperfection,
          generalNotes:
            data.generalNotes !== undefined
              ? data.generalNotes
              : existing.generalNotes,
          customerConfirmedEntry:
            data.customerConfirmedEntry !== undefined
              ? data.customerConfirmedEntry
              : existing.customerConfirmedEntry,
          shirtItemRefs:
            data.shirtItemRefs !== undefined
              ? data.shirtItemRefs
              : existing.shirtItemRefs,
          shirtSleeveCm:
            data.shirtSleeveCm !== undefined
              ? data.shirtSleeveCm
              : existing.shirtSleeveCm,
          shirtCuffCm:
            data.shirtCuffCm !== undefined
              ? data.shirtCuffCm
              : existing.shirtCuffCm,
          shirtCollarCm:
            data.shirtCollarCm !== undefined
              ? data.shirtCollarCm
              : existing.shirtCollarCm,
          shirtWaistCm:
            data.shirtWaistCm !== undefined
              ? data.shirtWaistCm
              : existing.shirtWaistCm,
          shirtLengthCm:
            data.shirtLengthCm !== undefined
              ? data.shirtLengthCm
              : existing.shirtLengthCm,
          shirtShoulderNotes:
            data.shirtShoulderNotes !== undefined
              ? data.shirtShoulderNotes
              : existing.shirtShoulderNotes,
          pantsItemRefs:
            data.pantsItemRefs !== undefined
              ? data.pantsItemRefs
              : existing.pantsItemRefs,
          pantsLengthCm:
            data.pantsLengthCm !== undefined
              ? data.pantsLengthCm
              : existing.pantsLengthCm,
          pantsHemType:
            data.pantsHemType !== undefined
              ? data.pantsHemType
              : existing.pantsHemType,
          pantsLegOpeningCm:
            data.pantsLegOpeningCm !== undefined
              ? data.pantsLegOpeningCm
              : existing.pantsLegOpeningCm,
          pantsWaistCm:
            data.pantsWaistCm !== undefined
              ? data.pantsWaistCm
              : existing.pantsWaistCm,
          pantsWaistAction:
            data.pantsWaistAction !== undefined
              ? data.pantsWaistAction
              : existing.pantsWaistAction,
          items: data.items
            ? {
                create: data.items.map((item) => ({
                  itemNumber: item.itemNumber,
                  quantity: item.quantity,
                  garmentDescription: item.garmentDescription,
                  adjustmentRequested: item.adjustmentRequested,
                  priorImperfection: item.priorImperfection ?? null,
                })),
              }
            : undefined,
        },
        include: ORDER_FULL_INCLUDE,
      });

      await createAuditLog(tx, {
        entityType: "SERVICE_ORDER",
        entityId: existing.id,
        action: "ORDER_UPDATED",
        actorId: user.id,
        previousState: {
          customerName: existing.customerName,
          expectedReturnAt: existing.expectedReturnAt,
          totalPieces: existing.totalPieces,
          generalNotes: existing.generalNotes,
        },
        newState: {
          customerName: updated.customerName,
          expectedReturnAt: updated.expectedReturnAt,
          totalPieces: updated.totalPieces,
          generalNotes: updated.generalNotes,
        },
      });

      return updated;
    });

    return NextResponse.json({ order: updatedOrder });
  } catch (error) {
    console.error("Erro em PATCH /api/tailoring/orders/[id]:", error);
    return NextResponse.json(
      { error: "Erro ao atualizar Ordem de Servico." },
      { status: 500 },
    );
  }
}

export async function DELETE() {
  canDeleteServiceOrder();
  return NextResponse.json(
    {
      error: "Operacao proibida: Ordens de Servico nao podem ser excluidas.",
    },
    { status: 403 },
  );
}
