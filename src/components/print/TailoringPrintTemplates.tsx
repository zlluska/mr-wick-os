"use client";

import React, { useEffect, useState } from "react";
import QRCode from "qrcode";
import {
  ServiceOrder,
  formatCurrencyBRL,
  formatDateBR,
} from "@/components/types";

export type PrintViewMode = "ALL" | "VIA_1" | "VIA_2" | "VIA_3" | "LABEL";

interface TailoringPrintTemplatesProps {
  order: ServiceOrder;
  viewMode: PrintViewMode;
  onQrReady?: () => void;
}

const TEN_ROWS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

function buildRows(order: ServiceOrder) {
  return TEN_ROWS.map((num) => {
    const found = order.items.find((i) => i.itemNumber === num);
    return {
      num,
      quantity: found ? String(found.quantity) : "",
      garment: found ? found.garmentDescription : "",
      adjustment: found ? found.adjustmentRequested : "",
      imperfection: found ? found.priorImperfection || "" : "",
    };
  });
}

function fmtMeasure(val?: number | null): string {
  if (val === null || val === undefined) return "____";
  return `${val} cm`;
}

export default function TailoringPrintTemplates({
  order,
  viewMode,
  onQrReady,
}: TailoringPrintTemplatesProps) {
  const [qrSvg, setQrSvg] = useState<string>("");

  useEffect(() => {
    let cancelled = false;
    async function generateQr() {
      try {
        const origin =
          typeof window !== "undefined"
            ? window.location.origin
            : process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
        const targetUrl = `${origin}/os/${order.code}`;
        const svg = await QRCode.toString(targetUrl, {
          type: "svg",
          margin: 1,
          width: 72,
          color: {
            dark: "#1C1917",
            light: "#FFFFFF",
          },
        });
        if (!cancelled) {
          setQrSvg(svg);
          onQrReady?.();
        }
      } catch {
        if (!cancelled) {
          onQrReady?.();
        }
      }
    }
    generateQr();
    return () => {
      cancelled = true;
    };
  }, [order.code, onQrReady]);

  const rows = buildRows(order);
  const storeAddress =
    order.unit?.address ||
    "Rua Dr. Jose Mariano, 651, Santo Antonio, Garanhuns/PE";
  const storePhone = order.unit?.phone || "(87) 99999-0000";

  const showVia1 = viewMode === "ALL" || viewMode === "VIA_1";
  const showVia2 = viewMode === "ALL" || viewMode === "VIA_2";
  const showVia3 = viewMode === "ALL" || viewMode === "VIA_3";
  const showLabel = viewMode === "ALL" || viewMode === "LABEL";

  return (
    <div className="space-y-8 print:space-y-0">
      {/* VIA 1: COMPROVANTE DO CLIENTE */}
      {showVia1 ? (
        <article className="print-page bg-white border border-[#D6CFC2] shadow-sm p-6 text-[#1C1917] text-[11px] leading-snug">
          <PrintHeader
            viaLabel="VIA 1: COMPROVANTE DO CLIENTE"
            order={order}
            storeAddress={storeAddress}
            storePhone={storePhone}
            qrSvg={qrSvg}
          />

          <CustomerMetaStrip order={order} />

          <ItemsTable rows={rows} />

          <MeasurementsBlock order={order} compact={false} />

          <div className="mt-2.5 border border-[#1C1917]/40 p-2">
            <p className="text-[10px] font-bold uppercase text-[#57534E]">
              Observacoes Gerais e Termo de Conferencia na Entrada
            </p>
            <p className="mt-0.5 min-h-[20px]">
              {order.generalNotes ||
                "Pecas conferidas na presenca do cliente quanto a ajustes solicitados e eventuais imperfeicoes previas."}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-6 mt-5 pt-2">
            <div className="text-center">
              <div className="border-t border-[#1C1917] pt-1 text-[10px]">
                Assinatura do Cliente (Entrada em Loja)
              </div>
            </div>
            <div className="text-center">
              <div className="border-t border-[#1C1917] pt-1 text-[10px]">
                Consultor(a): {order.seller?.name || "Mr. WICK"}
              </div>
            </div>
          </div>

          {/* Recibo de Retirada no rodape */}
          <div className="mt-5 pt-3 border-t-2 border-dashed border-[#1C1917]/50 print-avoid-break">
            <div className="flex items-center justify-between mb-2">
              <span className="font-serif font-bold text-xs uppercase tracking-wider">
                Recibo de Retirada da Peca ({order.code})
              </span>
              <span className="text-[10px] text-[#57534E]">
                Preencher somente na entrega final
              </span>
            </div>
            <div className="grid grid-cols-3 gap-3 text-[10px]">
              <div className="border border-[#1C1917]/40 p-2">
                <span className="block text-[#57534E]">Data da Retirada</span>
                <span className="block mt-3 border-b border-[#1C1917]/40"></span>
              </div>
              <div className="border border-[#1C1917]/40 p-2">
                <span className="block text-[#57534E]">Nome / Documento de quem retirou</span>
                <span className="block mt-3 border-b border-[#1C1917]/40"></span>
              </div>
              <div className="border border-[#1C1917]/40 p-2">
                <span className="block text-[#57534E]">Assinatura de Recebimento</span>
                <span className="block mt-3 border-b border-[#1C1917]/40"></span>
              </div>
            </div>
          </div>
        </article>
      ) : null}

      {/* VIA 2: CONTROLE INTERNO LOJA */}
      {showVia2 ? (
        <article className="print-page bg-white border border-[#D6CFC2] shadow-sm p-6 text-[#1C1917] text-[11px] leading-snug">
          <PrintHeader
            viaLabel="VIA 2: CONTROLE INTERNO LOJA (CADEIA DE CUSTODIA)"
            order={order}
            storeAddress={storeAddress}
            storePhone={storePhone}
            qrSvg={qrSvg}
          />

          <CustomerMetaStrip order={order} />

          <ItemsTable rows={rows} />

          <MeasurementsBlock order={order} compact={true} />

          {/* Blocos das 5 Etapas */}
          <div className="mt-2.5 border border-[#1C1917] p-2.5 space-y-2 print-avoid-break">
            <p className="font-bold text-[10px] uppercase tracking-wider bg-[#F3ECE1] px-2 py-1 border border-[#D6CFC2]">
              Cadeia de Custodia em 5 Etapas (Preenchimento e Conferencia)
            </p>
            <div className="grid grid-cols-2 gap-2 text-[10px]">
              <div className="border border-[#D6CFC2] p-1.5">
                <strong>Etapa 1 (Loja):</strong> Marcado em{" "}
                {formatDateBR(order.markedAt)} | Imperfeicao previa:{" "}
                {order.hasPriorImperfection ? "[X] Sim [ ] Nao" : "[ ] Sim [X] Nao"}
              </div>
              <div className="border border-[#D6CFC2] p-1.5">
                <strong>Etapa 2 (Envio Atelie):</strong> Atelie:{" "}
                {order.tailorName || "______________"} | Romaneio:{" "}
                {order.batchManifest?.code || "_______"}
              </div>
              <div className="border border-[#D6CFC2] p-1.5">
                <strong>Etapa 3 (Retorno Atelie):</strong> Data:{" "}
                {order.returnedFromTailorAt
                  ? formatDateBR(order.returnedFromTailorAt)
                  : "___/___/___"}{" "}
                | Via 3 assinada?{" "}
                {order.via3SignedReturned ? "[X] Sim" : "[ ] Sim [ ] Nao"} | Valor:{" "}
                {order.tailorServiceCost
                  ? formatCurrencyBRL(order.tailorServiceCost)
                  : "R$ ______"}
              </div>
              <div className="border border-[#D6CFC2] p-1.5">
                <strong>Etapa 4 (CQ Loja):</strong>{" "}
                {order.qcStatus === "APPROVED"
                  ? "[X] OK Aprovado"
                  : order.qcStatus === "REPROVED"
                    ? "[X] Retrabalho"
                    : "[ ] OK  [ ] Retrabalho"}{" "}
                | WhatsApp:{" "}
                {order.clientNotifiedAt ? "Enviado" : "[ ] Avisado"}
              </div>
            </div>
            <div className="border border-[#D6CFC2] p-1.5 text-[10px]">
              <strong>Etapa 5 (Entrega Final):</strong> Entregue por:{" "}
              {order.deliveredBy?.name || "______________"} | Recebido por:{" "}
              {order.receivedByName || "____________________"} | Data:{" "}
              {order.deliveredAt ? formatDateBR(order.deliveredAt) : "___/___/___"}
            </div>
          </div>

          {/* Auditoria 08h00 e Supervisao John x Marta */}
          <div className="mt-2.5 grid grid-cols-2 gap-3 print-avoid-break text-[10px]">
            <div className="border border-[#1C1917] p-2">
              <p className="font-bold uppercase">Auditoria Diaria 08h00</p>
              <p className="mt-1">
                Status: <strong>{order.dailyAuditStatus}</strong> | Auditor(a):{" "}
                {order.dailyAuditBy?.name || "__________________"}
              </p>
              <p className="mt-1 text-[#57534E]">
                Proibida autoauditoria pela vendedora da OS.
              </p>
            </div>
            <div className="border border-[#1C1917] p-2">
              <p className="font-bold uppercase">
                Supervisao e Batecao Financeira (John x Marta)
              </p>
              <p className="mt-1">
                [ {order.via3SignedReturned ? "X" : " "} ] Via 3 assinada | [{" "}
                {order.qcStatus === "APPROVED" ? "X" : " "} ] CQ OK | [{" "}
                {order.dailyAuditStatus === "OK" ? "X" : " "} ] Aud. 08h00
              </p>
              <p className="mt-1">
                Visto Supervisao / Financeiro: _______________________
              </p>
            </div>
          </div>
        </article>
      ) : null}

      {/* VIA 3: OS DA COSTUREIRA / ATELIE */}
      {showVia3 ? (
        <article className="print-page bg-white border border-[#D6CFC2] shadow-sm p-6 text-[#1C1917] text-[11px] leading-snug">
          <PrintHeader
            viaLabel="VIA 3: OS DA COSTUREIRA / ATELIE"
            order={order}
            storeAddress={storeAddress}
            storePhone={storePhone}
            qrSvg={qrSvg}
            showHoleMark={true}
          />

          <CustomerMetaStrip order={order} />

          <ItemsTable rows={rows} />

          <MeasurementsBlock order={order} compact={false} />

          {/* Preenchimento Obrigatorio da Costureira / Alfaiate */}
          <div className="mt-3 border-2 border-[#1C1917] p-3 space-y-2.5 print-avoid-break">
            <p className="font-bold text-xs uppercase tracking-wider">
              Preenchimento Obrigatorio da Costureira / Alfaiate
            </p>
            <div className="grid grid-cols-2 gap-3 text-[10px]">
              <div className="border-b border-[#1C1917]/50 pb-1">
                Nome da Costureira / Alfaiate:{" "}
                <span className="font-semibold">
                  {order.tailorName || ""}
                </span>
              </div>
              <div className="border-b border-[#1C1917]/50 pb-1">
                Valor do Servico Combinado: R$ _______________
              </div>
              <div className="border-b border-[#1C1917]/50 pb-1">
                Data de Inicio: ___/___/_____
              </div>
              <div className="border-b border-[#1C1917]/50 pb-1">
                Data de Conclusao / Devolucao: ___/___/_____
              </div>
            </div>
            <div className="border border-[#1C1917]/40 p-2 min-h-[34px] text-[10px]">
              Observacoes Tecnicas do Atelie:
            </div>
            <div className="pt-4 grid grid-cols-2 gap-6 text-center text-[10px]">
              <div className="border-t border-[#1C1917] pt-1">
                Assinatura da Costureira / Alfaiate (Obrigatoria)
              </div>
              <div className="border-t border-[#1C1917] pt-1">
                Conferencia de Retorno na Loja
              </div>
            </div>
          </div>

          <div className="mt-3 bg-[#1C1917] text-[#FAF7F2] px-3 py-2 text-center text-[10px] font-bold uppercase tracking-wider">
            ATENCAO: Esta Via 3 assinada deve retornar junto com a peca e ser grampeada na Via 2 para liberacao do pagamento.
          </div>
        </article>
      ) : null}

      {/* ETIQUETA DE CABIDE / IDENTIFICACAO */}
      {showLabel ? (
        <article className="print-page bg-white border border-[#D6CFC2] shadow-sm p-6 text-[#1C1917]">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#57534E] mb-3 no-print">
            Etiqueta de Cabide / Identificacao (recortar na linha pontilhada)
          </p>
          <div className="max-w-[95mm] border-2 border-dashed border-[#1C1917] p-4 rounded-lg bg-white print-avoid-break">
            <div className="flex items-start justify-between gap-3 border-b border-[#1C1917] pb-2.5">
              <div>
                <p className="font-serif text-lg font-bold tracking-wider">
                  MR. WICK
                </p>
                <p className="text-[9px] italic text-[#57534E]">
                  O classico resiste ao tempo.
                </p>
                <p className="font-mono text-xl font-extrabold mt-1">
                  {order.code}
                </p>
              </div>
              <div className="w-[68px] h-[68px] border border-[#D6CFC2] p-0.5 flex items-center justify-center bg-white shrink-0">
                {qrSvg ? (
                  <div
                    className="w-full h-full [&>svg]:w-full [&>svg]:h-full"
                    dangerouslySetInnerHTML={{ __html: qrSvg }}
                  />
                ) : (
                  <span className="text-[8px] font-mono">QR</span>
                )}
              </div>
            </div>

            <div className="mt-2.5 space-y-1 text-xs">
              <p>
                <span className="text-[10px] uppercase text-[#57534E]">Cliente: </span>
                <strong className="text-sm">{order.customerName}</strong>
              </p>
              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <p>
                  <span className="text-[#57534E]">Pecas: </span>
                  <strong className="font-mono">{order.totalPieces} pc(s)</strong>
                </p>
                <p>
                  <span className="text-[#57534E]">Retorno: </span>
                  <strong className="font-mono">
                    {formatDateBR(order.expectedReturnAt)}
                  </strong>
                </p>
              </div>
              <p className="text-[11px]">
                <span className="text-[#57534E]">Vendedor: </span>
                <strong>{order.seller?.name || "Nao informado"}</strong>
              </p>
              <div className="pt-1.5 border-t border-[#D6CFC2] text-[10px]">
                <span className="font-bold uppercase text-[#57534E] block mb-0.5">
                  Resumo dos Itens:
                </span>
                {order.items.slice(0, 4).map((item) => (
                  <p key={item.itemNumber} className="truncate">
                    #{String(item.itemNumber).padStart(2, "0")} ({item.quantity}x){" "}
                    {item.garmentDescription}
                  </p>
                ))}
                {order.items.length > 4 ? (
                  <p className="italic text-[#57534E]">
                    + {order.items.length - 4} item(ns) na OS
                  </p>
                ) : null}
              </div>
            </div>
          </div>
        </article>
      ) : null}
    </div>
  );
}

