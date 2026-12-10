import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  setSessionCookie,
  signSessionToken,
  verifySecret,
} from "@/modules/core/auth";
import { createAuditLog } from "@/modules/core/audit";

const emailLoginSchema = z.object({
  email: z.string().trim().email("Informe um e-mail valido."),
  password: z.string().min(4, "Informe a senha."),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = emailLoginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Dados invalidos." },
        { status: 400 },
      );
    }

    const email = parsed.data.email.toLowerCase();
    const user = await prisma.user.findUnique({
      where: { email },
      include: {
        department: { select: { name: true } },
        unit: { select: { name: true } },
      },
    });

    if (!user || !user.isActive || !user.passwordHash) {
      return NextResponse.json(
        { error: "E-mail ou senha invalidos." },
        { status: 401 },
      );
    }

    const validPassword = await verifySecret(
      parsed.data.password,
      user.passwordHash,
    );
    if (!validPassword) {
      await createAuditLog(prisma, {
        entityType: "USER",
        entityId: user.id,
        action: "AUTH_PASSWORD_FAILED",
        actorId: user.id,
      });

      return NextResponse.json(
        { error: "E-mail ou senha invalidos." },
        { status: 401 },
      );
    }

    const token = signSessionToken({ userId: user.id, role: user.role });
    await setSessionCookie(token);

    await createAuditLog(prisma, {
      entityType: "USER",
      entityId: user.id,
      action: "AUTH_PASSWORD_LOGIN",
      actorId: user.id,
      metadata: { role: user.role },
    });

    return NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        role: user.role,
        departmentName: user.department.name,
        unitName: user.unit.name,
      },
    });
  } catch (error) {
    console.error("Erro em POST /api/auth/login:", error);
    return NextResponse.json(
      { error: "Erro interno ao autenticar por e-mail e senha." },
      { status: 500 },
    );
  }
}
