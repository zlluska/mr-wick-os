"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  FileSpreadsheet,
  Printer,
  Send,
} from "lucide-react";
import AppShell from "@/components/AppShell";
import {
  BatchManifestSummary,
  ServiceOrder,
  formatDateBR,
  formatDateTimeBR,
} from "@/components/types";

export default function RomaneioPage() {
  const [eligibleOrders, setEligibleOrders] = useState<ServiceOrder[]>([]);
  const [manifests, setManifests] = useState<BatchManifestSummary[]>([]);
  const [selectedOrderIds, setSelectedOrderIds] = useState<string[]>([]);
  const [tailorName, setTailorName] = useState("Atelie Central (Parceiro)");
  const [notes, setNotes] = useState("");
  const [activeManifest, setActiveManifest] =
    useState<BatchManifestSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const fetchRomaneioData = useCallback(async () => {
    const [ordersRes, manifestsRes] = await Promise.all([
      fetch("/api/tailoring/orders", { cache: "no-store" }),
      fetch("/api/tailoring/manifests", { cache: "no-store" }),
    ]);

    if (ordersRes.ok) {
      const ordersData = (await ordersRes.json()) as {
        orders?: ServiceOrder[];
      };
      const eligible = (ordersData.orders ?? []).filter(
        (o) => o.status === "STAGE_1_ENTRY" || o.status === "REWORK",
      );
      setEligibleOrders(eligible);
    }

    if (manifestsRes.ok) {
      const manifestsData = (await manifestsRes.json()) as {
        manifests?: BatchManifestSummary[];
      };
      const list = manifestsData.manifests ?? [];
      setManifests(list);
      setActiveManifest((prev) => prev ?? list[0] ?? null);
    }
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      await fetchRomaneioData();
    } catch {
      setErrorMsg("Erro ao carregar OSs e romaneios.");
    } finally {
      setLoading(false);
    }
  }, [fetchRomaneioData]);

  useEffect(() => {
    let cancelled = false;
    async function initialFetch() {
      try {
        await fetchRomaneioData();
      } catch {
        if (!cancelled) {
          setErrorMsg("Erro ao carregar OSs e romaneios.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }
    void initialFetch();
    return () => {
      cancelled = true;
    };
  }, [fetchRomaneioData]);

  function toggleOrder(id: string) {
    setSelectedOrderIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  }

  function toggleSelectAll() {
    if (selectedOrderIds.length === eligibleOrders.length) {
      setSelectedOrderIds([]);
    } else {
      setSelectedOrderIds(eligibleOrders.map((o) => o.id));
    }
  }

  async function handleCreateManifest(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (selectedOrderIds.length === 0) {
      setErrorMsg("Selecione pelo menos uma OS na Etapa 1 ou Retrabalho.");
      return;
    }
    if (tailorName.trim().length < 2) {
      setErrorMsg("Informe o nome do atelie ou costureira de destino.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/tailoring/manifests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tailorName: tailorName.trim(),
          orderIds: selectedOrderIds,
          notes: notes.trim() || null,
        }),
      });
      const data = (await res.json()) as {
        manifest?: BatchManifestSummary;
        error?: string;
      };
      if (!res.ok || !data.manifest) {
        setErrorMsg(data.error ?? "Erro ao gerar romaneio.");
        return;
      }

      setActiveManifest(data.manifest);
      setSelectedOrderIds([]);
      setNotes("");
      setSuccessMsg(
        `Romaneio ${data.manifest.code} gerado e OSs movidas para Etapa 2 (No Atelie).`,
      );
      await loadData();
    } catch {
      setErrorMsg("Erro de rede ao gerar romaneio.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AppShell>
      <div className="space-y-6 pb-10">
        {/* Cabecalho */}
        <div className="no-print flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            <Link
              href="/alfaiataria"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9CA8A1] hover:text-[#C6F135] mb-1.5 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Voltar para Ordens de Servico
            </Link>
            <h1 className="text-3xl font-bold tracking-[-0.03em] text-[#F4F6F4]">
              Romaneio de Envio em Lote
            </h1>
            <p className="text-xs text-[#9CA8A1] mt-1">
              Agrupe OSs da Etapa 1 (ou Retrabalho), gere o codigo ROM-XXXX e imprima a folha de protocolo para o portador e atelie.
            </p>
          </div>
          {activeManifest ? (
            <button
              type="button"
              onClick={() => window.print()}
              className="btn-volt inline-flex items-center gap-2 px-5 min-h-[44px] text-xs uppercase tracking-wider cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Imprimir ({activeManifest.code})</span>
            </button>
          ) : null}
        </div>

        {errorMsg ? (
          <div className="no-print flex items-start gap-2.5 p-4 rounded-2xl bg-rose-500/15 border border-rose-400/35 text-sm text-[#FCA5A5]">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        ) : null}

        {successMsg ? (
          <div className="no-print flex items-start gap-2.5 p-4 rounded-2xl bg-emerald-500/15 border border-emerald-400/35 text-sm text-[#34D399]">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <span>{successMsg}</span>
          </div>
        ) : null}

        {/* Formulario de Geracao de Lote (oculto na impressao) */}
        <div className="no-print grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleCreateManifest}
            className="lg:col-span-7 editorial-card p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
              <h2 className="text-lg font-bold tracking-[-0.02em] text-[#F4F6F4]">
                1. Selecionar OSs Prontas para Envio ({eligibleOrders.length})
              </h2>
              {eligibleOrders.length > 0 ? (
                <button
                  type="button"
                  onClick={toggleSelectAll}
                  className="text-xs font-semibold text-[#C6F135] hover:underline cursor-pointer"
                >
                  {selectedOrderIds.length === eligibleOrders.length
                    ? "Desmarcar todas"
                    : "Selecionar todas"}
                </button>
              ) : null}
            </div>

            {loading ? (
              <p className="text-xs text-[#9CA8A1]">Carregando OSs...</p>
            ) : eligibleOrders.length === 0 ? (
              <p className="text-xs text-[#6E7B74] py-4">
                Nenhuma OS aguardando envio na Etapa 1 ou Retrabalho no momento.
              </p>
            ) : (
              <div className="max-h-72 overflow-y-auto divide-y divide-white/[0.06] border border-white/[0.1] rounded-2xl">
                {eligibleOrders.map((os) => {
                  const checked = selectedOrderIds.includes(os.id);
                  return (
                    <label
                      key={os.id}
                      className={`flex items-center justify-between gap-3 p-3.5 cursor-pointer text-xs transition-colors ${
                        checked
                          ? "bg-[#083A18]/65"
                          : "bg-white/[0.02] hover:bg-white/[0.05]"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleOrder(os.id)}
                          className="w-4 h-4 accent-[#C6F135]"
                        />
                        <div className="min-w-0">
                          <p className="font-semibold text-[#F4F6F4] truncate">
                            <span className="font-mono text-[#C6F135]">
                              {os.code}
                            </span>
                            : {os.customerName}
                          </p>
                          <p className="text-[11px] text-[#9CA8A1]">
                            {os.totalPieces} pc(s) | Retorno:{" "}
                            {formatDateBR(os.expectedReturnAt)}
                            {os.status === "REWORK" ? " | RETRABALHO" : ""}
                          </p>
                        </div>
                      </div>
                      <Link
                        href={`/alfaiataria/${os.code}`}
                        className="text-[#C6F135] font-semibold shrink-0 hover:underline"
                      >
                        Ver OS
                      </Link>
                    </label>
                  );
                })}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block text-[10px] font-mono uppercase tracking-[0.14em] text-[#9CA8A1] mb-1.5">
                  Atelie / Costureira Destino *
                </label>
                <input
                  type="text"
                  value={tailorName}
                  onChange={(e) => setTailorName(e.target.value)}
                  className="editorial-input w-full h-11 px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-[10px] font-mono uppercase tracking-[0.14em] text-[#9CA8A1] mb-1.5">
                  Observacoes do Lote
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Ex.: Retirar na sexta-feira as 15h"
                  className="editorial-input w-full h-11 px-3 text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || selectedOrderIds.length === 0}
              className="btn-volt w-full h-12 text-xs uppercase tracking-wider inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-45"
            >
              <Send className="w-4 h-4" />
              <span>
                {submitting
                  ? "Gerando Romaneio..."
                  : `Gerar Romaneio e Enviar ${selectedOrderIds.length} OS(s)`}
              </span>
            </button>
          </form>

          {/* Historico de Romaneios */}
          <div className="lg:col-span-5 editorial-card p-5 sm:p-6 space-y-3">
            <div className="flex items-center gap-2 border-b border-white/[0.08] pb-3">
              <FileSpreadsheet className="w-4 h-4 text-[#C6F135]" />
              <h2 className="text-lg font-bold tracking-[-0.02em] text-[#F4F6F4]">
                Romaneios Emitidos ({manifests.length})
              </h2>
            </div>
            {manifests.length === 0 ? (
              <p className="text-xs text-[#6E7B74] py-4">
                Nenhum romaneio emitido ainda.
              </p>
            ) : (
              <div className="space-y-2.5 max-h-96 overflow-y-auto">
                {manifests.map((m) => {
                  const selected = activeManifest?.id === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setActiveManifest(m)}
                      className={`w-full text-left p-3.5 rounded-2xl border transition-all cursor-pointer ${
                        selected
                          ? "bg-[#083A18]/80 text-[#F4F6F4] border-[#C6F135]"
                          : "bg-white/[0.03] text-[#F4F6F4] border-white/[0.08] hover:border-white/25"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-bold text-sm text-[#C6F135]">
                          {m.code}
                        </span>
                        <span className="text-[11px] font-mono text-[#9CA8A1]">
                          {m.orders?.length ?? 0} OS(s)
                        </span>
                      </div>
                      <p className="text-xs mt-1 font-medium">{m.tailorName}</p>
                      <p className="text-[10px] mt-0.5 text-[#6E7B74]">
                        Enviado em {formatDateTimeBR(m.sentAt)}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Folha A4 do Romaneio Selecionado (Papel Branco para Impressao) */}
        {activeManifest ? (
          <article className="print-page bg-white border border-[#D6CFC2] rounded-2xl print:rounded-none p-6 text-[#1C1917] text-xs shadow-xl">
            <div className="flex items-start justify-between border-b-2 border-[#1C1917] pb-3">
              <div>
                <p className="font-serif text-2xl font-bold tracking-wider">
                  MR. WICK
                </p>
                <p className="text-[11px] text-[#57534E]">
                  Romaneio de Envio ao Atelie / Controle de Lote
                </p>
              </div>
              <div className="border-2 border-[#1C1917] px-4 py-1.5 text-center bg-[#FAF7F2]">
                <span className="block text-[9px] uppercase font-bold text-[#57534E]">
                  Romaneio
                </span>
                <span className="font-mono text-lg font-extrabold">
                  {activeManifest.code}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 mt-3 p-2.5 bg-[#FAF7F2] border border-[#1C1917]/40 text-[11px]">
              <div>
                <span className="text-[#57534E] block text-[9px] uppercase">
                  Atelie / Costureira
                </span>
                <strong>{activeManifest.tailorName}</strong>
              </div>
              <div>
                <span className="text-[#57534E] block text-[9px] uppercase">
                  Data / Hora do Envio
                </span>
                <strong>{formatDateTimeBR(activeManifest.sentAt)}</strong>
              </div>
              <div>
                <span className="text-[#57534E] block text-[9px] uppercase">
                  Enviado por
                </span>
                <strong>{activeManifest.sentBy?.name || "Loja Mr. WICK"}</strong>
              </div>
            </div>

            <table className="w-full border-collapse mt-4 text-[11px]">
              <thead>
                <tr className="bg-[#F3ECE1]">
                  <th className="border border-[#1C1917]/50 py-1.5 px-2 text-left">
                    OS
                  </th>
                  <th className="border border-[#1C1917]/50 py-1.5 px-2 text-left">
                    Cliente
                  </th>
                  <th className="border border-[#1C1917]/50 py-1.5 px-2 text-center">
                    Pecas
                  </th>
                  <th className="border border-[#1C1917]/50 py-1.5 px-2 text-left">
                    Resumo dos Itens
                  </th>
                  <th className="border border-[#1C1917]/50 py-1.5 px-2 text-left">
                    Retorno Previsto
                  </th>
                  <th className="border border-[#1C1917]/50 py-1.5 px-2 text-center">
                    Via 3 ok?
                  </th>
                </tr>
              </thead>
              <tbody>
                {(activeManifest.orders ?? []).map((os) => (
                  <tr key={os.id}>
                    <td className="border border-[#1C1917]/40 py-1.5 px-2 font-mono font-bold">
                      {os.code}
                    </td>
                    <td className="border border-[#1C1917]/40 py-1.5 px-2">
                      {os.customerName}
                    </td>
                    <td className="border border-[#1C1917]/40 py-1.5 px-2 text-center font-mono">
                      {os.totalPieces}
                    </td>
                    <td className="border border-[#1C1917]/40 py-1.5 px-2">
                      {(os.items ?? [])
                        .map((i) => `${i.quantity}x ${i.garmentDescription}`)
                        .join("; ") || "Conforme Via 3"}
                    </td>
                    <td className="border border-[#1C1917]/40 py-1.5 px-2 font-mono">
                      {formatDateBR(os.expectedReturnAt)}
                    </td>
                    <td className="border border-[#1C1917]/40 py-1.5 px-2 text-center">
                      [ ]
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {activeManifest.notes ? (
              <p className="mt-3 text-[11px] border border-[#1C1917]/40 p-2">
                <strong>Observacoes:</strong> {activeManifest.notes}
              </p>
            ) : null}

            <div className="grid grid-cols-3 gap-6 mt-8 pt-4 text-center text-[10px]">
              <div className="border-t border-[#1C1917] pt-1">
                Responsavel Envio (Loja)
              </div>
              <div className="border-t border-[#1C1917] pt-1">
                Portador / Motoboy
              </div>
              <div className="border-t border-[#1C1917] pt-1">
                Recebimento no Atelie
              </div>
            </div>
          </article>
        ) : null}
      </div>
    </AppShell>
  );
}
