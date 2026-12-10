import {
  PrismaClient,
  Role,
  OrderStatus,
  PieceLocation,
  PantsHemType,
  PantsWaistAction,
  QcStatus,
  DailyAuditStatus,
} from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const unit = await prisma.storeUnit.upsert({
    where: { code: "LOJA-01" },
    update: {
      name: "Mr. WICK Flagship (Demo)",
      address: "Rua Dr. Jose Mariano, 651, Santo Antonio, Garanhuns/PE",
      phone: "(87) 99999-0000",
      isActive: true,
    },
    create: {
      code: "LOJA-01",
      name: "Mr. WICK Flagship (Demo)",
      address: "Rua Dr. Jose Mariano, 651, Santo Antonio, Garanhuns/PE",
      phone: "(87) 99999-0000",
      isActive: true,
    },
  });

  const departmentDefs = [
    {
      code: "DIR",
      name: "Diretoria",
      description: "Direcao estrategica, supervisao e auditoria geral.",
    },
    {
      code: "FIN",
      name: "Financeiro",
      description: "Batecao financeira, liberacao de pagamentos e custos.",
    },
    {
      code: "COM_PRES",
      name: "Comercial Presencial",
      description: "Consultoria de vendas em loja e auditoria diaria.",
    },
    {
      code: "COM_CRM",
      name: "Comercial Online e CRM",
      description: "Atendimento digital, pos-venda e reativacao.",
    },
    {
      code: "ALF",
      name: "Alfaiataria e Ajustes",
      description: "Execucao tecnica de ajustes e sob medida.",
    },
    {
      code: "VM_OPS",
      name: "Visual Merchandising e Operacoes",
      description: "Logistica de loja, romaneios, entregas e operacoes.",
    },
  ];

  const departments: Record<string, string> = {};
  for (const dept of departmentDefs) {
    const record = await prisma.department.upsert({
      where: { code: dept.code },
      update: { name: dept.name, description: dept.description },
      create: dept,
    });
    departments[dept.code] = record.id;
  }

  const adminPasswordHash = await bcrypt.hash("MrWick@2026", 10);

  const userDefs = [
    {
      id: "user-eduardo-diretor",
      name: "Eduardo Diretor",
      email: "diretoria@mrwick.demo",
      phone: "(87) 99999-0101",
      role: Role.DIRECTOR,
      departmentId: departments.DIR,
      pin: "1111",
      passwordHash: adminPasswordHash,
    },
    {
      id: "user-joao-financeiro",
      name: "Joao Financeiro",
      email: "financeiro@mrwick.demo",
      phone: "(87) 99999-0102",
      role: Role.FINANCE,
      departmentId: departments.FIN,
      pin: "2222",
      passwordHash: adminPasswordHash,
    },
    {
      id: "user-marina-auditora",
      name: "Marina Auditora",
      email: null,
      phone: "(87) 99999-0103",
      role: Role.AUDITOR_SALES,
      departmentId: departments.COM_PRES,
      pin: "3333",
      passwordHash: null,
    },
    {
      id: "user-camila-vendedora",
      name: "Camila Vendedora",
      email: null,
      phone: "(87) 99999-0104",
      role: Role.SALES,
      departmentId: departments.COM_PRES,
      pin: "4444",
      passwordHash: null,
    },
    {
      id: "user-sofia-online",
      name: "Sofia Online",
      email: null,
      phone: "(87) 99999-0105",
      role: Role.ONLINE_CRM,
      departmentId: departments.COM_CRM,
      pin: "5555",
      passwordHash: null,
    },
    {
      id: "user-mestre-antonio",
      name: "Mestre Antonio",
      email: null,
      phone: "(87) 99999-0106",
      role: Role.TAILOR,
      departmentId: departments.ALF,
      pin: "6666",
      passwordHash: null,
    },
    {
      id: "user-beatriz-operacoes",
      name: "Beatriz Operacoes",
      email: null,
      phone: "(87) 99999-0107",
      role: Role.OPERATIONS,
      departmentId: departments.VM_OPS,
      pin: "7777",
      passwordHash: null,
    },
  ];

  for (const u of userDefs) {
    const pinHash = await bcrypt.hash(u.pin, 10);
    await prisma.user.upsert({
      where: { id: u.id },
      update: {
        name: u.name,
        email: u.email,
        phone: u.phone,
        role: u.role,
        departmentId: u.departmentId,
        unitId: unit.id,
        pinHash,
        passwordHash: u.passwordHash,
        isActive: true,
        failedPinAttempts: 0,
        lockedUntil: null,
      },
      create: {
        id: u.id,
        name: u.name,
        email: u.email,
        phone: u.phone,
        role: u.role,
        departmentId: u.departmentId,
        unitId: unit.id,
        pinHash,
        passwordHash: u.passwordHash,
        isActive: true,
      },
    });
  }

  const now = new Date();
  const daysAgo = (n: number) => new Date(now.getTime() - n * 86400000);
  const daysAhead = (n: number) => new Date(now.getTime() + n * 86400000);

  const manifest1 = await prisma.batchManifest.upsert({
    where: { code: "ROM-0001" },
    update: {
      tailorName: "Mestre Antonio",
      sentById: "user-beatriz-operacoes",
      notes: "Lote semanal de ajustes finos em alfaiataria.",
    },
    create: {
      code: "ROM-0001",
      tailorName: "Mestre Antonio",
      sentAt: daysAgo(2),
      sentById: "user-beatriz-operacoes",
      notes: "Lote semanal de ajustes finos em alfaiataria.",
    },
  });

  // OS-0001: Etapa 1 (Entrada na Loja) com medidas e 2 itens
  const os1 = await prisma.serviceOrder.upsert({
    where: { code: "OS-0001" },
    update: {
      unitId: unit.id,
      customerName: "Rafael Albuquerque",
      customerPhone: "(87) 98111-2233",
      sellerId: "user-camila-vendedora",
      sellerPhone: "(87) 99999-0104",
      purchasedAt: daysAgo(1),
      expectedReturnAt: daysAhead(3),
      totalPieces: 2,
      hasPriorImperfection: true,
      generalNotes: "Cliente solicita caimento italiano sem marcar a cintura.",
      status: OrderStatus.STAGE_1_ENTRY,
      currentLocation: PieceLocation.STORE,
      shirtItemRefs: "1",
      shirtSleeveCm: 63.5,
      shirtCuffCm: 22.0,
      shirtCollarCm: 40.0,
      shirtWaistCm: 96.0,
      shirtLengthCm: 74.0,
      shirtShoulderNotes: "Ajustar leve sobra nas costas, sem mexer na cava.",
      pantsItemRefs: "2",
      pantsLengthCm: 102.5,
      pantsHemType: PantsHemType.ITALIANA,
      pantsLegOpeningCm: 18.5,
      pantsWaistCm: 84.0,
      pantsWaistAction: PantsWaistAction.APERTAR,
      sellerConfirmedById: "user-camila-vendedora",
      customerConfirmedEntry: true,
    },
    create: {
      code: "OS-0001",
      unitId: unit.id,
      customerName: "Rafael Albuquerque",
      customerPhone: "(87) 98111-2233",
      sellerId: "user-camila-vendedora",
      sellerPhone: "(87) 99999-0104",
      purchasedAt: daysAgo(1),
      expectedReturnAt: daysAhead(3),
      totalPieces: 2,
      hasPriorImperfection: true,
      generalNotes: "Cliente solicita caimento italiano sem marcar a cintura.",
      status: OrderStatus.STAGE_1_ENTRY,
      currentLocation: PieceLocation.STORE,
      shirtItemRefs: "1",
      shirtSleeveCm: 63.5,
      shirtCuffCm: 22.0,
      shirtCollarCm: 40.0,
      shirtWaistCm: 96.0,
      shirtLengthCm: 74.0,
      shirtShoulderNotes: "Ajustar leve sobra nas costas, sem mexer na cava.",
      pantsItemRefs: "2",
      pantsLengthCm: 102.5,
      pantsHemType: PantsHemType.ITALIANA,
      pantsLegOpeningCm: 18.5,
      pantsWaistCm: 84.0,
      pantsWaistAction: PantsWaistAction.APERTAR,
      markedAt: daysAgo(1),
      sellerConfirmedById: "user-camila-vendedora",
      customerConfirmedEntry: true,
    },
  });

  await prisma.serviceOrderItem.upsert({
    where: { serviceOrderId_itemNumber: { serviceOrderId: os1.id, itemNumber: 1 } },
    update: {
      quantity: 1,
      garmentDescription: "Paleto Linho Italiano Marinho Tam 50",
      adjustmentRequested: "Encurtar manga em 1.5 cm e ajustar pinces das costas",
      priorImperfection: "Pequeno fio puxado na lapela esquerda registrado na entrada",
    },
    create: {
      serviceOrderId: os1.id,
      itemNumber: 1,
      quantity: 1,
      garmentDescription: "Paleto Linho Italiano Marinho Tam 50",
      adjustmentRequested: "Encurtar manga em 1.5 cm e ajustar pinces das costas",
      priorImperfection: "Pequeno fio puxado na lapela esquerda registrado na entrada",
    },
  });

  await prisma.serviceOrderItem.upsert({
    where: { serviceOrderId_itemNumber: { serviceOrderId: os1.id, itemNumber: 2 } },
    update: {
      quantity: 1,
      garmentDescription: "Calca Alfaiataria La Fria Grafite Tam 42",
      adjustmentRequested: "Barra italiana 4 cm e apertar cintura em 2 cm",
      priorImperfection: null,
    },
    create: {
      serviceOrderId: os1.id,
      itemNumber: 2,
      quantity: 1,
      garmentDescription: "Calca Alfaiataria La Fria Grafite Tam 42",
      adjustmentRequested: "Barra italiana 4 cm e apertar cintura em 2 cm",
      priorImperfection: null,
    },
  });

  // OS-0002: Etapa 2 (Enviada ao Atelie com Romaneio ROM-0001)
  const os2 = await prisma.serviceOrder.upsert({
    where: { code: "OS-0002" },
    update: {
      unitId: unit.id,
      customerName: "Henrique Vasconcelos",
      customerPhone: "(87) 98222-3344",
      sellerId: "user-sofia-online",
      sellerPhone: "(87) 99999-0105",
      purchasedAt: daysAgo(3),
      expectedReturnAt: daysAhead(1),
      totalPieces: 1,
      hasPriorImperfection: false,
      generalNotes: "Urgencia para evento no fim de semana.",
      status: OrderStatus.STAGE_2_SENT_TO_TAILOR,
      currentLocation: PieceLocation.TAILOR,
      pantsItemRefs: "1",
      pantsLengthCm: 100.0,
      pantsHemType: PantsHemType.NORMAL,
      pantsLegOpeningCm: 19.0,
      pantsWaistCm: 88.0,
      pantsWaistAction: PantsWaistAction.SOLTAR,
      sellerConfirmedById: "user-sofia-online",
      customerConfirmedEntry: true,
      sentToTailorAt: daysAgo(2),
      tailorName: "Mestre Antonio",
      sentById: "user-beatriz-operacoes",
      batchManifestId: manifest1.id,
    },
    create: {
      code: "OS-0002",
      unitId: unit.id,
      customerName: "Henrique Vasconcelos",
      customerPhone: "(87) 98222-3344",
      sellerId: "user-sofia-online",
      sellerPhone: "(87) 99999-0105",
      purchasedAt: daysAgo(3),
      expectedReturnAt: daysAhead(1),
      totalPieces: 1,
      hasPriorImperfection: false,
      generalNotes: "Urgencia para evento no fim de semana.",
      status: OrderStatus.STAGE_2_SENT_TO_TAILOR,
      currentLocation: PieceLocation.TAILOR,
      pantsItemRefs: "1",
      pantsLengthCm: 100.0,
      pantsHemType: PantsHemType.NORMAL,
      pantsLegOpeningCm: 19.0,
      pantsWaistCm: 88.0,
      pantsWaistAction: PantsWaistAction.SOLTAR,
      markedAt: daysAgo(3),
      sellerConfirmedById: "user-sofia-online",
      customerConfirmedEntry: true,
      sentToTailorAt: daysAgo(2),
      tailorName: "Mestre Antonio",
      sentById: "user-beatriz-operacoes",
      batchManifestId: manifest1.id,
    },
  });

  await prisma.serviceOrderItem.upsert({
    where: { serviceOrderId_itemNumber: { serviceOrderId: os2.id, itemNumber: 1 } },
    update: {
      quantity: 1,
      garmentDescription: "Calca Chino Bege Areia Tam 44",
      adjustmentRequested: "Soltar cintura em 2 cm e fazer barra normal",
      priorImperfection: null,
    },
    create: {
      serviceOrderId: os2.id,
      itemNumber: 1,
      quantity: 1,
      garmentDescription: "Calca Chino Bege Areia Tam 44",
      adjustmentRequested: "Soltar cintura em 2 cm e fazer barra normal",
      priorImperfection: null,
    },
  });

  // OS-0003: Etapa 4 (CQ Aprovado + Via 3 assinada, pronta para Auditoria 08h00 e WhatsApp)
  const os3 = await prisma.serviceOrder.upsert({
    where: { code: "OS-0003" },
    update: {
      unitId: unit.id,
      customerName: "Gustavo Mendonca",
      customerPhone: "(87) 98333-4455",
      sellerId: "user-camila-vendedora",
      sellerPhone: "(87) 99999-0104",
      purchasedAt: daysAgo(5),
      expectedReturnAt: daysAhead(1),
      totalPieces: 1,
      hasPriorImperfection: false,
      generalNotes: "Costura entregue com excelente acabamento.",
      status: OrderStatus.STAGE_4_QC,
      currentLocation: PieceLocation.STORE,
      shirtItemRefs: "1",
      shirtSleeveCm: 64.0,
      shirtWaistCm: 94.0,
      sellerConfirmedById: "user-camila-vendedora",
      customerConfirmedEntry: true,
      sentToTailorAt: daysAgo(4),
      tailorName: "Mestre Antonio",
      sentById: "user-beatriz-operacoes",
      returnedFromTailorAt: daysAgo(1),
      via3SignedReturned: true,
      tailorReturnNotes: "Ajuste executado conforme ficha tecnica.",
      tailorServiceCost: 85.0,
      tailorConfirmedBy: "Mestre Antonio",
      qcReceivedAt: daysAgo(1),
      qcStatus: QcStatus.APPROVED,
      qcCheckedById: "user-marina-auditora",
      qcNotes: "Conferido em mesa de CQ. Medidas exatas.",
      dailyAuditStatus: DailyAuditStatus.PENDING,
      paymentReleased: false,
    },
    create: {
      code: "OS-0003",
      unitId: unit.id,
      customerName: "Gustavo Mendonca",
      customerPhone: "(87) 98333-4455",
      sellerId: "user-camila-vendedora",
      sellerPhone: "(87) 99999-0104",
      purchasedAt: daysAgo(5),
      expectedReturnAt: daysAhead(1),
      totalPieces: 1,
      hasPriorImperfection: false,
      generalNotes: "Costura entregue com excelente acabamento.",
      status: OrderStatus.STAGE_4_QC,
      currentLocation: PieceLocation.STORE,
      shirtItemRefs: "1",
      shirtSleeveCm: 64.0,
      shirtWaistCm: 94.0,
      markedAt: daysAgo(5),
      sellerConfirmedById: "user-camila-vendedora",
      customerConfirmedEntry: true,
      sentToTailorAt: daysAgo(4),
      tailorName: "Mestre Antonio",
      sentById: "user-beatriz-operacoes",
      returnedFromTailorAt: daysAgo(1),
      via3SignedReturned: true,
      tailorReturnNotes: "Ajuste executado conforme ficha tecnica.",
      tailorServiceCost: 85.0,
      tailorConfirmedBy: "Mestre Antonio",
      qcReceivedAt: daysAgo(1),
      qcStatus: QcStatus.APPROVED,
      qcCheckedById: "user-marina-auditora",
      qcNotes: "Conferido em mesa de CQ. Medidas exatas.",
      dailyAuditStatus: DailyAuditStatus.PENDING,
      paymentReleased: false,
    },
  });

  await prisma.serviceOrderItem.upsert({
    where: { serviceOrderId_itemNumber: { serviceOrderId: os3.id, itemNumber: 1 } },
    update: {
      quantity: 1,
      garmentDescription: "Camisa Algodao Egipcio Branca Tam 3",
      adjustmentRequested: "Ajustar cintura e encurtar manga em 1 cm",
      priorImperfection: null,
    },
    create: {
      serviceOrderId: os3.id,
      itemNumber: 1,
      quantity: 1,
      garmentDescription: "Camisa Algodao Egipcio Branca Tam 3",
      adjustmentRequested: "Ajustar cintura e encurtar manga em 1 cm",
      priorImperfection: null,
    },
  });

  // OS-0004: Etapa 4 vendida por Marina Auditora (demonstra trava anti-autoauditoria!)
  const os4 = await prisma.serviceOrder.upsert({
    where: { code: "OS-0004" },
    update: {
      unitId: unit.id,
      customerName: "Lucas Ferreira",
      customerPhone: "(87) 98444-5566",
      sellerId: "user-marina-auditora",
      sellerPhone: "(87) 99999-0103",
      purchasedAt: daysAgo(6),
      expectedReturnAt: daysAgo(1),
      totalPieces: 2,
      hasPriorImperfection: false,
      generalNotes: "Venda realizada pela propria auditora para demonstrar trava de segregacao.",
      status: OrderStatus.STAGE_4_QC,
      currentLocation: PieceLocation.STORE,
      pantsItemRefs: "1, 2",
      pantsLengthCm: 101.0,
      pantsHemType: PantsHemType.NORMAL,
      pantsLegOpeningCm: 18.0,
      sellerConfirmedById: "user-marina-auditora",
      customerConfirmedEntry: true,
      sentToTailorAt: daysAgo(5),
      tailorName: "Mestre Antonio",
      sentById: "user-beatriz-operacoes",
      returnedFromTailorAt: daysAgo(2),
      via3SignedReturned: true,
      tailorReturnNotes: "Duas barras entregues no padrao.",
      tailorServiceCost: 110.0,
      tailorConfirmedBy: "Mestre Antonio",
      qcReceivedAt: daysAgo(2),
      qcStatus: QcStatus.APPROVED,
      qcCheckedById: "user-beatriz-operacoes",
      qcNotes: "Aprovado no CQ pela operacao.",
      dailyAuditStatus: DailyAuditStatus.PENDING,
      paymentReleased: false,
    },
    create: {
      code: "OS-0004",
      unitId: unit.id,
      customerName: "Lucas Ferreira",
      customerPhone: "(87) 98444-5566",
      sellerId: "user-marina-auditora",
      sellerPhone: "(87) 99999-0103",
      purchasedAt: daysAgo(6),
      expectedReturnAt: daysAgo(1),
      totalPieces: 2,
      hasPriorImperfection: false,
      generalNotes: "Venda realizada pela propria auditora para demonstrar trava de segregacao.",
      status: OrderStatus.STAGE_4_QC,
      currentLocation: PieceLocation.STORE,
      pantsItemRefs: "1, 2",
      pantsLengthCm: 101.0,
      pantsHemType: PantsHemType.NORMAL,
      pantsLegOpeningCm: 18.0,
      markedAt: daysAgo(6),
      sellerConfirmedById: "user-marina-auditora",
      customerConfirmedEntry: true,
      sentToTailorAt: daysAgo(5),
      tailorName: "Mestre Antonio",
      sentById: "user-beatriz-operacoes",
      returnedFromTailorAt: daysAgo(2),
      via3SignedReturned: true,
      tailorReturnNotes: "Duas barras entregues no padrao.",
      tailorServiceCost: 110.0,
      tailorConfirmedBy: "Mestre Antonio",
      qcReceivedAt: daysAgo(2),
      qcStatus: QcStatus.APPROVED,
      qcCheckedById: "user-beatriz-operacoes",
      qcNotes: "Aprovado no CQ pela operacao.",
      dailyAuditStatus: DailyAuditStatus.PENDING,
      paymentReleased: false,
    },
  });

  await prisma.serviceOrderItem.upsert({
    where: { serviceOrderId_itemNumber: { serviceOrderId: os4.id, itemNumber: 1 } },
    update: {
      quantity: 1,
      garmentDescription: "Calca Social Azul Marinho Tam 42",
      adjustmentRequested: "Barra normal 101 cm",
      priorImperfection: null,
    },
    create: {
      serviceOrderId: os4.id,
      itemNumber: 1,
      quantity: 1,
      garmentDescription: "Calca Social Azul Marinho Tam 42",
      adjustmentRequested: "Barra normal 101 cm",
      priorImperfection: null,
    },
  });

  await prisma.serviceOrderItem.upsert({
    where: { serviceOrderId_itemNumber: { serviceOrderId: os4.id, itemNumber: 2 } },
    update: {
      quantity: 1,
      garmentDescription: "Calca Social Preta Tam 42",
      adjustmentRequested: "Barra normal 101 cm",
      priorImperfection: null,
    },
    create: {
      serviceOrderId: os4.id,
      itemNumber: 2,
      quantity: 1,
      garmentDescription: "Calca Social Preta Tam 42",
      adjustmentRequested: "Barra normal 101 cm",
      priorImperfection: null,
    },
  });

  for (const order of [os1, os2, os3, os4]) {
    const existingLog = await prisma.auditLog.findFirst({
      where: {
        entityType: "SERVICE_ORDER",
        entityId: order.id,
      },
    });
    if (!existingLog) {
      await prisma.auditLog.create({
        data: {
          entityType: "SERVICE_ORDER",
          entityId: order.id,
          action: "ORDER_SEEDED",
          actorId: order.sellerId,
          newState: {
            code: order.code,
            status: order.status,
            currentLocation: order.currentLocation,
          },
          metadata: { source: "prisma/seed.ts" },
        },
      });
    }
  }

  console.log("Seed MR. WICK OS concluido com sucesso.");
}

main()
  .catch((error) => {
    console.error("Erro ao executar seed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
