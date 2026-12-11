"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileSpreadsheet,
  Layers,
  Lock,
  Plus,
  RefreshCw,
  Scissors,
  Sparkles,
  TrendingUp,
  Wallet,
} from "lucide-react";
import AppShell from "@/components/AppShell";
import {
  AuthUser,
  ORDER_STATUS_LABELS,
  OrderStatus,
  ServiceOrder,
  TailoringKpisResponse,
  formatCurrencyBRL,
  formatDateBR,
} from "@/components/types";

const FUTURE_MODULES = [
  {
    name: "Tarefas Konclui",
    phase: "Fase 02",
    description:
      "Rotinas diarias da loja, checklists de abertura e fechamento, metas por colaborador e pontualidade.",
    status: "Planejado",
  },
  {
    name: "CAVABEM",
    phase: "Fase 03",
    description:
      "Biblioteca digital de looks por numeracao, argumentacao comercial e conversao em vendas.",
    status: "Planejado",
  },
  {
    name: "CRM e Reativacao",
    phase: "Fase 04",
    description:
      "Pos-venda consultivo, recompra programada, aniversariantes e integracao com atendimento online.",
    status: "Planejado",
  },
  {
    name: "Jarvis IA",
    phase: "Fase 05",
    description:
      "Assistente executivo para alertas de gargalo no atelie, previsao de entrega e resumo diario da diretoria.",
    status: "Planejado",
  },
];

