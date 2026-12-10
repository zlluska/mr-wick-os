export function formatOrderCode(num: number): string {
  const safeNum = Number.isFinite(num) ? Math.max(1, Math.floor(num)) : 1;
  return `OS-${String(safeNum).padStart(4, "0")}`;
}

export function formatManifestCode(num: number): string {
  const safeNum = Number.isFinite(num) ? Math.max(1, Math.floor(num)) : 1;
  return `ROM-${String(safeNum).padStart(4, "0")}`;
}

export function extractSequentialNumber(code: string, prefix: string): number {
  const pattern = new RegExp(`^${prefix}-(\\d+)$`, "i");
  const match = code.trim().match(pattern);
  if (!match) {
    return 0;
  }
  const parsed = Number.parseInt(match[1], 10);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function normalizeBrazilianPhone(phone: string): string {
  let digits = phone.replace(/\D/g, "");
  if (!digits) {
    return "";
  }

  if (digits.startsWith("00")) {
    digits = digits.slice(2);
  } else if (digits.startsWith("0") && digits.length >= 11) {
    digits = digits.slice(1);
  }

  if (digits.startsWith("55") && (digits.length === 12 || digits.length === 13)) {
    return digits;
  }

  return `55${digits}`;
}

export interface WhatsAppNotifyParams {
  customerName: string;
  code: string;
  totalPieces: number;
  storeAddress?: string;
}

export function buildWhatsAppUrl(
  phone: string,
  params: WhatsAppNotifyParams,
): string {
  const normalizedPhone = normalizeBrazilianPhone(phone);
  const pieceLabel = params.totalPieces === 1 ? "peca" : "pecas";
  const addressSuffix = params.storeAddress
    ? ` (${params.storeAddress})`
    : "";

  const message = [
    `Ola, ${params.customerName}. Aqui e da equipe Mr. WICK.`,
    `Sua Ordem de Servico ${params.code} (${params.totalPieces} ${pieceLabel}) foi aprovada no nosso Controle de Qualidade e ja esta pronta para retirada em loja${addressSuffix}.`,
    `Aguardamos voce em nosso horario de atendimento. O classico resiste ao tempo.`,
  ].join(" ");

  return `https://wa.me/${normalizedPhone}?text=${encodeURIComponent(message)}`;
}
