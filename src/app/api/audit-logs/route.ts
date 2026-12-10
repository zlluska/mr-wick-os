import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/modules/core/auth";
import { canViewAuditLogs } from "@/modules/core/rbac";

export async function GET(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Nao autenticado." }, { status: 401 });
    }

    if (!canViewAuditLogs(user.role)) {
      return NextResponse.json(
        { error: "Acesso restrito a Diretoria e Financeiro." },
        { status: 403 },
      );
    }

    const { searchParams } = new URL(request.url);
    const entityId = searchParams.get("entityId")?.trim();
    const entityType = searchParams.get("entityType")?.trim();
    const rawLimit = Number.parseInt(searchParams.get("limit") ?? "50", 10);
    const limit = Number.isFinite(rawLimit)
      ? Math.min(Math.max(1, rawLimit), 200)
      : 50;

    const where: Prisma.AuditLogWhereInput = {};
    if (entityId) {
      where.entityId = entityId;
    }
    if (entityType) {
      where.entityType = entityType;
    }

    const auditLogs = await prisma.auditLog.findMany({
      where,
      include: {
        actor: { select: { id: true, name: true, role: true } },
      },
      orderBy: { createdAt: "desc" },
      take: limit,
    });

    return NextResponse.json({ auditLogs });
  } catch (error) {
    console.error("Erro em GET /api/audit-logs:", error);
    return NextResponse.json(
      { error: "Erro ao consultar trilha de auditoria." },
      { status: 500 },
    );
  }
}
