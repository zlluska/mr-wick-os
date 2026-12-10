import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/modules/core/auth";
import { canEditServiceOrder } from "@/modules/core/rbac";
import { createAuditLog } from "@/modules/core/audit";
import {
  StorageValidationError,
  uploadTailoringPhoto,
} from "@/lib/storage";
import { findServiceOrderByIdOrCode } from "@/modules/tailoring/queries";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(request: Request, context: RouteContext) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Nao autenticado." }, { status: 401 });
    }

    if (!canEditServiceOrder(user.role)) {
      return NextResponse.json(
        { error: "Permissao negada para anexar fotos." },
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

    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Arquivo de foto obrigatorio no campo 'file'." },
        { status: 400 },
      );
    }

    const rawItemNumber = formData.get("itemNumber");
    let itemNumber: number | null = null;
    if (rawItemNumber !== null && String(rawItemNumber).trim() !== "") {
      const parsedItem = Number.parseInt(String(rawItemNumber), 10);
      if (Number.isNaN(parsedItem) || parsedItem < 1 || parsedItem > 10) {
        return NextResponse.json(
          { error: "itemNumber deve estar entre 1 e 10." },
          { status: 400 },
        );
      }
      itemNumber = parsedItem;
    }

    const rawCaption = formData.get("caption");
    const caption =
      typeof rawCaption === "string" && rawCaption.trim() !== ""
        ? rawCaption.trim()
        : null;

    const uploadResult = await uploadTailoringPhoto(file, order.code);

    const photo = await prisma.$transaction(async (tx) => {
      const created = await tx.serviceOrderPhoto.create({
        data: {
          serviceOrderId: order.id,
          itemNumber,
          url: uploadResult.url,
          caption,
          uploadedById: user.id,
        },
        include: {
          uploadedBy: { select: { id: true, name: true, role: true } },
        },
      });

      if (!order.hasPriorImperfection) {
        await tx.serviceOrder.update({
          where: { id: order.id },
          data: { hasPriorImperfection: true },
        });
      }

      await createAuditLog(tx, {
        entityType: "SERVICE_ORDER",
        entityId: order.id,
        action: "ORDER_PHOTO_UPLOADED",
        actorId: user.id,
        newState: {
          photoId: created.id,
          itemNumber,
          url: uploadResult.url,
          provider: uploadResult.provider,
        },
      });

      return created;
    });

    return NextResponse.json({ photo }, { status: 201 });
  } catch (error) {
    if (error instanceof StorageValidationError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode },
      );
    }
    console.error("Erro em POST /api/tailoring/orders/[id]/photos:", error);
    return NextResponse.json(
      { error: "Erro interno ao enviar foto da OS." },
      { status: 500 },
    );
  }
}
