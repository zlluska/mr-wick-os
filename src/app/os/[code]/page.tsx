"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  KeyRound,
  MapPin,
  Printer,
  QrCode,
  Scissors,
} from "lucide-react";
import { BrandLockup } from "@/components/BrandMark";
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
    <div className="min-h-screen bg-[#F6F4EE] flex flex-col justify-center py-8 px-4">
      <div className="max-w-lg w-full mx-auto atelier-card-strong overflow-hidden">
        <div className="bg-[#EDE8DC] border-b-[1.5px] border-[#16211A] px-6 py-4 flex items-center justify-between">
          <BrandLockup subtitle="Consulta Rapida por QR Code" compact />
          <div className="w-10 h-10 rounded-xl bg-white border-[1.5px] border-[#16211A] flex items-center justify-center">
            <QrCode className="w-5 h-5 text-[#083A18]" />
          </div>
        </div>

        <div className="p-6 bg-white">
          {loading ? (
            <p className="text-sm text-[#516056] text-center py-6">
              Consultando OS{" "}
              <span className="font-mono font-bold text-[#083A18]">{code}</span>
              ...
            </p>
          ) : needsAuth ? (
            <div className="text-center space-y-5 py-4">
              <div className="w-12 h-12 rounded-2xl bg-[#083A18] border-[1.5px] border-[#16211A] flex items-center justify-center mx-auto">
                <KeyRound className="w-6 h-6 text-[#D9F25C]" />
              </div>
              <div>
                <h1 className="font-display text-xl font-bold text-[#16211A]">
                  Acesso de Operador Necessario
                </h1>
                <p className="text-xs text-[#516056] mt-1.5 leading-relaxed">
                  Para proteger dados dos clientes (LGPD), identifique-se com seu PIN para visualizar a OS{" "}
                  <strong className="font-mono text-[#083A18]">{code}</strong>.
                </p>
              </div>
              <Link
                href="/login"
                className="btn-forest inline-flex items-center gap-2 px-6 py-3 text-xs"
              >
                <KeyRound className="w-4 h-4 text-[#D9F25C]" />
                <span>Entrar com PIN do Colaborador</span>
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
                className="inline-block text-xs font-bold text-[#083A18] hover:underline"
              >
                Ir para listagem de OSs
              </Link>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="font-mono text-2xl font-extrabold text-[#083A18]">
                    {order.code}
                  </span>
                  <h1 className="font-display text-xl font-bold text-[#16211A] mt-0.5">
                    {order.customerName}
                  </h1>
                  <p className="text-xs text-[#76847B]">{order.customerPhone}</p>
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-semibold border ${statusBadgeStyle(
                    order.status,
                  )}`}
                >
                  {ORDER_STATUS_LABELS[order.status]}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 bg-[#F6F4EE] p-4 rounded-2xl border border-[#CFC7B5] text-xs">
                <div>
                  <span className="text-[10px] font-mono uppercase text-[#76847B] block">
                    Localizacao da Peca
                  </span>
                  <strong className="inline-flex items-center gap-1 text-[#16211A] mt-1">
                    <MapPin className="w-3.5 h-3.5 text-[#083A18]" />
                    {LOCATION_LABELS[order.currentLocation]}
                  </strong>
                </div>
                <div>
                  <span className="text-[10px] font-mono uppercase text-[#76847B] block">
                    Retorno Previsto
                  </span>
                  <strong
                    className={`mt-1 block font-mono ${
                      isOrderOverdue(order)
                        ? "text-[#991B1B]"
                        : "text-[#16211A]"
                    }`}
                  >
                    {formatDateBR(order.expectedReturnAt)}
                    {isOrderOverdue(order) ? " (Atrasada)" : ""}
                  </strong>
                </div>
                <div>
                  <span className="text-[10px] font-mono uppercase text-[#76847B] block">
                    Quantidade
                  </span>
                  <strong className="inline-flex items-center gap-1 mt-1 text-[#16211A]">
                    <Scissors className="w-3.5 h-3.5 text-[#083A18]" />
                    {order.totalPieces} peca(s)
                  </strong>
                </div>
                <div>
                  <span className="text-[10px] font-mono uppercase text-[#76847B] block">
                    CQ / Auditoria 08h00
                  </span>
                  <strong className="inline-flex items-center gap-1 mt-1 text-[#16211A]">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#083A18]" />
                    CQ: {order.qcStatus} | 08h: {order.dailyAuditStatus}
                  </strong>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <Link
                  href={`/alfaiataria/${order.code}`}
                  className="btn-forest flex-1 h-12 text-xs inline-flex items-center justify-center gap-2"
                >
                  <span>Abrir Detalhes Completos</span>
                  <ArrowUpRight className="w-4 h-4" />
                </Link>
                <Link
                  href={`/alfaiataria/${order.code}/imprimir`}
                  className="btn-paper h-12 px-5 text-xs inline-flex items-center justify-center gap-2"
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
