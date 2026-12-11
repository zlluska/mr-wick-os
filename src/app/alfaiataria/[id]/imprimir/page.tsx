"use client";

import React, { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { ArrowLeft, Printer } from "lucide-react";
import AppShell from "@/components/AppShell";
import TailoringPrintTemplates, {
  PrintViewMode,
} from "@/components/print/TailoringPrintTemplates";
import { ServiceOrder } from "@/components/types";

function PrintOrderContent() {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const orderParam = params?.id ?? "";
  const autoprint = searchParams.get("autoprint") === "1";

  const [order, setOrder] = useState<ServiceOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<PrintViewMode>("ALL");
  const printedOnceRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (!orderParam) return;
      setLoading(true);
      try {
        const res = await fetch(
          `/api/tailoring/orders/${encodeURIComponent(orderParam)}`,
          { cache: "no-store" },
        );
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
        if (!cancelled) setError("Erro ao carregar OS para impressao.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [orderParam]);

  const handleQrReady = useCallback(() => {
    if (autoprint && !printedOnceRef.current) {
      printedOnceRef.current = true;
      setTimeout(() => {
        window.print();
      }, 250);
    }
  }, [autoprint]);

  return (
    <div className="space-y-6">
      {/* Barra de controle (oculta na impressao) */}
      <div className="no-print atelier-card-strong p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <Link
            href={`/alfaiataria/${order?.code || orderParam}`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#516056] hover:text-[#083A18] mb-1.5 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Voltar para Ordem de Servico
          </Link>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-[-0.02em] text-[#16211A]">
            Impressao A4: Digita 1 vez, Imprime 3 Vias
          </h1>
          <p className="text-xs text-[#516056] mt-0.5">
            {order
              ? `${order.code} (${order.customerName}) | Papel A4 branco com QR Code integrado`
              : "Carregando dados da OS..."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: "ALL", label: "Todas (3 Vias + Etiqueta)" },
              { id: "VIA_1", label: "Via 1 (Cliente)" },
              { id: "VIA_2", label: "Via 2 (Loja)" },
              { id: "VIA_3", label: "Via 3 (Costureira)" },
              { id: "LABEL", label: "Etiqueta Cabide" },
            ] as { id: PrintViewMode; label: string }[]
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setViewMode(opt.id)}
              className={`px-3.5 min-h-[40px] rounded-full text-xs font-semibold border-[1.5px] transition-all cursor-pointer ${
                viewMode === opt.id
                  ? "bg-[#D9F25C] text-[#16211A] border-[#16211A] shadow-[2px_2px_0px_#16211A]"
                  : "bg-white text-[#516056] border-[#CFC7B5] hover:border-[#16211A] hover:text-[#16211A]"
              }`}
            >
              {opt.label}
            </button>
          ))}

          <button
            type="button"
            onClick={() => window.print()}
            disabled={!order}
            className="btn-forest inline-flex items-center gap-2 px-5 min-h-[40px] text-xs cursor-pointer disabled:opacity-50"
          >
            <Printer className="w-4 h-4 text-[#D9F25C]" />
            <span>Imprimir Agora</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="p-10 text-center text-sm text-[#516056]">
          Preparando folhas A4...
        </div>
      ) : error || !order ? (
        <div className="atelier-card p-8 text-center text-sm text-[#991B1B]">
          {error ?? "Ordem de Servico nao encontrada."}
        </div>
      ) : (
        <TailoringPrintTemplates
          order={order}
          viewMode={viewMode}
          onQrReady={handleQrReady}
        />
      )}
    </div>
  );
}

export default function TailoringPrintPage() {
  return (
    <AppShell>
      <Suspense
        fallback={
          <div className="p-8 text-center text-sm text-[#516056]">
            Carregando templates de impressao...
          </div>
        }
      >
        <PrintOrderContent />
      </Suspense>
    </AppShell>
  );
}
