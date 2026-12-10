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
      <div className="no-print bg-white border border-[#D6CFC2] rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <Link
            href={`/alfaiataria/${order?.code || orderParam}`}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#57534E] hover:text-[#1C1917] mb-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Voltar para Ordem de Servico
          </Link>
          <h1 className="font-serif text-xl sm:text-2xl font-semibold text-[#1C1917]">
            Motor de Impressao A4: Digita 1 vez, Imprime 3 Vias
          </h1>
          <p className="text-xs text-[#57534E]">
            {order
              ? `${order.code} (${order.customerName}) | Formato A4 com QR Code integrado`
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
              className={`px-3 py-2 rounded-lg text-xs font-semibold border cursor-pointer ${
                viewMode === opt.id
                  ? "bg-[#1C1917] text-[#FAF7F2] border-[#1C1917]"
                  : "bg-[#FAF7F2] text-[#57534E] border-[#D6CFC2] hover:border-[#A68A5B]"
              }`}
            >
              {opt.label}
            </button>
          ))}

          <button
            type="button"
            onClick={() => window.print()}
            disabled={!order}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#A68A5B] hover:bg-[#95794d] text-[#1C1917] text-xs font-bold shadow-xs cursor-pointer disabled:opacity-50"
          >
            <Printer className="w-4 h-4" />
            Imprimir Agora
          </button>
        </div>
      </div>

      {loading ? (
        <div className="p-10 text-center text-sm text-[#57534E]">
          Preparando folhas A4...
        </div>
      ) : error || !order ? (
        <div className="bg-white border border-[#D6CFC2] rounded-2xl p-8 text-center text-sm text-[#991B1B]">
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
          <div className="p-8 text-center text-sm text-[#57534E]">
            Carregando templates de impressao...
          </div>
        }
      >
        <PrintOrderContent />
      </Suspense>
    </AppShell>
  );
}
