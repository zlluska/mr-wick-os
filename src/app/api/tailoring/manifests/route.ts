import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/modules/core/auth";
import { hasRolePermission } from "@/modules/core/rbac";
import { createAuditLog } from "@/modules/core/audit";
import { createManifestSchema } from "@/modules/tailoring/schemas";
import {
  extractSequentialNumber,
  formatManifestCode,
} from "@/modules/tailoring/utils";

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Nao autenticado." }, { status: 401 });
    }

    const manifests = await prisma.batchManifest.findMany({
      include: {
        sentBy: { select: { id: true, name: true, role: true } },
        orders: {
          orderBy: { code: "asc" },
          include: {
            seller: { select: { id: true, name: true } },
            items: { orderBy: { itemNumber: "asc" } },
          },
        },
      },
      orderBy: { sentAt: "desc" },
    });

    return NextResponse.json({ manifests });
  } catch (error) {
    console.error("Erro em GET /api/tailoring/manifests:", error);
    return NextResponse.json(
      { error: "Erro ao listar romaneios." },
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

    if (!hasRolePermission(user.role, "SEND_TO_TAILOR")) {
      return NextResponse.json(
        { error: "Permissao negada para gerar romaneio de envio." },
        { status: 403 },
      );
    }

    const body = await request.json();
    const parsed = createManifestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Dados invalidos." },
        { status: 400 },
      );
    }

    const { tailorName, orderIds, notes } = parsed.data;
    const uniqueOrderIds = Array.from(new Set(orderIds));

    const orders = await prisma.serviceOrder.findMany({
      where: { id: { in: uniqueOrderIds } },
    });

    if (orders.length !== uniqueOrderIds.length) {
      return NextResponse.json(
        { error: "Uma ou mais OSs selecionadas nao foram encontradas." },
        { status: 404 },
      );
    }

    const ineligible = orders.filter(
      (o) => o.status !== "STAGE_1_ENTRY" && o.status !== "REWORK",
    );
    if (ineligible.length > 0) {
      return NextResponse.json(
        {
          error: `Apenas OSs na Etapa 1 ou Retrabalho podem entrar em romaneio. Inelegiveis: ${ineligible.map((o) => o.code).join(", ")}.`,
        },
        { status: 422 },
      );
    }

    const now = new Date();
    const manifest = await prisma.$transaction(async (tx) => {
      const existingManifests = await tx.batchManifest.findMany({
        select: { code: true },
      });
      const maxNumber = existingManifests.reduce((max, row) => {
        const num = extractSequentialNumber(row.code, "ROM");
        return num > max ? num : max;
      }, 0);
      const nextCode = formatManifestCode(maxNumber + 1);

      const createdManifest = await tx.batchManifest.create({
        data: {
          code: nextCode,
          tailorName,
          sentAt: now,
          sentById: user.id,
          notes: notes ?? null,
        },
      });

      for (const order of orders) {
        await tx.serviceOrder.update({
          where: { id: order.id },
          data: {
            status: "STAGE_2_SENT_TO_TAILOR",
            currentLocation: "TAILOR",
            sentToTailorAt: now,
            tailorName,
            sentById: user.id,
            batchManifestId: createdManifest.id,
            qcStatus: "PENDING",
          },
        });

        await createAuditLog(tx, {
          entityType: "SERVICE_ORDER",
          entityId: order.id,
          action: "ORDER_TRANSITION_SEND_TO_TAILOR",
          actorId: user.id,
          previousState: {
            status: order.status,
            currentLocation: order.currentLocation,
          },
          newState: {
            status: "STAGE_2_SENT_TO_TAILOR",
            currentLocation: "TAILOR",
            batchManifestCode: nextCode,
            tailorName,
          },
          metadata: { manifestId: createdManifest.id },
        });
      }

      await createAuditLog(tx, {
        entityType: "BATCH_MANIFEST",
        entityId: createdManifest.id,
        action: "MANIFEST_CREATED",
        actorId: user.id,
        newState: {
          code: nextCode,
          tailorName,
          orderCodes: orders.map((o) => o.code),
        },
      });

      return tx.batchManifest.findUniqueOrThrow({
        where: { id: createdManifest.id },
        include: {
          sentBy: { select: { id: true, name: true, role: true } },
          orders: {
            orderBy: { code: "asc" },
            include: {
              seller: { select: { id: true, name: true } },
              items: { orderBy: { itemNumber: "asc" } },
            },
          },
        },
      });
    });

    return NextResponse.json({ manifest }, { status: 201 });
  } catch (error) {
    console.error("Erro em POST /api/tailoring/manifests:", error);
    return NextResponse.json(
      { error: "Erro interno ao gerar romaneio." },
      { status: 500 },
    );
  }
}
