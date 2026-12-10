import { describe, expect, it } from "vitest";
import {
  canCancelServiceOrder,
  canCreateServiceOrder,
  canDeleteServiceOrder,
  canEditServiceOrder,
  canPerformDailyAudit,
  canReleaseFinancePayment,
  canViewAuditLogs,
  hasRolePermission,
} from "@/modules/core/rbac";

describe("RBAC e Travas de Auditoria do MR. WICK OS", () => {
  describe("Proibicao absoluta de exclusao de OS", () => {
    const allRoles = [
      "DIRECTOR",
      "FINANCE",
      "AUDITOR_SALES",
      "SALES",
      "ONLINE_CRM",
      "TAILOR",
      "OPERATIONS",
    ];

    it("deve sempre retornar false em canDeleteServiceOrder para qualquer perfil", () => {
      expect(canDeleteServiceOrder()).toBe(false);
      for (const role of allRoles) {
        expect(canDeleteServiceOrder({ role })).toBe(false);
      }
    });

    it("nao deve conceder permissao de delete na matriz de acoes, mantendo apenas cancelamento controlado", () => {
      expect(canCancelServiceOrder("DIRECTOR")).toBe(true);
      expect(canCancelServiceOrder("AUDITOR_SALES")).toBe(true);
      expect(canCancelServiceOrder("OPERATIONS")).toBe(true);
      expect(canCancelServiceOrder("SALES")).toBe(false);
      expect(canCancelServiceOrder("TAILOR")).toBe(false);
      expect(canCancelServiceOrder("FINANCE")).toBe(false);
    });
  });

  describe("Matriz geral de permissoes por perfil", () => {
    it("permite criacao e edicao para equipe comercial, auditora, operacoes e diretoria", () => {
      expect(canCreateServiceOrder("SALES")).toBe(true);
      expect(canCreateServiceOrder("AUDITOR_SALES")).toBe(true);
      expect(canCreateServiceOrder("ONLINE_CRM")).toBe(true);
      expect(canCreateServiceOrder("OPERATIONS")).toBe(true);
      expect(canCreateServiceOrder("DIRECTOR")).toBe(true);
      expect(canCreateServiceOrder("FINANCE")).toBe(false);
      expect(canCreateServiceOrder("TAILOR")).toBe(false);

      expect(canEditServiceOrder("SALES")).toBe(true);
      expect(canEditServiceOrder("TAILOR")).toBe(false);
    });

    it("restringe visualizacao de logs de auditoria a DIRECTOR e FINANCE", () => {
      expect(canViewAuditLogs("DIRECTOR")).toBe(true);
      expect(canViewAuditLogs("FINANCE")).toBe(true);
      expect(canViewAuditLogs("AUDITOR_SALES")).toBe(false);
      expect(canViewAuditLogs("SALES")).toBe(false);
      expect(canViewAuditLogs("TAILOR")).toBe(false);
    });

    it("retorna false para perfil desconhecido", () => {
      expect(hasRolePermission("UNKNOWN_ROLE", "CREATE_ORDER")).toBe(false);
    });
  });

  describe("Trava anti-autoauditoria na Auditoria 08h00", () => {
    it("bloqueia AUDITOR_SALES quando actor.id e igual ao sellerId da OS", () => {
      const result = canPerformDailyAudit(
        { id: "user-auditora-a", role: "AUDITOR_SALES" },
        { sellerId: "user-auditora-a" },
      );

      expect(result.allowed).toBe(false);
      expect(result.reason).toContain("propria venda");
    });

    it("bloqueia DIRECTOR se por acaso tambem for o sellerId da OS", () => {
      const result = canPerformDailyAudit(
        { id: "user-director", role: "DIRECTOR" },
        { sellerId: "user-director" },
      );

      expect(result.allowed).toBe(false);
      expect(result.reason).toContain("propria venda");
    });

    it("permite AUDITOR_SALES auditar OS vendida por outra consultora", () => {
      const result = canPerformDailyAudit(
        { id: "user-auditora-a", role: "AUDITOR_SALES" },
        { sellerId: "user-consultora-b" },
      );

      expect(result.allowed).toBe(true);
      expect(result.reason).toBeUndefined();
    });

    it("permite DIRECTOR auditar OS vendida por qualquer consultora, inclusive pela Auditora A", () => {
      const result = canPerformDailyAudit(
        { id: "user-director", role: "DIRECTOR" },
        { sellerId: "user-auditora-a" },
      );

      expect(result.allowed).toBe(true);
    });

    it("bloqueia perfis sem autorizacao de Auditoria 08h00 mesmo com vendedor distinto", () => {
      for (const role of ["SALES", "ONLINE_CRM", "TAILOR", "OPERATIONS", "FINANCE"]) {
        const result = canPerformDailyAudit(
          { id: "user-1", role },
          { sellerId: "user-2" },
        );
        expect(result.allowed).toBe(false);
        expect(result.reason).toBeDefined();
      }
    });
  });

  describe("Trava tripla de liberacao financeira", () => {
    const fullyApprovedOrder = {
      via3SignedReturned: true,
      qcStatus: "APPROVED",
      dailyAuditStatus: "OK",
      status: "STAGE_4_QC",
    };

    it("libera pagamento apenas quando as 3 travas estao OK e o ator e FINANCE ou DIRECTOR", () => {
      const financeResult = canReleaseFinancePayment(
        { role: "FINANCE" },
        fullyApprovedOrder,
      );
      expect(financeResult).toEqual({ allowed: true, missingGates: [] });

      const directorResult = canReleaseFinancePayment(
        { role: "DIRECTOR" },
        fullyApprovedOrder,
      );
      expect(directorResult).toEqual({ allowed: true, missingGates: [] });
    });

    it("bloqueia perfis que nao sao FINANCE nem DIRECTOR", () => {
      for (const role of ["AUDITOR_SALES", "SALES", "ONLINE_CRM", "TAILOR", "OPERATIONS"]) {
        const result = canReleaseFinancePayment({ role }, fullyApprovedOrder);
        expect(result.allowed).toBe(false);
        expect(result.reason).toContain("Financeiro ou Diretoria");
      }
    });

    it("lista todas as 3 travas ausentes quando nenhuma foi cumprida", () => {
      const result = canReleaseFinancePayment(
        { role: "FINANCE" },
        {
          via3SignedReturned: false,
          qcStatus: "PENDING",
          dailyAuditStatus: "PENDING",
          status: "STAGE_3_RETURNED_FROM_TAILOR",
        },
      );

      expect(result.allowed).toBe(false);
      expect(result.missingGates).toEqual([
        "VIA_3_ASSINADA",
        "CQ_ETAPA_4_APROVADO",
        "AUDITORIA_08H_OK",
      ]);
    });

    it("bloqueia e aponta missingGate especifico quando falta apenas a Via 3 assinada", () => {
      const result = canReleaseFinancePayment(
        { role: "FINANCE" },
        {
          via3SignedReturned: false,
          qcStatus: "APPROVED",
          dailyAuditStatus: "OK",
          status: "STAGE_4_QC",
        },
      );

      expect(result.allowed).toBe(false);
      expect(result.missingGates).toEqual(["VIA_3_ASSINADA"]);
    });

    it("bloqueia e aponta missingGate especifico quando CQ esta PENDING ou REPROVED", () => {
      const result = canReleaseFinancePayment(
        { role: "DIRECTOR" },
        {
          via3SignedReturned: true,
          qcStatus: "REPROVED",
          dailyAuditStatus: "OK",
          status: "REWORK",
        },
      );

      expect(result.allowed).toBe(false);
      expect(result.missingGates).toEqual(["CQ_ETAPA_4_APROVADO"]);
    });

    it("bloqueia e aponta missingGate especifico quando Auditoria 08h00 esta PENDING ou ISSUE", () => {
      const result = canReleaseFinancePayment(
        { role: "FINANCE" },
        {
          via3SignedReturned: true,
          qcStatus: "APPROVED",
          dailyAuditStatus: "ISSUE",
          status: "STAGE_4_QC",
        },
      );

      expect(result.allowed).toBe(false);
      expect(result.missingGates).toEqual(["AUDITORIA_08H_OK"]);
    });

    it("bloqueia liberacao financeira de OS cancelada", () => {
      const result = canReleaseFinancePayment(
        { role: "DIRECTOR" },
        {
          ...fullyApprovedOrder,
          status: "CANCELLED",
        },
      );

      expect(result.allowed).toBe(false);
      expect(result.missingGates).toEqual(["OS_CANCELADA"]);
    });
  });
});
