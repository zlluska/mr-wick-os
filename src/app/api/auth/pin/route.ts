import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  MAX_PIN_ATTEMPTS,
  PIN_LOCK_MINUTES,
  setSessionCookie,
  signSessionToken,
  verifySecret,
} from "@/modules/core/auth";
import { createAuditLog } from "@/modules/core/audit";

const pinLoginSchema = z.object({
  userId: z.string().trim().min(1, "Selecione um colaborador."),
  pin: z
    .string()
    .trim()
    .regex(/^\d{4,6}$/, "O PIN deve conter entre 4 e 6 digitos numericos."),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = pinLoginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Dados invalidos." },
        { status: 400 },
      );
    }

    const { userId, pin } = parsed.data;
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        department: { select: { name: true } },
        unit: { select: { name: true } },
      },
    });

    if (!user || !user.isActive) {
      return NextResponse.json(
        { error: "Colaborador nao encontrado ou inativo." },
        { status: 404 },
      );
    }

    const now = new Date();
    if (user.lockedUntil && user.lockedUntil > now) {
      const remainingSeconds = Math.ceil(
        (user.lockedUntil.getTime() - now.getTime()) / 1000,
      );
      return NextResponse.json(
        {
          error: `Acesso bloqueado por excesso de tentativas. Aguarde ${remainingSeconds}s.`,
          lockedUntil: user.lockedUntil,
        },
        { status: 429 },
      );
    }

    const validPin = await verifySecret(pin, user.pinHash);
    if (!validPin) {
      const nextAttempts = user.failedPinAttempts + 1;
      const shouldLock = nextAttempts >= MAX_PIN_ATTEMPTS;
      const lockedUntil = shouldLock
        ? new Date(now.getTime() + PIN_LOCK_MINUTES * 60 * 1000)
        : null;

      await prisma.user.update({
        where: { id: user.id },
        data: {
          failedPinAttempts: nextAttempts,
          lockedUntil,
        },
      });

      await createAuditLog(prisma, {
        entityType: "USER",
        entityId: user.id,
        action: shouldLock ? "AUTH_PIN_LOCKED" : "AUTH_PIN_FAILED",
        actorId: user.id,
        metadata: { failedPinAttempts: nextAttempts },
      });

      if (shouldLock) {
        return NextResponse.json(
          {
            error: `PIN invalido. Colaborador bloqueado por ${PIN_LOCK_MINUTES} minutos apos ${MAX_PIN_ATTEMPTS} tentativas.`,
            lockedUntil,
          },
          { status: 429 },
        );
      }

      return NextResponse.json(
        {
          error: `PIN invalido. Tentativa ${nextAttempts} de ${MAX_PIN_ATTEMPTS}.`,
        },
        { status: 401 },
      );
    }

    await prisma.user.update({
      where: { id: user.id },
      data: {
        failedPinAttempts: 0,
        lockedUntil: null,
      },
    });

    const token = signSessionToken({ userId: user.id, role: user.role });
    await setSessionCookie(token);

    await createAuditLog(prisma, {
      entityType: "USER",
      entityId: user.id,
      action: "AUTH_PIN_LOGIN",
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
    console.error("Erro em POST /api/auth/pin:", error);
    return NextResponse.json(
      { error: "Erro interno ao autenticar por PIN." },
      { status: 500 },
    );
  }
}
