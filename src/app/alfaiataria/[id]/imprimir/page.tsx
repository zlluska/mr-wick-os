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
      <div className="no-print editorial-card p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <Link
            href={`/alfaiataria/${order?.code || orderParam}`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9CA8A1] hover:text-[#C6F135] mb-1.5 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Voltar para Ordem de Servico
          </Link>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-[-0.03em] text-[#F4F6F4]">
            Impressao A4: Digita 1 vez, Imprime 3 Vias
          </h1>
          <p className="text-xs text-[#9CA8A1] mt-0.5">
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
              className={`px-3.5 min-h-[40px] rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                viewMode === opt.id
                  ? "bg-[#C6F135] text-[#0A0D0C] border-[#C6F135]"
                  : "bg-white/[0.04] text-[#9CA8A1] border-white/[0.09] hover:border-[#C6F135]/40 hover:text-[#F4F6F4]"
              }`}
            >
              {opt.label}
            </button>
          ))}

          <button
            type="button"
            onClick={() => window.print()}
            disabled={!order}
            className="btn-volt inline-flex items-center gap-2 px-5 min-h-[40px] text-xs uppercase tracking-wider cursor-pointer disabled:opacity-50"
          >
            <Printer className="w-4 h-4" />
            <span>Imprimir Agora</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="p-10 text-center text-sm text-[#9CA8A1]">
          Preparando folhas A4...
        </div>
      ) : error || !order ? (
        <div className="editorial-card p-8 text-center text-sm text-[#FCA5A5]">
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
          <div className="p-8 text-center text-sm text-[#9CA8A1]">
            Carregando templates de impressao...
          </div>
        }
      >
        <PrintOrderContent />
      </Suspense>
    </AppShell>
  );
}
