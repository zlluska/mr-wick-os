import { prisma } from "@/lib/prisma";

export const ORDER_FULL_INCLUDE = {
  unit: { select: { id: true, name: true, code: true, address: true, phone: true } },
  seller: { select: { id: true, name: true, role: true, phone: true } },
  sellerConfirmedBy: { select: { id: true, name: true, role: true } },
  sentBy: { select: { id: true, name: true, role: true } },
  batchManifest: { select: { id: true, code: true, tailorName: true, sentAt: true } },
  qcCheckedBy: { select: { id: true, name: true, role: true } },
  clientNotifiedBy: { select: { id: true, name: true, role: true } },
  deliveredBy: { select: { id: true, name: true, role: true } },
  dailyAuditBy: { select: { id: true, name: true, role: true } },
  paymentReleasedBy: { select: { id: true, name: true, role: true } },
  items: { orderBy: { itemNumber: "asc" as const } },
  photos: {
    orderBy: { createdAt: "desc" as const },
    include: {
      uploadedBy: { select: { id: true, name: true, role: true } },
    },
  },
} as const;

export async function findServiceOrderByIdOrCode(idOrCode: string) {
  const trimmed = decodeURIComponent(idOrCode).trim();
  const isCode = /^OS-\d+$/i.test(trimmed);

  return prisma.serviceOrder.findFirst({
    where: isCode
      ? { code: { equals: trimmed.toUpperCase(), mode: "insensitive" } }
      : { OR: [{ id: trimmed }, { code: trimmed.toUpperCase() }] },
    include: ORDER_FULL_INCLUDE,
  });
}
