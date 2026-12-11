"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  ClipboardCheck,
  FileSpreadsheet,
  Lock,
  Plus,
  Printer,
  Scissors,
  Search,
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
    <div className="space-y-6">
      {/* Cabecalho */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <span className="inline-block px-3 py-0.5 rounded-full bg-[#D9F25C] border border-[#16211A] text-[11px] font-mono font-bold text-[#16211A] mb-2">
            Alfaiataria e Ajustes
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-[-0.03em] text-[#16211A]">
            Ordens de Servico
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/alfaiataria/romaneio"
            className="btn-paper inline-flex items-center gap-2 px-4 min-h-[44px] text-xs"
          >
            <FileSpreadsheet className="w-4 h-4 text-[#083A18]" />
            <span>Gerar Romaneio</span>
          </Link>
          <Link
            href="/alfaiataria/nova"
            className="btn-forest inline-flex items-center gap-2 px-5 min-h-[44px] text-xs"
          >
            <Plus className="w-4 h-4 text-[#D9F25C]" />
            <span>Nova OS</span>
            <ArrowUpRight className="w-4 h-4" />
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
              className={`px-4 min-h-[40px] rounded-full text-xs font-semibold border-[1.5px] transition-all cursor-pointer ${
                active
                  ? "bg-[#083A18] text-[#F6F4EE] border-[#16211A] shadow-[2px_2px_0px_#16211A]"
                  : "bg-white text-[#516056] border-[#CFC7B5] hover:border-[#16211A] hover:text-[#16211A]"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Filtros e Busca */}
      <div className="atelier-card p-4 flex flex-col md:flex-row gap-3">
        <form onSubmit={handleSearchSubmit} className="flex-1 flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#76847B] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Buscar por OS (ex.: OS-0001), nome do cliente ou telefone..."
              className="atelier-input w-full h-11 pl-10 pr-3 text-sm"
            />
          </div>
          <button
            type="submit"
            className="btn-forest px-5 h-11 text-xs cursor-pointer"
          >
            Buscar
          </button>
        </form>

        <select
          value={statusFilter}
          onChange={(e) => updateQuery(activeTab, e.target.value)}
          aria-label="Filtrar por etapa"
          className="atelier-input h-11 px-3.5 py-0 leading-normal text-sm"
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
        <div className="p-4 rounded-2xl bg-[#FEE2E2] border-[1.5px] border-[#991B1B] text-sm text-[#991B1B] font-medium">
          {error}
        </div>
      ) : null}

      {/* Lista Responsiva */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-24 rounded-2xl bg-[#EDE8DC] border border-[#CFC7B5] animate-pulse"
            />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="atelier-card p-12 text-center">
          <Scissors className="w-9 h-9 text-[#083A18] mx-auto mb-3" />
          <p className="font-display text-xl font-bold text-[#16211A]">
            Nenhuma Ordem de Servico encontrada
          </p>
          <p className="text-xs text-[#516056] mt-1.5">
            Ajuste os filtros ou registre uma nova OS no balcao.
          </p>
          <Link
            href="/alfaiataria/nova"
            className="btn-forest inline-flex items-center gap-2 mt-5 px-5 py-3 text-xs"
          >
            <Plus className="w-4 h-4 text-[#D9F25C]" />
            <span>Criar Nova OS</span>
          </Link>
        </div>
      ) : (
        <>
          {/* Tabela Desktop */}
          <div className="hidden lg:block atelier-card overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#EDE8DC] border-b-[1.5px] border-[#16211A] text-[11px] font-mono font-bold uppercase tracking-wider text-[#16211A]">
                  <th className="py-3.5 px-4">OS</th>
                  <th className="py-3.5 px-4">Cliente</th>
                  <th className="py-3.5 px-4">Pecas</th>
                  <th className="py-3.5 px-4">Vendedor</th>
                  <th className="py-3.5 px-4">Retorno Previsto</th>
                  <th className="py-3.5 px-4">Etapa</th>
                  <th className="py-3.5 px-4">Auditoria / Fin.</th>
                  <th className="py-3.5 px-4 text-right">Acoes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDE8DC] text-sm">
                {orders.map((os) => {
                  const overdue = isOrderOverdue(os);
                  return (
                    <tr
                      key={os.id}
                      className="hover:bg-[#FBF9F5] transition-colors"
                    >
                      <td className="py-3.5 px-4 font-mono font-bold text-[#083A18]">
                        <Link
                          href={`/alfaiataria/${os.code}`}
                          className="hover:underline"
                        >
                          {os.code}
                        </Link>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-[#16211A]">
                          {os.customerName}
                        </p>
                        <p className="text-xs text-[#76847B]">
                          {os.customerPhone}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 font-mono tabular-nums text-xs text-[#16211A]">
                        {os.totalPieces} pc(s)
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#516056]">
                        {os.seller?.name ?? "Nao informado"}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-mono tabular-nums">
                        <span
                          className={
                            overdue
                              ? "text-[#991B1B] font-bold inline-flex items-center gap-1"
                              : "text-[#516056]"
                          }
                        >
                          {overdue ? (
                            <AlertTriangle className="w-3.5 h-3.5" />
                          ) : null}
                          {formatDateBR(os.expectedReturnAt)}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold border ${statusBadgeStyle(
                            os.status,
                          )}`}
                        >
                          {ORDER_STATUS_LABELS[os.status]}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex flex-col gap-1 text-[11px]">
                          <span className="inline-flex items-center gap-1 text-[#516056]">
                            <ClipboardCheck className="w-3.5 h-3.5 text-[#083A18]" />
                            08h00: {DAILY_AUDIT_LABELS[os.dailyAuditStatus]}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[#516056]">
                            {os.paymentReleased ? (
                              <>
                                <Unlock className="w-3.5 h-3.5 text-[#083A18]" />
                                <span className="text-[#083A18] font-semibold">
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
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <Link
                            href={`/alfaiataria/${os.code}/imprimir`}
                            className="btn-paper p-2.5"
                            title="Imprimir 3 Vias"
                          >
                            <Printer className="w-4 h-4" />
                          </Link>
                          <Link
                            href={`/alfaiataria/${os.code}`}
                            className="btn-forest px-4 py-2 text-xs inline-flex items-center gap-1"
                          >
                            <span>Abrir</span>
                            <ArrowUpRight className="w-3.5 h-3.5" />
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
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 lg:hidden">
            {orders.map((os) => {
              const overdue = isOrderOverdue(os);
              return (
                <div key={os.id} className="atelier-card p-5 space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-mono text-sm font-bold text-[#083A18]">
                        {os.code}
                      </span>
                      <h3 className="font-display font-bold text-lg text-[#16211A] mt-0.5">
                        {os.customerName}
                      </h3>
                      <p className="text-xs text-[#76847B]">
                        {os.customerPhone}
                      </p>
                    </div>
                    <span
                      className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold border ${statusBadgeStyle(
                        os.status,
                      )}`}
                    >
                      {ORDER_STATUS_LABELS[os.status]}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 text-xs text-[#516056] bg-[#F6F4EE] p-3 rounded-xl border border-[#CFC7B5]">
                    <div>
                      <span className="block text-[10px] font-mono uppercase text-[#76847B]">
                        Pecas
                      </span>
                      <strong className="text-[#16211A] font-mono">
                        {os.totalPieces} pc(s)
                      </strong>
                    </div>
                    <div>
                      <span className="block text-[10px] font-mono uppercase text-[#76847B]">
                        Retorno
                      </span>
                      <strong
                        className={`font-mono ${overdue ? "text-[#991B1B]" : "text-[#16211A]"}`}
                      >
                        {formatDateBR(os.expectedReturnAt)}
                      </strong>
                    </div>
                    <div>
                      <span className="block text-[10px] font-mono uppercase text-[#76847B]">
                        Auditoria 08h00
                      </span>
                      <strong className="inline-flex items-center gap-1 text-[#16211A]">
                        {os.dailyAuditStatus === "OK" ? (
                          <CheckCircle2 className="w-3 h-3 text-[#083A18]" />
                        ) : null}
                        {DAILY_AUDIT_LABELS[os.dailyAuditStatus]}
                      </strong>
                    </div>
                    <div>
                      <span className="block text-[10px] font-mono uppercase text-[#76847B]">
                        Financeiro
                      </span>
                      <strong className="text-[#16211A]">
                        {os.paymentReleased ? "Liberado" : "Travado"}
                      </strong>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2">
                    <Link
                      href={`/alfaiataria/${os.code}/imprimir`}
                      className="btn-paper inline-flex items-center gap-1.5 px-4 min-h-[42px] text-xs"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Imprimir</span>
                    </Link>
                    <Link
                      href={`/alfaiataria/${os.code}`}
                      className="btn-forest inline-flex items-center gap-1.5 px-4 min-h-[42px] text-xs"
                    >
                      <span>Gerenciar OS</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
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
          <div className="p-8 text-center text-sm text-[#516056]">
            Carregando fila de alfaiataria...
          </div>
        }
      >
        <TailoringListContent />
      </Suspense>
    </AppShell>
  );
}
