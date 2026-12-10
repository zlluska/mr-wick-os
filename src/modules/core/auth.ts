import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import type { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export const SESSION_COOKIE_NAME = "mrwick_session";
export const MAX_PIN_ATTEMPTS = 5;
export const PIN_LOCK_MINUTES = 5;
export const SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 horas

export interface SessionTokenPayload {
  userId: string;
  role: Role;
  exp: number;
}

export interface SessionUser {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  role: Role;
  departmentId: string;
  departmentName: string;
  unitId: string;
  unitName: string;
}

function getAuthSecret(): string {
  const configured = process.env.AUTH_SECRET?.trim();
  if (configured && configured.length >= 16) {
    return configured;
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "AUTH_SECRET nao configurado para ambiente de producao.",
    );
  }

  return "mr-wick-os-dev-fallback-secret-2026";
}

export async function hashSecret(plainText: string): Promise<string> {
  return bcrypt.hash(plainText, 10);
}

export async function verifySecret(
  plainText: string,
  hash: string,
): Promise<boolean> {
  return bcrypt.compare(plainText, hash);
}

function toBase64Url(input: string | Buffer): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function fromBase64Url(input: string): Buffer {
  const padded = input.replace(/-/g, "+").replace(/_/g, "/");
  const padLength = (4 - (padded.length % 4)) % 4;
  return Buffer.from(padded + "=".repeat(padLength), "base64");
}

export function signSessionToken(
  payload: Omit<SessionTokenPayload, "exp">,
  ttlSeconds = SESSION_TTL_SECONDS,
): string {
  const fullPayload: SessionTokenPayload = {
    userId: payload.userId,
    role: payload.role,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };

  const encodedPayload = toBase64Url(JSON.stringify(fullPayload));
  const signature = createHmac("sha256", getAuthSecret())
    .update(encodedPayload)
    .digest();

  return `${encodedPayload}.${toBase64Url(signature)}`;
}

export function verifySessionToken(token: string): SessionTokenPayload | null {
  if (!token || !token.includes(".")) {
    return null;
  }

  const parts = token.split(".");
  if (parts.length !== 2) {
    return null;
  }

  const [encodedPayload, encodedSig] = parts;
  if (!encodedPayload || !encodedSig) {
    return null;
  }

  const expectedSig = createHmac("sha256", getAuthSecret())
    .update(encodedPayload)
    .digest();
  const actualSig = fromBase64Url(encodedSig);

  if (expectedSig.length !== actualSig.length) {
    return null;
  }

  if (!timingSafeEqual(expectedSig, actualSig)) {
    return null;
  }

  try {
    const decoded = JSON.parse(
      fromBase64Url(encodedPayload).toString("utf8"),
    ) as SessionTokenPayload;

    if (!decoded.userId || !decoded.role || !decoded.exp) {
      return null;
    }

    if (decoded.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }

    return decoded;
  } catch {
    return null;
  }
}

export async function setSessionCookie(token: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) {
    return null;
  }

  const payload = verifySessionToken(token);
  if (!payload) {
    return null;
  }

  const user = await prisma.user.findUnique({
    where: { id: payload.userId },
    include: {
      department: { select: { name: true } },
      unit: { select: { name: true } },
    },
  });

  if (!user || !user.isActive) {
    return null;
  }

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    departmentId: user.departmentId,
    departmentName: user.department.name,
    unitId: user.unitId,
    unitName: user.unit.name,
  };
}
