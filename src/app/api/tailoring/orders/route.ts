import { NextResponse } from "next/server";
import type { OrderStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/modules/core/auth";
import { canCreateServiceOrder, canDeleteServiceOrder } from "@/modules/core/rbac";
import { createAuditLog } from "@/modules/core/audit";
import { createServiceOrderSchema } from "@/modules/tailoring/schemas";
import { ORDER_FULL_INCLUDE } from "@/modules/tailoring/queries";
import { extractSequentialNumber, formatOrderCode } from "@/modules/tailoring/utils";
import {
  isOrderAuditPending,
  isOrderOverdue,
  isOrderPaymentBlocked,
} from "@/modules/tailoring/kpis";

const VALID_STATUSES = new Set<string>([
  "STAGE_1_ENTRY",
  "STAGE_2_SENT_TO_TAILOR",
  "STAGE_3_RETURNED_FROM_TAILOR",
  "STAGE_4_QC",
  "STAGE_5_DELIVERED",
  "REWORK",
  "CANCELLED",
]);

export async function GET(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Nao autenticado." }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const statusParam = searchParams.get("status")?.trim() ?? "";
    const search = searchParams.get("search")?.trim() ?? "";
    const auditPending = searchParams.get("auditPending") === "true";
    const paymentBlocked = searchParams.get("paymentBlocked") === "true";
    const overdue = searchParams.get("overdue") === "true";

    const where: Prisma.ServiceOrderWhereInput = {};

    if (statusParam && statusParam !== "ALL" && VALID_STATUSES.has(statusParam)) {
      where.status = statusParam as OrderStatus;
    }

    if (search) {
      where.OR = [
        { code: { contains: search, mode: "insensitive" } },
        { customerName: { contains: search, mode: "insensitive" } },
        { customerPhone: { contains: search, mode: "insensitive" } },
        { seller: { name: { contains: search, mode: "insensitive" } } },
      ];
    }

    const rawOrders = await prisma.serviceOrder.findMany({
      where,
      include: ORDER_FULL_INCLUDE,
      orderBy: { createdAt: "desc" },
    });

    const now = new Date();
    const filteredOrders = rawOrders.filter((order) => {
      if (auditPending && !isOrderAuditPending(order)) {
        return false;
      }
      if (paymentBlocked && !isOrderPaymentBlocked(order)) {
        return false;
      }
      if (overdue && !isOrderOverdue(order, now)) {
        return false;
      }
      return true;
    });

    return NextResponse.json({ orders: filteredOrders });
  } catch (error) {
    console.error("Erro em GET /api/tailoring/orders:", error);
    return NextResponse.json(
      { error: "Erro ao listar Ordens de Servico." },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Nao autenticado." }, { status: 401 });
    }

    if (!canCreateServiceOrder(user.role)) {
      return NextResponse.json(
        { error: "Permissao negada para abrir Ordem de Servico." },
        { status: 403 },
      );
    }

    const body = await request.json();
    const parsed = createServiceOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message ?? "Dados invalidos para OS.",
          issues: parsed.error.issues,
        },
        { status: 400 },
      );
    }

    const data = parsed.data;
    const purchasedAt = new Date(data.purchasedAt);
    const expectedReturnAt = new Date(data.expectedReturnAt);

    if (Number.isNaN(purchasedAt.getTime()) || Number.isNaN(expectedReturnAt.getTime())) {
      return NextResponse.json(
        { error: "Datas de compra ou retorno previsto invalidas." },
        { status: 400 },
      );
    }

    const itemNumbers = data.items.map((item) => item.itemNumber);
    if (new Set(itemNumbers).size !== itemNumbers.length) {
      return NextResponse.json(
        { error: "Numeros dos itens (1 a 10) nao podem se repetir na mesma OS." },
        { status: 400 },
      );
    }

    const seller = await prisma.user.findUnique({
      where: { id: data.sellerId },
      select: { id: true, phone: true, isActive: true },
    });

    if (!seller || !seller.isActive) {
      return NextResponse.json(
        { error: "Vendedor informado nao encontrado ou inativo." },
        { status: 400 },
      );
    }

    const computedPieces = data.items.reduce((acc, item) => acc + item.quantity, 0);
    const totalPieces = data.totalPieces ?? computedPieces;

    const order = await prisma.$transaction(async (tx) => {
      const existingCodes = await tx.serviceOrder.findMany({
        select: { code: true },
      });
      const maxNumber = existingCodes.reduce((max, row) => {
        const num = extractSequentialNumber(row.code, "OS");
        return num > max ? num : max;
      }, 0);
      const nextCode = formatOrderCode(maxNumber + 1);

      const created = await tx.serviceOrder.create({
        data: {
          code: nextCode,
          unitId: user.unitId,
          customerName: data.customerName,
          customerPhone: data.customerPhone,
          sellerId: seller.id,
          sellerPhone: data.sellerPhone ?? seller.phone,
          purchasedAt,
          expectedReturnAt,
          totalPieces,
          hasPriorImperfection:
            data.hasPriorImperfection ||
            data.items.some((item) => Boolean(item.priorImperfection)),
          generalNotes: data.generalNotes ?? null,
          status: "STAGE_1_ENTRY",
          currentLocation: "STORE",
          shirtItemRefs: data.shirtItemRefs ?? null,
          shirtSleeveCm: data.shirtSleeveCm ?? null,
          shirtCuffCm: data.shirtCuffCm ?? null,
          shirtCollarCm: data.shirtCollarCm ?? null,
          shirtWaistCm: data.shirtWaistCm ?? null,
          shirtLengthCm: data.shirtLengthCm ?? null,
          shirtShoulderNotes: data.shirtShoulderNotes ?? null,
          pantsItemRefs: data.pantsItemRefs ?? null,
          pantsLengthCm: data.pantsLengthCm ?? null,
          pantsHemType: data.pantsHemType ?? null,
          pantsLegOpeningCm: data.pantsLegOpeningCm ?? null,
          pantsWaistCm: data.pantsWaistCm ?? null,
          pantsWaistAction: data.pantsWaistAction ?? null,
          sellerConfirmedById: user.id,
          customerConfirmedEntry: data.customerConfirmedEntry,
          items: {
            create: data.items.map((item) => ({
              itemNumber: item.itemNumber,
              quantity: item.quantity,
              garmentDescription: item.garmentDescription,
              adjustmentRequested: item.adjustmentRequested,
              priorImperfection: item.priorImperfection ?? null,
            })),
          },
        },
        include: ORDER_FULL_INCLUDE,
      });

      await createAuditLog(tx, {
        entityType: "SERVICE_ORDER",
        entityId: created.id,
        action: "ORDER_CREATED",
        actorId: user.id,
        newState: {
          code: created.code,
          status: created.status,
          customerName: created.customerName,
          totalPieces: created.totalPieces,
          sellerId: created.sellerId,
        },
        metadata: {
          itemsCount: created.items.length,
        },
      });

      return created;
    });

    return NextResponse.json({ order }, { status: 201 });
  } catch (error) {
    console.error("Erro em POST /api/tailoring/orders:", error);
    return NextResponse.json(
      { error: "Erro interno ao criar Ordem de Servico." },
      { status: 500 },
    );
  }
}

export async function DELETE() {
  canDeleteServiceOrder();
  return NextResponse.json(
    {
      error:
        "Proibido deletar OS. Utilize cancelamento auditado com justificativa.",
    },
    { status: 403 },
  );
}
