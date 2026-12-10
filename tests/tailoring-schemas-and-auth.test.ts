import { describe, expect, it } from "vitest";
import { signSessionToken, verifySessionToken } from "@/modules/core/auth";
import {
  createManifestSchema,
  createServiceOrderSchema,
  dailyAuditSchema,
} from "@/modules/tailoring/schemas";

describe("Schemas Zod de Alfaiataria e Sessao HMAC", () => {
  describe("createServiceOrderSchema", () => {
    const basePayload = {
      customerName: "Roberto Vasconcelos",
      customerPhone: "(87) 99988-1122",
      sellerId: "seller-01",
      purchasedAt: "2026-06-10T14:00:00.000Z",
      expectedReturnAt: "2026-06-15T18:00:00.000Z",
    };

    it("aceita entre 1 e 10 itens com medidas tradicionais opcionais", () => {
      const items = Array.from({ length: 10 }, (_, index) => ({
        itemNumber: index + 1,
        quantity: 1,
        garmentDescription: `Calca social linho #${index + 1}`,
        adjustmentRequested: "Barra normal 102 cm",
      }));

      const parsed = createServiceOrderSchema.safeParse({
        ...basePayload,
        shirtSleeveCm: 64.5,
        pantsHemType: "ITALIANA",
        pantsWaistAction: "APERTAR",
        items,
      });

      expect(parsed.success).toBe(true);
    });

    it("rejeita OS sem itens ou com mais de 10 itens", () => {
      const emptyResult = createServiceOrderSchema.safeParse({
        ...basePayload,
        items: [],
      });
      expect(emptyResult.success).toBe(false);

      const elevenItems = Array.from({ length: 11 }, (_, index) => ({
        itemNumber: index + 1,
        quantity: 1,
        garmentDescription: `Peca #${index + 1}`,
        adjustmentRequested: "Ajuste padrao",
      }));

      const overLimitResult = createServiceOrderSchema.safeParse({
        ...basePayload,
        items: elevenItems,
      });
      expect(overLimitResult.success).toBe(false);
    });
  });

  describe("dailyAuditSchema e createManifestSchema", () => {
    it("valida status permitidos da Auditoria 08h00", () => {
      expect(dailyAuditSchema.safeParse({ status: "OK" }).success).toBe(true);
      expect(
        dailyAuditSchema.safeParse({ status: "ISSUE", notes: "Falta foto" }).success,
      ).toBe(true);
      expect(dailyAuditSchema.safeParse({ status: "INVALID" }).success).toBe(false);
    });

    it("exige ao menos 1 OS para criar romaneio", () => {
      expect(
        createManifestSchema.safeParse({
          tailorName: "Atelie Central",
          orderIds: [],
        }).success,
      ).toBe(false);

      expect(
        createManifestSchema.safeParse({
          tailorName: "Atelie Central",
          orderIds: ["os-1", "os-2"],
        }).success,
      ).toBe(true);
    });
  });

  describe("Tokens de sessao HMAC", () => {
    it("assina e valida token de sessao valido e rejeita token adulterado ou expirado", () => {
      const token = signSessionToken({ userId: "user-123", role: "DIRECTOR" }, 3600);
      const decoded = verifySessionToken(token);

      expect(decoded).not.toBeNull();
      expect(decoded?.userId).toBe("user-123");
      expect(decoded?.role).toBe("DIRECTOR");

      const tampered = `${token.slice(0, -4)}aaaa`;
      expect(verifySessionToken(tampered)).toBeNull();

      const expired = signSessionToken({ userId: "user-123", role: "DIRECTOR" }, -10);
      expect(verifySessionToken(expired)).toBeNull();
    });
  });
});