function PrintHeader({
  viaLabel,
  order,
  storeAddress,
  storePhone,
  qrSvg,
  showHoleMark = false,
}: {
  viaLabel: string;
  order: ServiceOrder;
  storeAddress: string;
  storePhone: string;
  qrSvg: string;
  showHoleMark?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-3 border-b-2 border-[#1C1917] pb-2.5">
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="font-serif text-2xl font-bold tracking-wider text-[#1C1917]">
            MR. WICK
          </span>
          <span className="px-2 py-0.5 bg-[#1C1917] text-[#FAF7F2] text-[10px] font-bold uppercase tracking-wider">
            {viaLabel}
          </span>
        </div>
        <p className="text-[10px] text-[#44403C] mt-0.5">
          O classico resiste ao tempo. &bull; {storeAddress} &bull; Tel: {storePhone}
        </p>
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        {showHoleMark ? (
          <div className="flex flex-col items-center justify-center mr-1">
            <div className="w-9 h-9 rounded-full border-2 border-dashed border-[#1C1917] flex items-center justify-center text-[8px] font-bold tracking-wider">
              FURO
            </div>
          </div>
        ) : null}

        <div className="border-2 border-[#1C1917] px-3 py-1.5 text-center bg-[#FAF7F2]">
          <span className="block text-[9px] uppercase font-bold text-[#57534E]">
            Ordem de Servico
          </span>
          <span className="font-mono text-lg font-extrabold text-[#1C1917]">
            {order.code}
          </span>
        </div>

        <div className="w-[64px] h-[64px] border border-[#1C1917]/40 p-0.5 flex items-center justify-center bg-white">
          {qrSvg ? (
            <div
              className="w-full h-full [&>svg]:w-full [&>svg]:h-full"
              dangerouslySetInnerHTML={{ __html: qrSvg }}
            />
          ) : (
            <span className="text-[8px] font-mono">QR</span>
          )}
        </div>
      </div>
    </div>
  );
}

function CustomerMetaStrip({ order }: { order: ServiceOrder }) {
  return (
    <div className="grid grid-cols-4 gap-2 mt-2.5 border border-[#1C1917]/40 p-2 bg-[#FAF7F2] text-[10px]">
      <div className="col-span-2">
        <span className="text-[#57534E] uppercase block text-[9px]">Cliente</span>
        <strong className="text-xs">{order.customerName}</strong>
      </div>
      <div>
        <span className="text-[#57534E] uppercase block text-[9px]">WhatsApp</span>
        <strong>{order.customerPhone}</strong>
      </div>
      <div>
        <span className="text-[#57534E] uppercase block text-[9px]">Qtd Total de Pecas</span>
        <strong className="font-mono">{order.totalPieces} pc(s)</strong>
      </div>
      <div className="col-span-2">
        <span className="text-[#57534E] uppercase block text-[9px]">Vendedor(a)</span>
        <strong>{order.seller?.name || "Nao informado"}</strong>
      </div>
      <div>
        <span className="text-[#57534E] uppercase block text-[9px]">Data da Compra</span>
        <strong>{formatDateBR(order.purchasedAt)}</strong>
      </div>
      <div>
        <span className="text-[#57534E] uppercase block text-[9px]">Retorno Previsto</span>
        <strong className="font-mono">{formatDateBR(order.expectedReturnAt)}</strong>
      </div>
    </div>
  );
}

function ItemsTable({
  rows,
}: {
  rows: Array<{
    num: number;
    quantity: string;
    garment: string;
    adjustment: string;
    imperfection: string;
  }>;
}) {
  return (
    <table className="w-full border-collapse mt-2.5 text-[10px]">
      <thead>
        <tr className="bg-[#F3ECE1]">
          <th className="border border-[#1C1917]/50 py-1 px-1.5 w-8 text-center">
            #
          </th>
          <th className="border border-[#1C1917]/50 py-1 px-1.5 w-9 text-center">
            Qtd
          </th>
          <th className="border border-[#1C1917]/50 py-1 px-1.5 text-left">
            Peca (Modelo / Cor / Tam)
          </th>
          <th className="border border-[#1C1917]/50 py-1 px-1.5 text-left">
            Ajuste Solicitado
          </th>
          <th className="border border-[#1C1917]/50 py-1 px-1.5 text-left">
            Imperfeicao Previa / Obs
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.num} className="h-[20px]">
            <td className="border border-[#1C1917]/40 px-1.5 text-center font-mono font-bold">
              {String(r.num).padStart(2, "0")}
            </td>
            <td className="border border-[#1C1917]/40 px-1.5 text-center font-mono">
              {r.quantity}
            </td>
            <td className="border border-[#1C1917]/40 px-1.5">{r.garment}</td>
            <td className="border border-[#1C1917]/40 px-1.5">{r.adjustment}</td>
            <td className="border border-[#1C1917]/40 px-1.5 text-[#44403C]">
              {r.imperfection}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function MeasurementsBlock({
  order,
  compact,
}: {
  order: ServiceOrder;
  compact: boolean;
}) {
  return (
    <div
      className={`mt-2.5 grid grid-cols-2 gap-2.5 text-[10px] print-avoid-break ${
        compact ? "leading-tight" : ""
      }`}
    >
      <div className="border border-[#1C1917]/40 p-2">
        <p className="font-bold uppercase text-[9px] bg-[#F3ECE1] px-1.5 py-0.5 mb-1 border border-[#D6CFC2]">
          Medidas Padrao (cm): Camisa / Paleto
        </p>
        <div className="grid grid-cols-2 gap-x-2 gap-y-0.5">
          <span>Itens n: {order.shirtItemRefs || "____"}</span>
          <span>Manga: {fmtMeasure(order.shirtSleeveCm)}</span>
          <span>Punho: {fmtMeasure(order.shirtCuffCm)}</span>
          <span>Colarinho: {fmtMeasure(order.shirtCollarCm)}</span>
          <span>Cintura: {fmtMeasure(order.shirtWaistCm)}</span>
          <span>Barra Camisa: {fmtMeasure(order.shirtLengthCm)}</span>
        </div>
        <p className="mt-0.5">
          Ombro/Costas/Obs: {order.shirtShoulderNotes || "________________________"}
        </p>
      </div>

      <div className="border border-[#1C1917]/40 p-2">
        <p className="font-bold uppercase text-[9px] bg-[#F3ECE1] px-1.5 py-0.5 mb-1 border border-[#D6CFC2]">
          Medidas Padrao (cm): Calca
        </p>
        <div className="grid grid-cols-2 gap-x-2 gap-y-0.5">
          <span>Itens n: {order.pantsItemRefs || "____"}</span>
          <span>Comp. Barra: {fmtMeasure(order.pantsLengthCm)}</span>
          <span>
            Barra: {order.pantsHemType === "NORMAL" ? "[X]" : "[ ]"} Normal{" "}
            {order.pantsHemType === "ITALIANA" ? "[X]" : "[ ]"} Italiana
          </span>
          <span>Boca Calca: {fmtMeasure(order.pantsLegOpeningCm)}</span>
          <span>Cintura Calca: {fmtMeasure(order.pantsWaistCm)}</span>
          <span>
            Cintura: {order.pantsWaistAction === "APERTAR" ? "[X]" : "[ ]"} Apertar{" "}
            {order.pantsWaistAction === "SOLTAR" ? "[X]" : "[ ]"} Soltar
          </span>
        </div>
      </div>
    </div>
  );
}
