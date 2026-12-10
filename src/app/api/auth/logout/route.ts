import { NextResponse } from "next/server";
import { clearSessionCookie, getSessionUser } from "@/modules/core/auth";
import { createAuditLog } from "@/modules/core/audit";
import { prisma } from "@/lib/prisma";

export async function POST() {
  try {
    const user = await getSessionUser();
    if (user) {
      await createAuditLog(prisma, {
        entityType: "USER",
        entityId: user.id,
        action: "AUTH_LOGOUT",
        actorId: user.id,
      }).catch(() => undefined);
    }

    await clearSessionCookie();
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Erro em POST /api/auth/logout:", error);
    await clearSessionCookie().catch(() => undefined);
    return NextResponse.json({ ok: true });
  }
}
