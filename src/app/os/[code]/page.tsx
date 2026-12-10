"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  KeyRound,
  MapPin,
  Printer,
  QrCode,
  Scissors,
} from "lucide-react";
import {
  LOCATION_LABELS,
  ORDER_STATUS_LABELS,
  ServiceOrder,
  formatDateBR,
  isOrderOverdue,
  statusBadgeStyle,
} from "@/components/types";

export default function QrOrderTrackingPage() {
  const params = useParams<{ code: string }>();
  const code = params?.code ?? "";

  const [order, setOrder] = useState<ServiceOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [needsAuth, setNeedsAuth] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (!code) return;
      setLoading(true);
      try {
        const res = await fetch(
          `/api/tailoring/orders/${encodeURIComponent(code)}`,
          { cache: "no-store" },
        );
        if (res.status === 401) {
          if (!cancelled) setNeedsAuth(true);
          return;
        }
        const data = (await res.json()) as {
          order?: ServiceOrder;
          error?: string;
        };
        if (!res.ok || !data.order) {
          if (!cancelled) setError(data.error ?? "OS nao encontrada.");
          return;
        }
        if (!cancelled) setOrder(data.order);
      } catch {
        if (!cancelled) setError("Erro ao consultar QR Code.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [code]);

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#1C1917] flex flex-col justify-center py-8 px-4">
      <div className="max-w-lg w-full mx-auto bg-white border border-[#D6CFC2] rounded-2xl shadow-sm overflow-hidden">
        <div className="bg-[#1C1917] text-[#FAF7F2] px-6 py-4 flex items-center justify-between">
          <div>
            <p className="font-serif text-xl font-bold tracking-wider text-[#FAF7F2]">
              MR. WICK OS
            </p>
            <p className="text-[11px] italic text-[#A68A5B]">
              Consulta Rapida por QR Code
            </p>
          </div>
          <QrCode className="w-7 h-7 text-[#A68A5B]" />
        </div>

        <div className="p-6">
          {loading ? (
            <p className="text-sm text-[#57534E] text-center py-6">
              Consultando OS <span className="font-mono font-bold">{code}</span>...
            </p>
          ) : needsAuth ? (
            <div className="text-center space-y-4 py-4">
              <KeyRound className="w-10 h-10 text-[#A68A5B] mx-auto" />
              <div>
                <h1 className="font-serif text-xl font-semibold text-[#1C1917]">
                  Acesso de Operador Necessario
                </h1>
                <p className="text-xs text-[#57534E] mt-1">
                  Para proteger dados dos clientes (LGPD), identifique-se com seu PIN para visualizar a OS{" "}
                  <strong className="font-mono">{code}</strong>.
                </p>
              </div>
              <Link
                href="/login"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#1C1917] text-[#FAF7F2] text-xs font-semibold"
              >
                <KeyRound className="w-4 h-4 text-[#A68A5B]" />
                Entrar com PIN do Colaborador
              </Link>
            </div>
          ) : error || !order ? (
            <div className="text-center space-y-3 py-4">
              <AlertCircle className="w-9 h-9 text-[#991B1B] mx-auto" />
              <p className="text-sm font-semibold text-[#991B1B]">
                {error ?? "Ordem de Servico nao encontrada."}
              </p>
              <Link
                href="/alfaiataria"
                className="inline-block text-xs font-semibold text-[#A68A5B] hover:underline"
              >
                Ir para listagem de OSs
              </Link>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="font-mono text-2xl font-extrabold text-[#1C1917]">
                    {order.code}
                  </span>
                  <h1 className="text-lg font-semibold text-[#1C1917] mt-0.5">
                    {order.customerName}
                  </h1>
                  <p className="text-xs text-[#78716C]">{order.customerPhone}</p>
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-semibold border ${statusBadgeStyle(
                    order.status,
                  )}`}
                >
                  {ORDER_STATUS_LABELS[order.status]}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 bg-[#FAF7F2] p-4 rounded-xl border border-[#D6CFC2] text-xs">
                <div>
                  <span className="text-[#78716C] block">Localizacao da Peca</span>
                  <strong className="inline-flex items-center gap-1 text-[#1C1917] mt-0.5">
                    <MapPin className="w-3.5 h-3.5 text-[#A68A5B]" />
                    {LOCATION_LABELS[order.currentLocation]}
                  </strong>
                </div>
                <div>
                  <span className="text-[#78716C] block">Retorno Previsto</span>
                  <strong
                    className={`mt-0.5 block font-mono ${
                      isOrderOverdue(order) ? "text-[#991B1B]" : "text-[#1C1917]"
                    }`}
                  >
                    {formatDateBR(order.expectedReturnAt)}
                    {isOrderOverdue(order) ? " (Atrasada)" : ""}
                  </strong>
                </div>
                <div>
                  <span className="text-[#78716C] block">Quantidade</span>
                  <strong className="inline-flex items-center gap-1 mt-0.5">
                    <Scissors className="w-3.5 h-3.5 text-[#A68A5B]" />
                    {order.totalPieces} peca(s)
                  </strong>
                </div>
                <div>
                  <span className="text-[#78716C] block">CQ / Auditoria 08h00</span>
                  <strong className="inline-flex items-center gap-1 mt-0.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#1F6E4A]" />
                    CQ: {order.qcStatus} | 08h: {order.dailyAuditStatus}
                  </strong>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <Link
                  href={`/alfaiataria/${order.code}`}
                  className="flex-1 h-11 rounded-xl bg-[#1C1917] hover:bg-[#292524] text-[#FAF7F2] text-xs font-semibold inline-flex items-center justify-center gap-2"
                >
                  <span>Abrir Detalhes Completos</span>
                  <ArrowRight className="w-4 h-4 text-[#A68A5B]" />
                </Link>
                <Link
                  href={`/alfaiataria/${order.code}/imprimir`}
                  className="h-11 px-4 rounded-xl border border-[#D6CFC2] bg-[#F3ECE1] text-[#1C1917] text-xs font-semibold inline-flex items-center justify-center gap-2"
                >
                  <Printer className="w-4 h-4" />
                  <span>Imprimir</span>
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
