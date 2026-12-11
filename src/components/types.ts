export type Role =
  | "DIRECTOR"
  | "FINANCE"
  | "AUDITOR_SALES"
  | "SALES"
  | "ONLINE_CRM"
  | "TAILOR"
  | "OPERATIONS";

export type OrderStatus =
  | "STAGE_1_ENTRY"
  | "STAGE_2_SENT_TO_TAILOR"
  | "STAGE_3_RETURNED_FROM_TAILOR"
  | "STAGE_4_QC"
  | "STAGE_5_DELIVERED"
  | "REWORK"
  | "CANCELLED";

export type PieceLocation = "STORE" | "IN_TRANSIT" | "TAILOR" | "DELIVERED";

export type PantsHemType = "NORMAL" | "ITALIANA";

export type PantsWaistAction = "APERTAR" | "SOLTAR";

export type QcStatus = "PENDING" | "APPROVED" | "REPROVED";

export type DailyAuditStatus = "PENDING" | "OK" | "ISSUE";

export interface AuthUser {
  id: string;
  name: string;
  role: Role;
  departmentName?: string;
  unitName?: string;
  email?: string | null;
}

export interface QuickListUser {
  id: string;
  name: string;
  role: Role;
  departmentName: string;
}

export interface ServiceOrderItem {
  id?: string;
  itemNumber: number;
  quantity: number;
  garmentDescription: string;
  adjustmentRequested: string;
  priorImperfection?: string | null;
}

export interface ServiceOrderPhoto {
  id: string;
  serviceOrderId: string;
  itemNumber?: number | null;
  url: string;
  caption?: string | null;
  uploadedById: string;
  uploadedBy?: { id: string; name: string } | null;
  createdAt: string;
}

export interface BatchManifestSummary {
  id: string;
  code: string;
  tailorName: string;
  sentAt: string;
  notes?: string | null;
  sentBy?: { id: string; name: string } | null;
  orders?: ServiceOrder[];
}

export interface ServiceOrder {
  id: string;
  code: string;
  unitId: string;
  unit?: {
    id: string;
    name: string;
    code: string;
    address: string;
    phone: string;
  } | null;
  customerName: string;
  customerPhone: string;
  sellerId: string;
  seller?: { id: string; name: string; role?: Role; phone?: string | null } | null;
  sellerPhone?: string | null;
  purchasedAt: string;
  expectedReturnAt: string;
  totalPieces: number;
  hasPriorImperfection: boolean;
  generalNotes?: string | null;
  status: OrderStatus;
  currentLocation: PieceLocation;

  shirtItemRefs?: string | null;
  shirtSleeveCm?: number | null;
  shirtCuffCm?: number | null;
  shirtCollarCm?: number | null;
  shirtWaistCm?: number | null;
  shirtLengthCm?: number | null;
  shirtShoulderNotes?: string | null;

  pantsItemRefs?: string | null;
  pantsLengthCm?: number | null;
  pantsHemType?: PantsHemType | null;
  pantsLegOpeningCm?: number | null;
  pantsWaistCm?: number | null;
  pantsWaistAction?: PantsWaistAction | null;

  markedAt: string;
  sellerConfirmedById: string;
  sellerConfirmedBy?: { id: string; name: string } | null;
  customerConfirmedEntry: boolean;

  sentToTailorAt?: string | null;
  tailorName?: string | null;
  sentById?: string | null;
  sentBy?: { id: string; name: string } | null;
  batchManifestId?: string | null;
  batchManifest?: { id: string; code: string; tailorName: string; sentAt: string } | null;

  returnedFromTailorAt?: string | null;
  via3SignedReturned: boolean;
  tailorReturnNotes?: string | null;
  tailorServiceCost?: number | null;
  tailorConfirmedBy?: string | null;

  qcReceivedAt?: string | null;
  qcStatus: QcStatus;
  qcCheckedById?: string | null;
  qcCheckedBy?: { id: string; name: string } | null;
  qcNotes?: string | null;
  reworkCount: number;
  clientNotifiedAt?: string | null;
  clientNotifiedById?: string | null;
  clientNotifiedBy?: { id: string; name: string } | null;

  deliveredAt?: string | null;
  deliveredById?: string | null;
  deliveredBy?: { id: string; name: string } | null;
  receivedByName?: string | null;

  dailyAuditDate?: string | null;
  dailyAuditStatus: DailyAuditStatus;
  dailyAuditById?: string | null;
  dailyAuditBy?: { id: string; name: string } | null;
  dailyAuditNotes?: string | null;

