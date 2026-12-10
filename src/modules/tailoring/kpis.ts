export type TailoringStatusKey =
  | "STAGE_1_ENTRY"
  | "STAGE_2_SENT_TO_TAILOR"
  | "STAGE_3_RETURNED_FROM_TAILOR"
  | "STAGE_4_QC"
  | "STAGE_5_DELIVERED"
  | "REWORK"
  | "CANCELLED";

export interface TailoringKpiOrderInput {
  status: string;
  qcStatus?: string | null;
  via3SignedReturned?: boolean | null;
  dailyAuditStatus?: string | null;
  paymentReleased?: boolean | null;
  reworkCount?: number | null;
  tailorServiceCost?: number | null;
  purchasedAt?: Date | string | null;
  markedAt?: Date | string | null;
  expectedReturnAt: Date | string;
  deliveredAt?: Date | string | null;
}

export interface TailoringKpis {
  totalOrders: number;
  activeOrders: number;
  byStage: Record<TailoringStatusKey, number>;
  overdueCount: number;
  completedOnTimeRate: number;
  reworkRate: number;
  avgTurnaroundHours: number;
  avgCost: number;
  totalCost: number;
  pendingAudit08h: number;
  blockedPayments: number;
  awaitingPickup: number;
}

function toDate(value: Date | string | null | undefined): Date | null {
  if (!value) {
    return null;
  }
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function roundTo(value: number, decimals = 1): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

export function isOrderActive(order: Pick<TailoringKpiOrderInput, "status">): boolean {
  return order.status !== "STAGE_5_DELIVERED" && order.status !== "CANCELLED";
}

export function isOrderOverdue(
  order: Pick<TailoringKpiOrderInput, "status" | "expectedReturnAt">,
  referenceDate = new Date(),
): boolean {
  if (!isOrderActive(order)) {
    return false;
  }
  const expected = toDate(order.expectedReturnAt);
  if (!expected) {
    return false;
  }
  return expected.getTime() < referenceDate.getTime();
}

export function isOrderAuditPending(
  order: Pick<TailoringKpiOrderInput, "status" | "dailyAuditStatus">,
): boolean {
  return order.status !== "CANCELLED" && order.dailyAuditStatus === "PENDING";
}

export function isOrderPaymentBlocked(
  order: Pick<
    TailoringKpiOrderInput,
    | "status"
    | "paymentReleased"
    | "via3SignedReturned"
    | "qcStatus"
    | "dailyAuditStatus"
    | "tailorServiceCost"
  >,
): boolean {
  if (order.status === "CANCELLED" || order.paymentReleased === true) {
    return false;
  }

  const reachedBillingStage =
    order.status === "STAGE_3_RETURNED_FROM_TAILOR" ||
    order.status === "STAGE_4_QC" ||
    order.status === "STAGE_5_DELIVERED" ||
    order.status === "REWORK" ||
    (typeof order.tailorServiceCost === "number" && order.tailorServiceCost > 0);

  if (!reachedBillingStage) {
    return false;
  }

  return (
    order.via3SignedReturned !== true ||
    order.qcStatus !== "APPROVED" ||
    order.dailyAuditStatus !== "OK"
  );
}

export function calculateTailoringKpis(
  orders: TailoringKpiOrderInput[],
  referenceDate = new Date(),
): TailoringKpis {
  const byStage: Record<TailoringStatusKey, number> = {
    STAGE_1_ENTRY: 0,
    STAGE_2_SENT_TO_TAILOR: 0,
    STAGE_3_RETURNED_FROM_TAILOR: 0,
    STAGE_4_QC: 0,
    STAGE_5_DELIVERED: 0,
    REWORK: 0,
    CANCELLED: 0,
  };

  let activeOrders = 0;
  let overdueCount = 0;
  let pendingAudit08h = 0;
  let blockedPayments = 0;
  let awaitingPickup = 0;

  let nonCancelledCount = 0;
  let reworkAffectedCount = 0;

  let deliveredCount = 0;
  let deliveredOnTimeCount = 0;
  let totalTurnaroundHours = 0;
  let turnaroundSamples = 0;

  let totalCost = 0;
  let costSamples = 0;

  for (const order of orders) {
    if (order.status in byStage) {
      byStage[order.status as TailoringStatusKey] += 1;
    }

    if (isOrderActive(order)) {
      activeOrders += 1;
    }

    if (isOrderOverdue(order, referenceDate)) {
      overdueCount += 1;
    }

    if (isOrderAuditPending(order)) {
      pendingAudit08h += 1;
    }

    if (isOrderPaymentBlocked(order)) {
      blockedPayments += 1;
    }

    if (order.status === "STAGE_4_QC" && order.qcStatus === "APPROVED") {
      awaitingPickup += 1;
    }

    if (order.status !== "CANCELLED") {
      nonCancelledCount += 1;
      if ((order.reworkCount ?? 0) > 0 || order.status === "REWORK") {
        reworkAffectedCount += 1;
      }

      if (
        typeof order.tailorServiceCost === "number" &&
        Number.isFinite(order.tailorServiceCost)
      ) {
        totalCost += order.tailorServiceCost;
        costSamples += 1;
      }
    }

    if (order.status === "STAGE_5_DELIVERED") {
      const deliveredAt = toDate(order.deliveredAt);
      const expectedAt = toDate(order.expectedReturnAt);
      if (deliveredAt && expectedAt) {
        deliveredCount += 1;
        if (deliveredAt.getTime() <= expectedAt.getTime()) {
          deliveredOnTimeCount += 1;
        }
      }

      const startAt = toDate(order.markedAt) ?? toDate(order.purchasedAt);
      if (deliveredAt && startAt) {
        const hours = Math.max(
          0,
          (deliveredAt.getTime() - startAt.getTime()) / (1000 * 60 * 60),
        );
        totalTurnaroundHours += hours;
        turnaroundSamples += 1;
      }
    }
  }

  const completedOnTimeRate =
    deliveredCount > 0 ? roundTo((deliveredOnTimeCount / deliveredCount) * 100, 1) : 0;

  const reworkRate =
    nonCancelledCount > 0
      ? roundTo((reworkAffectedCount / nonCancelledCount) * 100, 1)
      : 0;

  const avgTurnaroundHours =
    turnaroundSamples > 0 ? roundTo(totalTurnaroundHours / turnaroundSamples, 1) : 0;

  const avgCost = costSamples > 0 ? roundTo(totalCost / costSamples, 2) : 0;

  return {
    totalOrders: orders.length,
    activeOrders,
    byStage,
    overdueCount,
    completedOnTimeRate,
    reworkRate,
    avgTurnaroundHours,
    avgCost,
    totalCost: roundTo(totalCost, 2),
    pendingAudit08h,
    blockedPayments,
    awaitingPickup,
  };
}
