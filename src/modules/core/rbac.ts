export type TailoringAction =
  | "CREATE_ORDER"
  | "EDIT_ORDER"
  | "SEND_TO_TAILOR"
  | "RETURN_FROM_TAILOR"
  | "QC_APPROVE"
  | "QC_REPROVE"
  | "WHATSAPP_NOTIFY"
  | "DELIVER"
  | "CANCEL"
  | "DAILY_AUDIT_08H"
  | "FINANCE_RELEASE"
  | "VIEW_KPIS"
  | "VIEW_AUDIT_LOGS";

const ROLE_PERMISSIONS: Record<string, Set<TailoringAction>> = {
  DIRECTOR: new Set<TailoringAction>([
    "CREATE_ORDER",
    "EDIT_ORDER",
    "SEND_TO_TAILOR",
    "RETURN_FROM_TAILOR",
    "QC_APPROVE",
    "QC_REPROVE",
    "WHATSAPP_NOTIFY",
    "DELIVER",
    "CANCEL",
    "DAILY_AUDIT_08H",
    "FINANCE_RELEASE",
    "VIEW_KPIS",
    "VIEW_AUDIT_LOGS",
  ]),
  FINANCE: new Set<TailoringAction>([
    "FINANCE_RELEASE",
    "VIEW_KPIS",
    "VIEW_AUDIT_LOGS",
  ]),
  AUDITOR_SALES: new Set<TailoringAction>([
    "CREATE_ORDER",
    "EDIT_ORDER",
    "SEND_TO_TAILOR",
    "RETURN_FROM_TAILOR",
    "QC_APPROVE",
    "QC_REPROVE",
    "WHATSAPP_NOTIFY",
    "DELIVER",
    "CANCEL",
    "DAILY_AUDIT_08H",
    "VIEW_KPIS",
  ]),
  SALES: new Set<TailoringAction>([
    "CREATE_ORDER",
    "EDIT_ORDER",
    "SEND_TO_TAILOR",
    "WHATSAPP_NOTIFY",
    "DELIVER",
    "VIEW_KPIS",
  ]),
  ONLINE_CRM: new Set<TailoringAction>([
    "CREATE_ORDER",
    "EDIT_ORDER",
    "SEND_TO_TAILOR",
    "WHATSAPP_NOTIFY",
    "DELIVER",
    "VIEW_KPIS",
  ]),
  TAILOR: new Set<TailoringAction>([
    "RETURN_FROM_TAILOR",
    "VIEW_KPIS",
  ]),
  OPERATIONS: new Set<TailoringAction>([
    "CREATE_ORDER",
    "EDIT_ORDER",
    "SEND_TO_TAILOR",
    "RETURN_FROM_TAILOR",
    "QC_APPROVE",
    "QC_REPROVE",
    "WHATSAPP_NOTIFY",
    "DELIVER",
    "CANCEL",
    "VIEW_KPIS",
  ]),
};

export function hasRolePermission(role: string, action: TailoringAction): boolean {
  const allowed = ROLE_PERMISSIONS[role];
  if (!allowed) {
    return false;
  }
  return allowed.has(action);
}

export function canCreateServiceOrder(role: string): boolean {
  return hasRolePermission(role, "CREATE_ORDER");
}

export function canEditServiceOrder(role: string): boolean {
  return hasRolePermission(role, "EDIT_ORDER");
}

export function canCancelServiceOrder(role: string): boolean {
  return hasRolePermission(role, "CANCEL");
}

export function canViewAuditLogs(role: string): boolean {
  return hasRolePermission(role, "VIEW_AUDIT_LOGS");
}

export function canViewKpis(role: string): boolean {
  return hasRolePermission(role, "VIEW_KPIS");
}

/**
 * Regra dura de auditoria: nenhuma Ordem de Servico pode ser excluida.
 * Sempre retorna false, independente do perfil.
 */
export function canDeleteServiceOrder(actor?: { role?: string }): false {
  void actor;
  return false;
}

export interface AuditDecision {
  allowed: boolean;
  reason?: string;
}

/**
 * Trava anti-autoauditoria da Auditoria 08h00:
 * Exige perfil AUDITOR_SALES ou DIRECTOR, e bloqueia se o auditor for o proprio vendedor da OS.
 */
export function canPerformDailyAudit(
  actor: { id: string; role: string },
  order: { sellerId: string },
): AuditDecision {
  if (actor.role !== "AUDITOR_SALES" && actor.role !== "DIRECTOR") {
    return {
      allowed: false,
      reason:
        "Permissao negada: apenas Auditora Comercial ou Diretoria podem realizar a Auditoria 08h00.",
    };
  }

  if (actor.id === order.sellerId) {
    return {
      allowed: false,
      reason:
        "Regra de auditoria: voce nao pode auditar uma OS da sua propria venda. Solicite a substituta ou diretoria.",
    };
  }

  return { allowed: true };
}

export interface FinanceReleaseDecision {
  allowed: boolean;
  missingGates: string[];
  reason?: string;
}

/**
 * Trava tripla de liberacao financeira:
 * Exige perfil FINANCE ou DIRECTOR e todas as 3 travas simultaneamente:
 * 1. via3SignedReturned === true
 * 2. qcStatus === "APPROVED"
 * 3. dailyAuditStatus === "OK"
 */
export function canReleaseFinancePayment(
  actor: { role: string },
  order: {
    via3SignedReturned: boolean;
    qcStatus: string;
    dailyAuditStatus: string;
    status: string;
  },
): FinanceReleaseDecision {
  if (actor.role !== "FINANCE" && actor.role !== "DIRECTOR") {
    return {
      allowed: false,
      missingGates: [],
      reason:
        "Permissao negada: apenas Financeiro ou Diretoria podem liberar pagamento.",
    };
  }

  if (order.status === "CANCELLED") {
    return {
      allowed: false,
      missingGates: ["OS_CANCELADA"],
      reason: "Nao e possivel liberar pagamento para uma OS cancelada.",
    };
  }

  const missingGates: string[] = [];

  if (order.via3SignedReturned !== true) {
    missingGates.push("VIA_3_ASSINADA");
  }

  if (order.qcStatus !== "APPROVED") {
    missingGates.push("CQ_ETAPA_4_APROVADO");
  }

  if (order.dailyAuditStatus !== "OK") {
    missingGates.push("AUDITORIA_08H_OK");
  }

  if (missingGates.length > 0) {
    return {
      allowed: false,
      missingGates,
      reason:
        "Liberacao financeira bloqueada: faltam travas obrigatorias de auditoria e qualidade.",
    };
  }

  return {
    allowed: true,
    missingGates: [],
  };
}