export default function DashboardPage() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [data, setData] = useState<TailoringKpisResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function loadKpis() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/tailoring/kpis", { cache: "no-store" });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        setError(body.error ?? "Nao foi possivel carregar os indicadores.");
        return;
      }
      const json = (await res.json()) as TailoringKpisResponse;
      setData(json);
    } catch {
      setError("Erro de comunicacao ao carregar os indicadores.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let cancelled = false;
    async function initialLoad() {
      try {
        const res = await fetch("/api/tailoring/kpis", { cache: "no-store" });
        if (!res.ok) {
          const body = (await res.json().catch(() => ({}))) as { error?: string };
          if (!cancelled) {
            setError(body.error ?? "Nao foi possivel carregar os indicadores.");
          }
          return;
        }
        const json = (await res.json()) as TailoringKpisResponse;
        if (!cancelled) {
          setData(json);
        }
      } catch {
        if (!cancelled) {
          setError("Erro de comunicacao ao carregar os indicadores.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }
    void initialLoad();
    return () => {
      cancelled = true;
    };
  }, []);

  const kpis = data?.kpis;
  const exceptions = data?.exceptions;
  const awaitingPickup =
    kpis?.awaitingPickup ?? kpis?.byStage?.STAGE_4_QC ?? 0;

  return (
    <AppShell onUserLoaded={(u) => setUser(u)}>
      <div className="space-y-8">
        {/* Cabecalho da Bancada */}
        <section className="atelier-card-strong p-6 sm:p-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#D9F25C] border border-[#16211A] text-[11px] font-mono font-bold uppercase tracking-wider text-[#16211A]">
              Painel da Loja
            </span>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-extrabold tracking-[-0.03em] leading-[1.05] text-[#16211A]">
              {user ? (
                <>
                  Bom trabalho,{" "}
                  <span className="text-[#083A18] underline decoration-[#D9F25C] decoration-4 underline-offset-4">
                    {user.name}
                  </span>
                </>
              ) : (
                "Gestao da Alfaiataria"
              )}
            </h1>
            <p className="text-sm text-[#516056] leading-relaxed">
              Acompanhe as pecas em ajuste nas 5 etapas, confira a auditoria das 08h00 e destrave os pagamentos do atelie sem papelada perdida.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={loadKpis}
              className="btn-paper inline-flex items-center gap-2 px-4 min-h-[44px] text-xs cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${loading ? "animate-spin text-[#083A18]" : ""}`}
              />
              <span>Atualizar</span>
            </button>
            <Link
              href="/alfaiataria/romaneio"
              className="btn-paper inline-flex items-center gap-2 px-4 min-h-[44px] text-xs"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-[#083A18]" />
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
        </section>

        {error ? (
          <div className="p-4 rounded-2xl bg-[#FEE2E2] border-[1.5px] border-[#991B1B] text-sm text-[#991B1B] font-medium">
            {error}
          </div>
        ) : null}

        {/* Cards de KPIs */}
        <section aria-label="Indicadores principais">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <KpiCard
              title="OSs Ativas"
              value={loading ? "..." : String(kpis?.activeOrders ?? 0)}
              subtitle={`Total historico: ${kpis?.totalOrders ?? 0}`}
              icon={Scissors}
              tone="neutral"
            />
            <KpiCard
              title="No Prazo"
              value={
                loading
                  ? "..."
                  : `${Number(kpis?.completedOnTimeRate ?? 0).toFixed(1)}%`
              }
              subtitle={`Atrasadas agora: ${kpis?.overdueCount ?? 0}`}
              icon={TrendingUp}
              tone={(kpis?.overdueCount ?? 0) > 0 ? "warning" : "success"}
            />
            <KpiCard
              title="Retrabalho"
              value={
                loading ? "..." : `${Number(kpis?.reworkRate ?? 0).toFixed(1)}%`
              }
              subtitle={`Em retrabalho: ${kpis?.byStage?.REWORK ?? 0}`}
              icon={AlertTriangle}
              tone={(kpis?.reworkRate ?? 0) > 5 ? "danger" : "neutral"}
            />
            <KpiCard
              title="Prontas p/ Retirada"
              value={loading ? "..." : String(awaitingPickup)}
              subtitle="Etapa 4 CQ Aprovado"
              icon={CheckCircle2}
              tone="forest"
            />
            <KpiCard
              title="Custo no Atelie"
              value={loading ? "..." : formatCurrencyBRL(kpis?.totalCost ?? 0)}
              subtitle={`Media: ${formatCurrencyBRL(kpis?.avgCost ?? 0)}`}
              icon={Wallet}
              tone="bronze"
            />
          </div>
        </section>

        {/* Funil por Etapa */}
        <section className="atelier-card p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="font-display text-xl font-bold text-[#16211A]">
                Onde estao as pecas agora
              </h2>
              <p className="text-xs text-[#516056]">
                Clique em qualquer etapa para filtrar a fila
              </p>
            </div>
            <Link
              href="/alfaiataria"
              className="btn-paper px-4 py-2 text-xs inline-flex items-center gap-1.5"
            >
              <span>Ver todas as OSs</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {(
              [
                "STAGE_1_ENTRY",
                "STAGE_2_SENT_TO_TAILOR",
                "STAGE_3_RETURNED_FROM_TAILOR",
                "STAGE_4_QC",
                "STAGE_5_DELIVERED",
                "REWORK",
              ] as OrderStatus[]
            ).map((stage, idx) => (
              <Link
                key={stage}
                href={`/alfaiataria?status=${stage}`}
                className="group p-4 rounded-2xl border-[1.5px] border-[#CFC7B5] bg-[#FBF9F5] hover:border-[#16211A] hover:bg-[#D9F25C]/25 transition-all"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] font-mono font-bold text-[#516056]">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-[#76847B] group-hover:text-[#083A18] transition-colors" />
                </div>
                <p className="text-[11px] font-medium text-[#516056] line-clamp-2 min-h-[32px]">
                  {ORDER_STATUS_LABELS[stage]}
                </p>
                <p className="font-display text-3xl font-extrabold text-[#16211A] mt-2 tabular-nums">
                  {kpis?.byStage?.[stage] ?? 0}
                </p>
              </Link>
            ))}
          </div>
        </section>

        {/* Painel de Gestao por Excecao */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="font-display text-2xl font-bold text-[#16211A]">
                O que precisa da sua atencao hoje
              </h2>
              <p className="text-xs text-[#516056]">
                Gestao por excecao: foco direto em atrasos, retrabalhos e travas pendentes
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <ExceptionCard
              title="OSs Atrasadas"
              count={exceptions?.overdue?.length ?? kpis?.overdueCount ?? 0}
              emptyText="Nenhuma OS fora do prazo no momento."
              items={exceptions?.overdue ?? []}
              hrefAll="/alfaiataria?tab=overdue"
              dotColor="bg-[#991B1B]"
              badgeClass="bg-[#FEE2E2] text-[#991B1B] border-[#991B1B]/35"
              icon={Clock}
              renderMeta={(os) => `Prazo: ${formatDateBR(os.expectedReturnAt)}`}
            />

            <ExceptionCard
              title="Retrabalhos Ativos"
              count={exceptions?.rework?.length ?? (kpis?.byStage?.REWORK ?? 0)}
              emptyText="Nenhum retrabalho em aberto."
              items={exceptions?.rework ?? []}
              hrefAll="/alfaiataria?status=REWORK"
              dotColor="bg-[#B45309]"
              badgeClass="bg-[#FEF3C7] text-[#92400E] border-[#B45309]/35"
              icon={AlertTriangle}
              renderMeta={(os) => `Retrabalhos: ${os.reworkCount}`}
            />

            <ExceptionCard
              title="Pendencias de Auditoria 08h00"
              count={
                exceptions?.pendingAudit?.length ??
                (kpis?.pendingAudit08h ?? 0)
              }
              emptyText="Todas as OSs estao auditadas."
              items={exceptions?.pendingAudit ?? []}
              hrefAll="/alfaiataria?tab=audit08h"
              dotColor="bg-[#083A18]"
              badgeClass="bg-[#D9F25C] text-[#16211A] border-[#16211A]"
              icon={ClipboardCheck}
              renderMeta={(os) =>
                `Vendedor: ${os.seller?.name ?? "Nao informado"}`
              }
            />

            <ExceptionCard
              title="Pagamentos Bloqueados (Trava Tripla)"
              count={
                exceptions?.blockedPayment?.length ??
                (kpis?.blockedPayments ?? 0)
              }
              emptyText="Nenhum pagamento bloqueado pendente."
              items={exceptions?.blockedPayment ?? []}
              hrefAll="/alfaiataria?tab=finance"
              dotColor="bg-[#075985]"
              badgeClass="bg-[#E0F2FE] text-[#075985] border-[#0284C7]/35"
              icon={Lock}
              renderMeta={(os) =>
                `Custo: ${formatCurrencyBRL(os.tailorServiceCost)}`
              }
            />
          </div>
        </section>

        {/* Proximas Fases do MR. WICK OS */}
        <section className="rounded-3xl bg-[#083A18] text-[#F6F4EE] border-[1.5px] border-[#16211A] shadow-[4px_4px_0px_#16211A] p-6 sm:p-7">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
            <div>
              <div className="flex items-center gap-2 text-[#D9F25C] text-xs font-mono font-bold uppercase tracking-wider">
                <Layers className="w-4 h-4" />
                <span>Mapa de Evolucao MR. WICK OS</span>
              </div>
              <h2 className="font-display text-2xl font-bold text-[#F6F4EE] mt-1">
                Plataforma Modular da Empresa
              </h2>
            </div>
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#D9F25C] text-[#16211A] border border-[#16211A] text-xs font-bold w-fit">
              <Sparkles className="w-3.5 h-3.5" />
              Fase 1: Core + Alfaiataria Online
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {FUTURE_MODULES.map((mod) => (
              <div
                key={mod.name}
                className="rounded-2xl bg-white/10 border border-white/20 p-4 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#D9F25C]">
                      {mod.phase}
                    </span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-white/15 text-[#F6F4EE]">
                      {mod.status}
                    </span>
                  </div>
                  <h3 className="font-display text-lg font-bold text-[#F6F4EE] mt-2">
                    {mod.name}
                  </h3>
                  <p className="text-xs text-[#D7E4DB] mt-1.5 leading-relaxed">
                    {mod.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </AppShell>
  );
}

function KpiCard({
  title,
  value,
  subtitle,
  icon: Icon,
  tone,
}: {
  title: string;
  value: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  tone: "neutral" | "success" | "warning" | "danger" | "bronze" | "forest";
}) {
  if (tone === "forest") {
    return (
      <div className="rounded-2xl bg-[#083A18] text-[#F6F4EE] border-[1.5px] border-[#16211A] shadow-[3px_3px_0px_#16211A] p-5 flex flex-col justify-between">
        <div className="flex items-start justify-between gap-2">
          <span className="text-xs font-semibold text-[#D9F25C]">{title}</span>
          <div className="p-2 rounded-xl bg-[#D9F25C] text-[#16211A] border border-[#16211A]">
            <Icon className="w-4 h-4" />
          </div>
        </div>
        <div className="mt-4">
          <p className="font-display text-3xl font-extrabold tabular-nums">
            {value}
          </p>
          <p className="text-xs text-[#D7E4DB] mt-1">{subtitle}</p>
        </div>
      </div>
    );
  }

  const toneColors: Record<Exclude<typeof tone, "forest">, string> = {
    neutral: "text-[#16211A] bg-[#EDE8DC] border-[#CFC7B5]",
    success: "text-[#083A18] bg-[#D1FAE5] border-[#059669]/30",
    warning: "text-[#92400E] bg-[#FEF3C7] border-[#B45309]/30",
    danger: "text-[#991B1B] bg-[#FEE2E2] border-[#991B1B]/30",
    bronze: "text-[#16211A] bg-[#EDE8DC] border-[#A68A5B]",
  };

  return (
    <div className="atelier-card p-5 flex flex-col justify-between">
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs font-semibold text-[#516056]">{title}</span>
        <div className={`p-2 rounded-xl border ${toneColors[tone]}`}>
          <Icon className="w-4 h-4" />
        </div>
      </div>
      <div className="mt-4">
        <p className="font-display text-3xl font-extrabold text-[#16211A] tabular-nums">
          {value}
        </p>
        <p className="text-xs text-[#76847B] mt-1">{subtitle}</p>
      </div>
    </div>
  );
}

function ExceptionCard({
  title,
  count,
  emptyText,
  items,
  hrefAll,
  dotColor,
  badgeClass,
  icon: Icon,
  renderMeta,
}: {
  title: string;
  count: number;
  emptyText: string;
  items: ServiceOrder[];
  hrefAll: string;
  dotColor: string;
  badgeClass: string;
  icon: React.ComponentType<{ className?: string }>;
  renderMeta: (os: ServiceOrder) => string;
}) {
  return (
    <div className="atelier-card p-5 flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2.5">
            <span className={`w-2.5 h-2.5 rounded-full ${dotColor}`} />
            <Icon className="w-4 h-4 text-[#16211A]" />
            <h3 className="font-display text-base font-bold text-[#16211A]">
              {title}
            </h3>
          </div>
          <span
            className={`px-2.5 py-0.5 rounded-full text-xs font-bold font-mono tabular-nums border ${badgeClass}`}
          >
            {count}
          </span>
        </div>

        {items.length === 0 ? (
          <p className="text-xs text-[#76847B] py-4">{emptyText}</p>
        ) : (
          <ul className="divide-y divide-[#EDE8DC]">
            {items.slice(0, 5).map((os) => (
              <li
                key={os.id}
                className="py-2.5 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <Link
                    href={`/alfaiataria/${os.code}`}
                    className="text-xs font-semibold text-[#16211A] hover:text-[#083A18] flex items-center gap-2 transition-colors"
                  >
                    <span className="font-mono font-bold text-[#083A18]">
                      {os.code}
                    </span>
                    <span className="truncate">{os.customerName}</span>
                  </Link>
                  <p className="text-[11px] text-[#76847B] mt-0.5">
                    {renderMeta(os)}
                  </p>
                </div>
                <Link
                  href={`/alfaiataria/${os.code}`}
                  className="text-[11px] font-semibold text-[#083A18] hover:underline shrink-0 inline-flex items-center gap-0.5"
                >
                  Abrir
                  <ArrowUpRight className="w-3 h-3" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="pt-3 mt-3 border-t border-[#EDE8DC] flex justify-end">
        <Link
          href={hrefAll}
          className="text-xs font-bold text-[#083A18] hover:underline inline-flex items-center gap-1"
        >
          <span>Ver na fila</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
  );
}