  paymentReleased: boolean;
  paymentReleasedAt?: string | null;
  paymentReleasedById?: string | null;
  paymentReleasedBy?: { id: string; name: string } | null;
  paymentNotes?: string | null;

  cancellationReason?: string | null;
  createdAt: string;
  updatedAt: string;

  items: ServiceOrderItem[];
  photos: ServiceOrderPhoto[];
}

export interface AuditLogEntry {
  id: string;
  entityType: string;
  entityId: string;
  action: string;
  actorId?: string | null;
  actor?: { id: string; name: string; role?: Role } | null;
  previousState?: unknown;
  newState?: unknown;
  metadata?: unknown;
  createdAt: string;
}

export interface TailoringKpisResponse {
  kpis: {
    totalOrders: number;
    activeOrders: number;
    byStage: Record<string, number>;
    overdueCount: number;
    completedOnTimeRate: number;
    reworkRate: number;
    avgTurnaroundHours: number;
    avgCost: number;
    totalCost: number;
    pendingAudit08h: number;
    blockedPayments: number;
    awaitingPickup?: number;
  };
  exceptions: {
    overdue: ServiceOrder[];
    rework: ServiceOrder[];
    pendingAudit: ServiceOrder[];
    blockedPayment: ServiceOrder[];
  };
}

export const ROLE_LABELS: Record<Role, string> = {
  DIRECTOR: "Diretoria",
  FINANCE: "Financeiro",
  AUDITOR_SALES: "Auditoria Comercial",
  SALES: "Consultor(a) de Vendas",
  ONLINE_CRM: "Comercial Online / CRM",
  TAILOR: "Mestre Alfaiate / Atelie",
  OPERATIONS: "Operacoes",
};

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  STAGE_1_ENTRY: "Etapa 1: Marcado em Loja",
  STAGE_2_SENT_TO_TAILOR: "Etapa 2: No Atelie",
  STAGE_3_RETURNED_FROM_TAILOR: "Etapa 3: Retornou do Atelie",
  STAGE_4_QC: "Etapa 4: CQ Aprovado (Pronto)",
  STAGE_5_DELIVERED: "Etapa 5: Entregue ao Cliente",
  REWORK: "Retrabalho",
  CANCELLED: "Cancelada",
};

export const LOCATION_LABELS: Record<PieceLocation, string> = {
  STORE: "Na Loja",
  IN_TRANSIT: "Em Transito",
  TAILOR: "No Atelie / Costureira",
  DELIVERED: "Entregue ao Cliente",
};

export const DAILY_AUDIT_LABELS: Record<DailyAuditStatus, string> = {
  PENDING: "Pendente",
  OK: "Auditado OK",
  ISSUE: "Divergencia",
};

export const QC_STATUS_LABELS: Record<QcStatus, string> = {
  PENDING: "Aguardando CQ",
  APPROVED: "Aprovado",
  REPROVED: "Reprovado",
};

export function formatDateBR(value?: string | Date | null): string {
  if (!value) return "Nao informado";
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return "Data invalida";
  return d.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export function formatDateTimeBR(value?: string | Date | null): string {
  if (!value) return "Nao informado";
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return "Data invalida";
  return d.toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatCurrencyBRL(value?: number | null): string {
  const num = typeof value === "number" && Number.isFinite(value) ? value : 0;
  return num.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

export function isOrderOverdue(order: Pick<ServiceOrder, "expectedReturnAt" | "status">): boolean {
  if (order.status === "STAGE_5_DELIVERED" || order.status === "CANCELLED") {
    return false;
  }
  const due = new Date(order.expectedReturnAt);
  if (Number.isNaN(due.getTime())) return false;
  const now = new Date();
  return due.getTime() < now.getTime();
}

export function statusBadgeStyle(status: OrderStatus): string {
  switch (status) {
    case "STAGE_1_ENTRY":
      return "bg-[#EDE8DC] text-[#16211A] border-[#16211A]/30";
    case "STAGE_2_SENT_TO_TAILOR":
      return "bg-[#FEF3C7] text-[#92400E] border-[#B45309]/40";
    case "STAGE_3_RETURNED_FROM_TAILOR":
      return "bg-[#E0F2FE] text-[#075985] border-[#0284C7]/35";
    case "STAGE_4_QC":
      return "bg-[#D9F25C] text-[#16211A] border-[#16211A]";
    case "STAGE_5_DELIVERED":
      return "bg-[#083A18] text-[#F6F4EE] border-[#083A18]";
    case "REWORK":
      return "bg-[#FEE2E2] text-[#991B1B] border-[#991B1B]/45";
    case "CANCELLED":
      return "bg-[#E5E7EB] text-[#4B5563] border-[#9CA3AF]";
  }
}
