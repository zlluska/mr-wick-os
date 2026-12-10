import { describe, expect, it } from "vitest";
import {
  buildWhatsAppUrl,
  extractSequentialNumber,
  formatManifestCode,
  formatOrderCode,
  normalizeBrazilianPhone,
} from "@/modules/tailoring/utils";

describe("Utilitarios de Alfaiataria do MR. WICK OS", () => {
  describe("Formatacao de codigos de OS e Romaneio", () => {
    it("formata codigos sequenciais de OS com 4 digitos", () => {
      expect(formatOrderCode(1)).toBe("OS-0001");
      expect(formatOrderCode(42)).toBe("OS-0042");
      expect(formatOrderCode(1234)).toBe("OS-1234");
      expect(formatOrderCode(10500)).toBe("OS-10500");
    });

    it("protege contra valores invalidos ou menores que 1 em formatOrderCode", () => {
      expect(formatOrderCode(0)).toBe("OS-0001");
      expect(formatOrderCode(-5)).toBe("OS-0001");
      expect(formatOrderCode(Number.NaN)).toBe("OS-0001");
    });

    it("formata codigos sequenciais de Romaneio com prefixo ROM-", () => {
      expect(formatManifestCode(1)).toBe("ROM-0001");
      expect(formatManifestCode(19)).toBe("ROM-0019");
    });

    it("extrai corretamente numero sequencial de codigos", () => {
      expect(extractSequentialNumber("OS-0001", "OS")).toBe(1);
      expect(extractSequentialNumber("os-0048", "OS")).toBe(48);
      expect(extractSequentialNumber("ROM-0012", "ROM")).toBe(12);
      expect(extractSequentialNumber("INVALIDO", "OS")).toBe(0);
    });
  });

  describe("Normalizacao de telefone brasileiro e URL de WhatsApp", () => {
    it("normaliza telefone com mascara preservando DDD e prefixo 55", () => {
      expect(normalizeBrazilianPhone("(87) 99999-1234")).toBe("5587999991234");
      expect(normalizeBrazilianPhone("87 98888-7777")).toBe("5587988887777");
      expect(normalizeBrazilianPhone("087999991234")).toBe("5587999991234");
    });

    it("nao duplica prefixo 55 quando telefone ja esta em formato internacional", () => {
      expect(normalizeBrazilianPhone("+55 (87) 99999-1234")).toBe("5587999991234");
      expect(normalizeBrazilianPhone("5587999991234")).toBe("5587999991234");
      expect(normalizeBrazilianPhone("558737611234")).toBe("558737611234");
    });

    it("gera URL wa.me/55... preservando DDD e mensagem padronizada codificada", () => {
      const url = buildWhatsAppUrl("(87) 99123-4567", {
        customerName: "Henrique Almeida",
        code: "OS-0007",
        totalPieces: 3,
        storeAddress: "Rua Dr. Jose Mariano, 651, Santo Antonio, Garanhuns/PE",
      });

      expect(url.startsWith("https://wa.me/5587991234567?text=")).toBe(true);

      const queryText = decodeURIComponent(url.split("?text=")[1] ?? "");
      expect(queryText).toContain("Henrique Almeida");
      expect(queryText).toContain("Mr. WICK");
      expect(queryText).toContain("OS-0007");
      expect(queryText).toContain("3 pecas");
      expect(queryText).toContain("Rua Dr. Jose Mariano, 651");
      expect(queryText).toContain("O classico resiste ao tempo.");
    });

    it("usa singular 'peca' quando totalPieces e igual a 1", () => {
      const url = buildWhatsAppUrl("87999990001", {
        customerName: "Carlos Silva",
        code: "OS-0001",
        totalPieces: 1,
      });

      const queryText = decodeURIComponent(url.split("?text=")[1] ?? "");
      expect(queryText).toContain("1 peca)");
      expect(queryText).not.toContain("1 pecas");
    });
  });
});
