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
        {/* Hero Executivo Editorial */}
        <section className="relative overflow-hidden rounded-3xl border border-white/[0.1] bg-gradient-to-br from-[#083A18]/65 via-[#121715] to-[#0E1311] p-6 sm:p-8 shadow-2xl">
          <div
            className="pointer-events-none absolute top-5 right-6 w-20 h-20 dot-accent-grid opacity-45 hidden sm:block"
            aria-hidden="true"
          />
          <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-2.5 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.06] border border-white/[0.1] text-[10px] font-mono uppercase tracking-[0.18em] text-[#C6F135]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#C6F135]" />
                <span>Painel Executivo e Operacional</span>
              </div>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-[-0.04em] leading-[1.02] text-[#F4F6F4]">
                {user ? (
                  <>
                    Operacao de{" "}
                    <span className="text-[#C6F135]">{user.name}</span>
                  </>
                ) : (
                  <>
                    Controle. <span className="text-[#C6F135]">Auditoria.</span>{" "}
                    Entrega.
                  </>
                )}
              </h1>
              <p className="text-sm text-[#9CA8A1] leading-relaxed">
                Acompanhe a cadeia de custodia da alfaiataria em 5 etapas, as pendencias da auditoria 08h00 e as travas de liberacao financeira em tempo real.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={loadKpis}
                className="btn-glass inline-flex items-center gap-2 px-4 min-h-[44px] text-xs font-semibold cursor-pointer"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${loading ? "animate-spin text-[#C6F135]" : ""}`}
                />
                <span>Atualizar</span>
              </button>
              <Link
                href="/alfaiataria/romaneio"
                className="btn-glass inline-flex items-center gap-2 px-4 min-h-[44px] text-xs font-semibold"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-[#C6F135]" />
                <span>Gerar Romaneio</span>
              </Link>
              <Link
                href="/alfaiataria/nova"
                className="btn-volt inline-flex items-center gap-2 px-5 min-h-[44px] text-xs uppercase tracking-[0.08em]"
              >
                <Plus className="w-4 h-4" />
                <span>Nova OS</span>
                <ArrowUpRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </section>

        {error ? (
          <div className="p-4 rounded-2xl bg-rose-500/15 border border-rose-400/35 text-sm text-[#FCA5A5]">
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
              title="No Prazo %"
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
              title="Indice Retrabalho"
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
              tone="volt"
            />
            <KpiCard
              title="Custo Total Atelie"
              value={loading ? "..." : formatCurrencyBRL(kpis?.totalCost ?? 0)}
              subtitle={`Media: ${formatCurrencyBRL(kpis?.avgCost ?? 0)}`}
              icon={Wallet}
              tone="bronze"
            />
          </div>
        </section>

        {/* Funil por Etapa */}
        <section className="editorial-card p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <p className="text-[11px] font-mono uppercase tracking-[0.16em] text-[#9CA8A1]">
                Fluxo de Producao
              </p>
              <h2 className="text-xl font-bold tracking-[-0.02em] text-[#F4F6F4] mt-0.5">
                Distribuicao por Etapa (Cadeia de Custodia)
              </h2>
            </div>
            <Link
              href="/alfaiataria"
              className="btn-glass px-4 py-2 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <span>Abrir fila completa</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-[#C6F135]" />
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
                className="group p-4 rounded-2xl border border-white/[0.08] bg-[#161C19] hover:border-[#C6F135]/45 hover:bg-[#1B231F] transition-all"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-mono text-[#6E7B74]">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-[#6E7B74] group-hover:text-[#C6F135] transition-colors" />
                </div>
                <p className="text-[11px] font-medium text-[#9CA8A1] line-clamp-2 min-h-[32px]">
                  {ORDER_STATUS_LABELS[stage]}
                </p>
                <p className="text-3xl font-extrabold text-[#F4F6F4] mt-2 font-mono tabular-nums tracking-[-0.03em] group-hover:text-[#C6F135] transition-colors">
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
              <p className="text-[11px] font-mono uppercase tracking-[0.16em] text-[#C6F135]">
                Foco Operacional
              </p>
              <h2 className="text-2xl font-bold tracking-[-0.03em] text-[#F4F6F4] mt-0.5">
                Gestao por Excecao (Acoes Prioritarias)
              </h2>
            </div>
            <span className="text-xs text-[#9CA8A1]">
              Intervencao imediata onde ha desvio ou trava
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <ExceptionCard
              title="OSs Atrasadas"
              count={exceptions?.overdue?.length ?? kpis?.overdueCount ?? 0}
              emptyText="Nenhuma OS fora do prazo no momento."
              items={exceptions?.overdue ?? []}
              hrefAll="/alfaiataria?tab=overdue"
              dotColor="bg-[#F87171]"
              badgeClass="bg-rose-500/15 text-[#FCA5A5] border-rose-400/30"
              icon={Clock}
              renderMeta={(os) => `Prazo: ${formatDateBR(os.expectedReturnAt)}`}
            />

            <ExceptionCard
              title="Retrabalhos Ativos"
              count={exceptions?.rework?.length ?? (kpis?.byStage?.REWORK ?? 0)}
              emptyText="Nenhum retrabalho em aberto."
              items={exceptions?.rework ?? []}
              hrefAll="/alfaiataria?status=REWORK"
              dotColor="bg-[#FBBF24]"
              badgeClass="bg-amber-500/15 text-[#FBBF24] border-amber-400/30"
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
              dotColor="bg-[#C6F135]"
              badgeClass="bg-[#C6F135]/15 text-[#C6F135] border-[#C6F135]/30"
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
              dotColor="bg-[#60A5FA]"
              badgeClass="bg-sky-500/15 text-[#7DD3FC] border-sky-400/30"
              icon={Lock}
              renderMeta={(os) =>
                `Custo: ${formatCurrencyBRL(os.tailorServiceCost)}`
              }
            />
          </div>
        </section>

        {/* Arquitetura MR. WICK OS (Proximas Fases) */}
        <section className="rounded-3xl bg-gradient-to-r from-[#083A18]/50 via-[#121715] to-[#121715] border border-white/[0.1] p-6 sm:p-7">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
            <div>
              <div className="flex items-center gap-2 text-[#C6F135] text-[11px] font-mono uppercase tracking-[0.18em]">
                <Layers className="w-4 h-4" />
                <span>Arquitetura MR. WICK OS</span>
              </div>
              <h2 className="text-2xl font-bold tracking-[-0.03em] text-[#F4F6F4] mt-1">
                Plataforma Modular Unificada
              </h2>
            </div>
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#C6F135]/15 border border-[#C6F135]/35 text-xs font-semibold text-[#C6F135] w-fit">
              <Sparkles className="w-3.5 h-3.5" />
              Fase 1: Core + Alfaiataria Online
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {FUTURE_MODULES.map((mod) => (
              <div
                key={mod.name}
                className="rounded-2xl bg-white/[0.04] border border-white/[0.08] p-4 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-mono uppercase tracking-wider text-[#C6F135]">
                      {mod.phase}
                    </span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-white/[0.06] text-[#9CA8A1]">
                      {mod.status}
                    </span>
                  </div>
                  <h3 className="text-base font-bold tracking-[-0.02em] text-[#F4F6F4] mt-2.5">
                    {mod.name}
                  </h3>
                  <p className="text-xs text-[#9CA8A1] mt-1.5 leading-relaxed">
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
  tone: "neutral" | "success" | "warning" | "danger" | "bronze" | "volt";
}) {
  const toneColors: Record<typeof tone, string> = {
    neutral: "text-[#F4F6F4] bg-white/[0.07] border-white/10",
    success: "text-[#34D399] bg-emerald-500/15 border-emerald-400/30",
    warning: "text-[#FBBF24] bg-amber-500/15 border-amber-400/30",
    danger: "text-[#FCA5A5] bg-rose-500/15 border-rose-400/30",
    bronze: "text-[#D4B886] bg-[#B89B6A]/15 border-[#B89B6A]/30",
    volt: "text-[#0A0D0C] bg-[#C6F135] border-[#C6F135]",
  };

  return (
    <div className="editorial-card p-5 flex flex-col justify-between hover:border-white/20 transition-colors">
      <div className="flex items-start justify-between gap-2">
        <span className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#9CA8A1]">
          {title}
        </span>
        <div className={`p-2 rounded-xl border ${toneColors[tone]}`}>
          <Icon className="w-4 h-4" />
        </div>
      </div>
      <div className="mt-4">
        <p className="text-3xl font-extrabold text-[#F4F6F4] font-mono tabular-nums tracking-[-0.03em]">
          {value}
        </p>
        <p className="text-xs text-[#6E7B74] mt-1">{subtitle}</p>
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
    <div className="editorial-card p-5 flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2.5">
            <span className={`w-2 h-2 rounded-full ${dotColor}`} />
            <Icon className="w-4 h-4 text-[#9CA8A1]" />
            <h3 className="text-sm font-bold tracking-[-0.01em] text-[#F4F6F4]">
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
          <p className="text-xs text-[#6E7B74] py-4">{emptyText}</p>
        ) : (
          <ul className="divide-y divide-white/[0.06]">
            {items.slice(0, 5).map((os) => (
              <li
                key={os.id}
                className="py-2.5 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <Link
                    href={`/alfaiataria/${os.code}`}
                    className="text-xs font-semibold text-[#F4F6F4] hover:text-[#C6F135] flex items-center gap-2 transition-colors"
                  >
                    <span className="font-mono text-[#C6F135]">{os.code}</span>
                    <span className="truncate">{os.customerName}</span>
                  </Link>
                  <p className="text-[11px] text-[#6E7B74] mt-0.5">
                    {renderMeta(os)}
                  </p>
                </div>
                <Link
                  href={`/alfaiataria/${os.code}`}
                  className="text-[11px] font-semibold text-[#9CA8A1] hover:text-[#C6F135] shrink-0 inline-flex items-center gap-0.5"
                >
                  Abrir
                  <ArrowUpRight className="w-3 h-3" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="pt-3 mt-3 border-t border-white/[0.06] flex justify-end">
        <Link
          href={hrefAll}
          className="text-xs font-semibold text-[#C6F135] hover:underline inline-flex items-center gap-1"
        >
          <span>Ver na fila</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
  );
}
