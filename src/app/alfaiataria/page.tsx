"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  FileSpreadsheet,
  Lock,
  Plus,
  Printer,
  Search,
  Scissors,
  Unlock,
} from "lucide-react";
import AppShell from "@/components/AppShell";
import {
  DAILY_AUDIT_LABELS,
  ORDER_STATUS_LABELS,
  OrderStatus,
  ServiceOrder,
  formatCurrencyBRL,
  formatDateBR,
  isOrderOverdue,
  statusBadgeStyle,
} from "@/components/types";

type QuickTab = "all" | "audit08h" | "finance" | "overdue";

function TailoringListContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const activeTab = (searchParams.get("tab") as QuickTab) || "all";
  const statusFilter = searchParams.get("status") || "";

  const [searchInput, setSearchInput] = useState<string>("");
  const [appliedSearch, setAppliedSearch] = useState<string>("");
  const [orders, setOrders] = useState<ServiceOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function runFetch() {
      try {
        const params = new URLSearchParams();
        if (statusFilter) params.set("status", statusFilter);
        if (appliedSearch.trim()) params.set("search", appliedSearch.trim());
        if (activeTab === "audit08h") params.set("auditPending", "true");
        if (activeTab === "finance") params.set("paymentBlocked", "true");
        if (activeTab === "overdue") params.set("overdue", "true");

        const res = await fetch(`/api/tailoring/orders?${params.toString()}`, {
          cache: "no-store",
        });
        if (!res.ok) {
          const body = (await res.json().catch(() => ({}))) as { error?: string };
          if (!cancelled) {
            setError(body.error ?? "Erro ao buscar ordens de servico.");
          }
          return;
        }
        const data = (await res.json()) as { orders?: ServiceOrder[] };
        if (!cancelled) {
          setError(null);
          setOrders(data.orders ?? []);
        }
      } catch {
        if (!cancelled) {
          setError("Falha de rede ao carregar ordens de servico.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }
    void runFetch();
    return () => {
      cancelled = true;
    };
  }, [activeTab, statusFilter, appliedSearch]);

  function updateQuery(tab: QuickTab, status: string) {
    setLoading(true);
    const params = new URLSearchParams();
    if (tab !== "all") params.set("tab", tab);
    if (status) params.set("status", status);
    const qs = params.toString();
    router.replace(qs ? `/alfaiataria?${qs}` : "/alfaiataria");
  }

  function selectTab(tab: QuickTab) {
    updateQuery(tab, statusFilter);
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setAppliedSearch(searchInput);
  }

  return (
    <div className="space-y-5">
      {/* Cabecalho */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#A68A5B]">
            Modulo 7: Alfaiataria e Ajustes
          </p>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1C1917] mt-0.5">
            Ordens de Servico (OS)
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/alfaiataria/romaneio"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-[#D6CFC2] bg-[#F3ECE1] hover:bg-[#e9dfd0] text-xs font-semibold text-[#1C1917]"
          >
            <FileSpreadsheet className="w-4 h-4 text-[#A68A5B]" />
            Gerar Romaneio
          </Link>
          <Link
            href="/alfaiataria/nova"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#1C1917] hover:bg-[#292524] text-[#FAF7F2] text-xs font-semibold shadow-xs"
          >
            <Plus className="w-4 h-4 text-[#A68A5B]" />
            + Nova OS
          </Link>
        </div>
      </div>

      {/* Abas Rapidas */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: "all", label: "Todas" },
            { id: "audit08h", label: "Auditoria 08h00" },
            { id: "finance", label: "Batecao Financeira" },
            { id: "overdue", label: "Atrasadas" },
          ] as { id: QuickTab; label: string }[]
        ).map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => selectTab(tab.id)}
              className={`px-4 py-2 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                active
                  ? "bg-[#1C1917] text-[#FAF7F2] border-[#1C1917]"
                  : "bg-white text-[#57534E] border-[#D6CFC2] hover:border-[#A68A5B]"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Filtros e Busca */}
      <div className="bg-white border border-[#D6CFC2] rounded-xl p-4 flex flex-col md:flex-row gap-3">
        <form onSubmit={handleSearchSubmit} className="flex-1 flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#78716C] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Buscar por OS (ex.: OS-0001), nome do cliente ou telefone..."
              className="w-full h-10 pl-9 pr-3 rounded-lg border border-[#D6CFC2] bg-[#FAF7F2] text-sm focus:outline-none focus:border-[#A68A5B]"
            />
          </div>
          <button
            type="submit"
            className="px-4 h-10 rounded-lg bg-[#1C1917] text-[#FAF7F2] text-xs font-semibold cursor-pointer"
          >
            Buscar
          </button>
        </form>

        <select
          value={statusFilter}
          onChange={(e) => updateQuery(activeTab, e.target.value)}
          aria-label="Filtrar por etapa"
          className="h-10 px-3 rounded-lg border border-[#D6CFC2] bg-[#FAF7F2] text-sm text-[#1C1917] focus:outline-none focus:border-[#A68A5B]"
        >
          <option value="">Todas as etapas</option>
          {(Object.keys(ORDER_STATUS_LABELS) as OrderStatus[]).map((st) => (
            <option key={st} value={st}>
              {ORDER_STATUS_LABELS[st]}
            </option>
          ))}
        </select>
      </div>

      {error ? (
        <div className="p-4 rounded-xl bg-[#FEE2E2] border border-[#991B1B]/30 text-sm text-[#991B1B]">
          {error}
        </div>
      ) : null}

      {/* Lista Responsiva */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-24 rounded-xl bg-[#F3ECE1] border border-[#D6CFC2] animate-pulse"
            />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="bg-white border border-[#D6CFC2] rounded-2xl p-10 text-center">
          <Scissors className="w-8 h-8 text-[#A68A5B] mx-auto mb-2" />
          <p className="font-serif text-lg font-semibold text-[#1C1917]">
            Nenhuma Ordem de Servico encontrada
          </p>
          <p className="text-xs text-[#78716C] mt-1">
            Ajuste os filtros ou registre uma nova OS no balcao.
          </p>
          <Link
            href="/alfaiataria/nova"
            className="inline-flex items-center gap-1.5 mt-4 px-4 py-2.5 rounded-lg bg-[#1C1917] text-[#FAF7F2] text-xs font-semibold"
          >
            <Plus className="w-4 h-4 text-[#A68A5B]" />
            Criar Nova OS
          </Link>
        </div>
      ) : (
        <>
          {/* Tabela Desktop */}
          <div className="hidden lg:block bg-white border border-[#D6CFC2] rounded-2xl overflow-hidden shadow-xs">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F3ECE1] border-b border-[#D6CFC2] text-[11px] font-semibold uppercase tracking-wider text-[#57534E]">
                  <th className="py-3 px-4">OS</th>
                  <th className="py-3 px-4">Cliente</th>
                  <th className="py-3 px-4">Pecas</th>
                  <th className="py-3 px-4">Vendedor</th>
                  <th className="py-3 px-4">Retorno Previsto</th>
                  <th className="py-3 px-4">Etapa</th>
                  <th className="py-3 px-4">Auditoria / Fin.</th>
                  <th className="py-3 px-4 text-right">Acoes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3ECE1] text-sm">
                {orders.map((os) => {
                  const overdue = isOrderOverdue(os);
                  return (
                    <tr key={os.id} className="hover:bg-[#FAF7F2]/80">
                      <td className="py-3 px-4 font-mono font-bold text-[#1C1917]">
                        <Link
                          href={`/alfaiataria/${os.code}`}
                          className="hover:text-[#A68A5B]"
                        >
                          {os.code}
                        </Link>
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-semibold text-[#1C1917]">
                          {os.customerName}
                        </p>
                        <p className="text-xs text-[#78716C]">
                          {os.customerPhone}
                        </p>
                      </td>
                      <td className="py-3 px-4 font-mono text-xs">
                        {os.totalPieces} pc(s)
                      </td>
                      <td className="py-3 px-4 text-xs text-[#44403C]">
                        {os.seller?.name ?? "Nao informado"}
                      </td>
                      <td className="py-3 px-4 text-xs">
                        <span
                          className={
                            overdue
                              ? "text-[#991B1B] font-semibold inline-flex items-center gap-1"
                              : "text-[#44403C]"
                          }
                        >
                          {overdue ? (
                            <AlertTriangle className="w-3.5 h-3.5" />
                          ) : null}
                          {formatDateBR(os.expectedReturnAt)}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold border ${statusBadgeStyle(
                            os.status
                          )}`}
                        >
                          {ORDER_STATUS_LABELS[os.status]}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex flex-col gap-1 text-[11px]">
                          <span className="inline-flex items-center gap-1 text-[#44403C]">
                            <ClipboardCheck className="w-3.5 h-3.5 text-[#A68A5B]" />
                            08h00: {DAILY_AUDIT_LABELS[os.dailyAuditStatus]}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[#44403C]">
                            {os.paymentReleased ? (
                              <>
                                <Unlock className="w-3.5 h-3.5 text-[#1F6E4A]" />
                                <span className="text-[#1F6E4A] font-medium">
                                  Pago ({formatCurrencyBRL(os.tailorServiceCost)})
                                </span>
                              </>
                            ) : (
                              <>
                                <Lock className="w-3.5 h-3.5 text-[#B45309]" />
                                <span>Travado</span>
                              </>
                            )}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <Link
                            href={`/alfaiataria/${os.code}/imprimir`}
                            className="p-2 rounded-lg border border-[#D6CFC2] bg-[#FAF7F2] hover:bg-[#F3ECE1] text-[#1C1917]"
                            title="Imprimir 3 Vias"
                          >
                            <Printer className="w-4 h-4" />
                          </Link>
                          <Link
                            href={`/alfaiataria/${os.code}`}
                            className="px-3 py-1.5 rounded-lg bg-[#1C1917] text-[#FAF7F2] text-xs font-semibold hover:bg-[#292524]"
                          >
                            Abrir
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Cards Tablet / Mobile */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 lg:hidden">
            {orders.map((os) => {
              const overdue = isOrderOverdue(os);
              return (
                <div
                  key={os.id}
                  className="bg-white border border-[#D6CFC2] rounded-xl p-4 space-y-3 shadow-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-mono text-sm font-bold text-[#1C1917]">
                        {os.code}
                      </span>
                      <h3 className="font-semibold text-base text-[#1C1917]">
                        {os.customerName}
                      </h3>
                      <p className="text-xs text-[#78716C]">{os.customerPhone}</p>
                    </div>
                    <span
                      className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold border ${statusBadgeStyle(
                        os.status
                      )}`}
                    >
                      {ORDER_STATUS_LABELS[os.status]}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs text-[#57534E] bg-[#FAF7F2] p-2.5 rounded-lg border border-[#F3ECE1]">
                    <div>
                      <span className="block text-[10px] uppercase">Pecas</span>
                      <strong className="text-[#1C1917]">{os.totalPieces} pc(s)</strong>
                    </div>
                    <div>
                      <span className="block text-[10px] uppercase">Retorno</span>
                      <strong
                        className={overdue ? "text-[#991B1B]" : "text-[#1C1917]"}
                      >
                        {formatDateBR(os.expectedReturnAt)}
                      </strong>
                    </div>
                    <div>
                      <span className="block text-[10px] uppercase">Auditoria 08h00</span>
                      <strong className="inline-flex items-center gap-1">
                        {os.dailyAuditStatus === "OK" ? (
                          <CheckCircle2 className="w-3 h-3 text-[#1F6E4A]" />
                        ) : null}
                        {DAILY_AUDIT_LABELS[os.dailyAuditStatus]}
                      </strong>
                    </div>
                    <div>
                      <span className="block text-[10px] uppercase">Financeiro</span>
                      <strong>
                        {os.paymentReleased ? "Liberado" : "Travado"}
                      </strong>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2">
                    <Link
                      href={`/alfaiataria/${os.code}/imprimir`}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-[#D6CFC2] bg-[#FAF7F2] text-xs font-semibold text-[#1C1917]"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      Imprimir
                    </Link>
                    <Link
                      href={`/alfaiataria/${os.code}`}
                      className="inline-flex items-center gap-1 px-4 py-2 rounded-lg bg-[#1C1917] text-[#FAF7F2] text-xs font-semibold"
                    >
                      Gerenciar OS
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

export default function TailoringListPage() {
  return (
    <AppShell>
      <Suspense
        fallback={
          <div className="p-8 text-center text-sm text-[#57534E]">
            Carregando fila de alfaiataria...
          </div>
        }
      >
        <TailoringListContent />
      </Suspense>
    </AppShell>
  );
}
