import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/modules/core/auth";
import { canViewKpis } from "@/modules/core/rbac";
import {
  calculateTailoringKpis,
  isOrderAuditPending,
  isOrderOverdue,
  isOrderPaymentBlocked,
} from "@/modules/tailoring/kpis";

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Nao autenticado." }, { status: 401 });
    }

    if (!canViewKpis(user.role)) {
      return NextResponse.json(
        { error: "Permissao negada para visualizar indicadores." },
        { status: 403 },
      );
    }

    const orders = await prisma.serviceOrder.findMany({
      include: {
        seller: { select: { id: true, name: true, role: true } },
      },
      orderBy: { expectedReturnAt: "asc" },
    });

    const now = new Date();
    const kpis = calculateTailoringKpis(orders, now);

    const exceptions = {
      overdue: orders.filter((order) => isOrderOverdue(order, now)),
      rework: orders.filter((order) => order.status === "REWORK"),
      pendingAudit: orders.filter((order) => isOrderAuditPending(order)),
      blockedPayment: orders.filter((order) => isOrderPaymentBlocked(order)),
    };

    return NextResponse.json({ kpis, exceptions });
  } catch (error) {
    console.error("Erro em GET /api/tailoring/kpis:", error);
    return NextResponse.json(
      { error: "Erro ao calcular KPIs de Alfaiataria." },
      { status: 500 },
    );
  }
}
