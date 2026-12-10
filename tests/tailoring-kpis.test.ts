import { describe, expect, it } from "vitest";
import {
  calculateTailoringKpis,
  isOrderActive,
  isOrderAuditPending,
  isOrderOverdue,
  isOrderPaymentBlocked,
  type TailoringKpiOrderInput,
} from "@/modules/tailoring/kpis";

describe("Calculos de KPIs da Alfaiataria", () => {
  it("trata lista vazia com seguranca sem divisao por zero ou NaN", () => {
    const kpis = calculateTailoringKpis([], new Date("2026-06-15T12:00:00Z"));

    expect(kpis).toEqual({
      totalOrders: 0,
      activeOrders: 0,
      byStage: {
        STAGE_1_ENTRY: 0,
        STAGE_2_SENT_TO_TAILOR: 0,
        STAGE_3_RETURNED_FROM_TAILOR: 0,
        STAGE_4_QC: 0,
        STAGE_5_DELIVERED: 0,
        REWORK: 0,
        CANCELLED: 0,
      },
      overdueCount: 0,
      completedOnTimeRate: 0,
      reworkRate: 0,
      avgTurnaroundHours: 0,
      avgCost: 0,
      totalCost: 0,
      pendingAudit08h: 0,
      blockedPayments: 0,
      awaitingPickup: 0,
    });
  });

  it("calcula pontualidade, retrabalho, contagem por etapa, atrasos, custos e media de tempo", () => {
    const referenceDate = new Date("2026-06-15T12:00:00Z");

    const orders: TailoringKpiOrderInput[] = [
      // OS 1: Entregue no prazo (24h de turnaround), custo R$ 120, tudo OK
      {
        status: "STAGE_5_DELIVERED",
        qcStatus: "APPROVED",
        via3SignedReturned: true,
        dailyAuditStatus: "OK",
        paymentReleased: true,
        reworkCount: 0,
        tailorServiceCost: 120,
        markedAt: "2026-06-10T10:00:00Z",
        expectedReturnAt: "2026-06-12T18:00:00Z",
        deliveredAt: "2026-06-11T10:00:00Z",
      },
      // OS 2: Entregue fora do prazo (48h de turnaround), teve 1 retrabalho, custo R$ 80
      {
        status: "STAGE_5_DELIVERED",
        qcStatus: "APPROVED",
        via3SignedReturned: true,
        dailyAuditStatus: "OK",
        paymentReleased: true,
        reworkCount: 1,
        tailorServiceCost: 80,
        markedAt: "2026-06-10T10:00:00Z",
        expectedReturnAt: "2026-06-11T18:00:00Z",
        deliveredAt: "2026-06-12T10:00:00Z",
      },
      // OS 3: Em CQ aprovado aguardando retirada, atrasada na data de referencia, auditoria OK, pagamento bloqueado por Via 3
      {
        status: "STAGE_4_QC",
        qcStatus: "APPROVED",
        via3SignedReturned: false,
        dailyAuditStatus: "OK",
        paymentReleased: false,
        reworkCount: 0,
        tailorServiceCost: 100,
        markedAt: "2026-06-13T10:00:00Z",
        expectedReturnAt: "2026-06-14T18:00:00Z",
      },
      // OS 4: Em retrabalho ativo, dentro do prazo, auditoria pendente, pagamento bloqueado
      {
        status: "REWORK",
        qcStatus: "REPROVED",
        via3SignedReturned: true,
        dailyAuditStatus: "PENDING",
        paymentReleased: false,
        reworkCount: 1,
        tailorServiceCost: 50,
        markedAt: "2026-06-14T10:00:00Z",
        expectedReturnAt: "2026-06-20T18:00:00Z",
      },
      // OS 5: Entrada em loja, auditoria pendente, nao chegou em etapa de cobranca
      {
        status: "STAGE_1_ENTRY",
        qcStatus: "PENDING",
        via3SignedReturned: false,
        dailyAuditStatus: "PENDING",
        paymentReleased: false,
        reworkCount: 0,
        tailorServiceCost: null,
        markedAt: "2026-06-15T09:00:00Z",
        expectedReturnAt: "2026-06-18T18:00:00Z",
      },
      // OS 6: Cancelada, nao deve contar como ativa, atrasada, retrabalho ou custo
      {
        status: "CANCELLED",
        qcStatus: "PENDING",
        via3SignedReturned: false,
        dailyAuditStatus: "PENDING",
        paymentReleased: false,
        reworkCount: 2,
        tailorServiceCost: 999,
        markedAt: "2026-06-01T10:00:00Z",
        expectedReturnAt: "2026-06-02T18:00:00Z",
      },
    ];

    const kpis = calculateTailoringKpis(orders, referenceDate);

    expect(kpis.totalOrders).toBe(6);
    expect(kpis.activeOrders).toBe(3); // OS 3, OS 4, OS 5
    expect(kpis.byStage).toEqual({
      STAGE_1_ENTRY: 1,
      STAGE_2_SENT_TO_TAILOR: 0,
      STAGE_3_RETURNED_FROM_TAILOR: 0,
      STAGE_4_QC: 1,
      STAGE_5_DELIVERED: 2,
      REWORK: 1,
      CANCELLED: 1,
    });
    expect(kpis.overdueCount).toBe(1); // apenas OS 3
    expect(kpis.completedOnTimeRate).toBe(50); // 1 de 2 entregues no prazo
    expect(kpis.reworkRate).toBe(40); // OS 2 e OS 4 entre 5 nao canceladas
    expect(kpis.avgTurnaroundHours).toBe(36); // media de 24h e 48h
    expect(kpis.totalCost).toBe(350); // 120 + 80 + 100 + 50 (OS 6 cancelada excluida)
    expect(kpis.avgCost).toBe(87.5); // 350 / 4 OSs com custo valido
    expect(kpis.pendingAudit08h).toBe(2); // OS 4 e OS 5
    expect(kpis.blockedPayments).toBe(2); // OS 3 e OS 4
    expect(kpis.awaitingPickup).toBe(1); // OS 3
  });

  it("identifica corretamente helpers individuais de excecao", () => {
    const ref = new Date("2026-06-15T12:00:00Z");

    expect(isOrderActive({ status: "STAGE_2_SENT_TO_TAILOR" })).toBe(true);
    expect(isOrderActive({ status: "STAGE_5_DELIVERED" })).toBe(false);
    expect(isOrderActive({ status: "CANCELLED" })).toBe(false);

    expect(
      isOrderOverdue(
        { status: "STAGE_2_SENT_TO_TAILOR", expectedReturnAt: "2026-06-14T12:00:00Z" },
        ref,
      ),
    ).toBe(true);
    expect(
      isOrderOverdue(
        { status: "STAGE_5_DELIVERED", expectedReturnAt: "2026-06-14T12:00:00Z" },
        ref,
      ),
    ).toBe(false);

    expect(
      isOrderAuditPending({ status: "STAGE_1_ENTRY", dailyAuditStatus: "PENDING" }),
    ).toBe(true);
    expect(
      isOrderAuditPending({ status: "CANCELLED", dailyAuditStatus: "PENDING" }),
    ).toBe(false);

    expect(
      isOrderPaymentBlocked({
        status: "STAGE_3_RETURNED_FROM_TAILOR",
        paymentReleased: false,
        via3SignedReturned: true,
        qcStatus: "PENDING",
        dailyAuditStatus: "OK",
        tailorServiceCost: 70,
      }),
    ).toBe(true);

    expect(
      isOrderPaymentBlocked({
        status: "STAGE_5_DELIVERED",
        paymentReleased: true,
        via3SignedReturned: true,
        qcStatus: "APPROVED",
        dailyAuditStatus: "OK",
        tailorServiceCost: 70,
      }),
    ).toBe(false);
  });

  it("retorna taxas e medias zeradas quando existem apenas OSs canceladas", () => {
    const kpis = calculateTailoringKpis([
      {
        status: "CANCELLED",
        reworkCount: 1,
        tailorServiceCost: 150,
        expectedReturnAt: "2026-06-10T18:00:00Z",
      },
    ]);

    expect(kpis.totalOrders).toBe(1);
    expect(kpis.activeOrders).toBe(0);
    expect(kpis.completedOnTimeRate).toBe(0);
    expect(kpis.reworkRate).toBe(0);
    expect(kpis.avgTurnaroundHours).toBe(0);
    expect(kpis.avgCost).toBe(0);
    expect(kpis.totalCost).toBe(0);
  });
});
