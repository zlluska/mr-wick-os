import { z } from "zod";

const optionalNullableNumber = z.preprocess((val) => {
  if (val === "" || val === undefined || val === null) {
    return null;
  }
  const num = Number(val);
  return Number.isNaN(num) ? val : num;
}, z.number().finite().nonnegative().nullable().optional());

const optionalNullableString = z.preprocess((val) => {
  if (val === "" || val === undefined || val === null) {
    return null;
  }
  return String(val).trim();
}, z.string().nullable().optional());

export const serviceOrderItemSchema = z.object({
  itemNumber: z.number().int().min(1).max(10),
  quantity: z.number().int().min(1).max(99).default(1),
  garmentDescription: z
    .string()
    .trim()
    .min(2, "Informe a descricao da peca (modelo, cor e tamanho)."),
  adjustmentRequested: z
    .string()
    .trim()
    .min(2, "Informe o ajuste solicitado para o item."),
  priorImperfection: optionalNullableString,
});

export const createServiceOrderSchema = z.object({
  customerName: z.string().trim().min(2, "Nome do cliente e obrigatorio."),
  customerPhone: z.string().trim().min(8, "Telefone do cliente e obrigatorio."),
  sellerId: z.string().trim().min(1, "Vendedor responsavel e obrigatorio."),
  sellerPhone: optionalNullableString,
  purchasedAt: z.string().datetime().or(z.string().min(4)),
  expectedReturnAt: z.string().datetime().or(z.string().min(4)),
  totalPieces: z.number().int().min(1).optional(),
  hasPriorImperfection: z.boolean().optional().default(false),
  generalNotes: optionalNullableString,
  customerConfirmedEntry: z.boolean().optional().default(true),

  shirtItemRefs: optionalNullableString,
  shirtSleeveCm: optionalNullableNumber,
  shirtCuffCm: optionalNullableNumber,
  shirtCollarCm: optionalNullableNumber,
  shirtWaistCm: optionalNullableNumber,
  shirtLengthCm: optionalNullableNumber,
  shirtShoulderNotes: optionalNullableString,

  pantsItemRefs: optionalNullableString,
  pantsLengthCm: optionalNullableNumber,
  pantsHemType: z.enum(["NORMAL", "ITALIANA"]).nullable().optional(),
  pantsLegOpeningCm: optionalNullableNumber,
  pantsWaistCm: optionalNullableNumber,
  pantsWaistAction: z.enum(["APERTAR", "SOLTAR"]).nullable().optional(),

  items: z
    .array(serviceOrderItemSchema)
    .min(1, "A OS deve conter ao menos 1 item.")
    .max(10, "A OS suporta no maximo 10 itens."),
});

export const updateServiceOrderSchema = createServiceOrderSchema.partial();

export const transitionOrderSchema = z.object({
  action: z.enum([
    "SEND_TO_TAILOR",
    "RETURN_FROM_TAILOR",
    "QC_APPROVE",
    "QC_REPROVE",
    "DELIVER",
    "CANCEL",
  ]),
  tailorName: optionalNullableString,
  batchManifestId: optionalNullableString,
  via3SignedReturned: z.boolean().optional(),
  tailorReturnNotes: optionalNullableString,
  tailorServiceCost: optionalNullableNumber,
  tailorConfirmedBy: optionalNullableString,
  qcNotes: optionalNullableString,
  receivedByName: optionalNullableString,
  cancellationReason: optionalNullableString,
});

export const dailyAuditSchema = z.object({
  status: z.enum(["OK", "ISSUE"]),
  notes: optionalNullableString,
});

export const financeReleaseSchema = z.object({
  notes: optionalNullableString,
});

export const createManifestSchema = z.object({
  tailorName: z.string().trim().min(2, "Informe o nome do atelie ou costureira."),
  orderIds: z
    .array(z.string().trim().min(1))
    .min(1, "Selecione ao menos uma OS para gerar o romaneio."),
  notes: optionalNullableString,
});
