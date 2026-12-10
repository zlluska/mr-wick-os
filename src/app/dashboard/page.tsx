"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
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
    phase: "Fase 2",
    description:
      "Rotinas diarias da loja, checklists de abertura e fechamento, metas por colaborador e pontualidade.",
    status: "Em breve",
  },
  {
    name: "CAVABEM",
    phase: "Fase 3",
    description:
      "Ficha de estilo, historico de medidas permanentes, preferencias de caimento e catalogo sob medida.",
    status: "Em breve",
  },
  {
    name: "CRM e Reativacao",
    phase: "Fase 4",
    description:
      "Pos-venda consultivo, recompra programada, aniversariantes e integracao com atendimento online.",
    status: "Em breve",
  },
  {
    name: "Jarvis IA",
    phase: "Fase 5",
    description:
      "Assistente executivo para alertas de gargalo no atelie, previsao de entrega e resumo diario da diretoria.",
    status: "Em breve",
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
      <div className="space-y-6">
        {/* Cabecalho Executivo */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-white border border-[#D6CFC2] rounded-2xl p-5 sm:p-6 shadow-xs">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#A68A5B]">
              Painel Executivo e Operacional
            </p>
            <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1C1917] mt-1">
              {user ? `Bem-vindo, ${user.name}` : "MR. WICK OS"}
            </h1>
            <p className="text-sm text-[#57534E] mt-1">
              Controle de alfaiataria, cadeia de custodia em 5 etapas, auditoria 08h00 e liberacao financeira.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={loadKpis}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-[#D6CFC2] bg-[#FAF7F2] hover:bg-[#F3ECE1] text-xs font-semibold text-[#1C1917] cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
              Atualizar
            </button>
            <Link
              href="/alfaiataria/romaneio"
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-[#D6CFC2] bg-[#F3ECE1] hover:bg-[#eae0d0] text-xs font-semibold text-[#1C1917]"
            >
              <FileSpreadsheet className="w-4 h-4 text-[#A68A5B]" />
              Gerar Romaneio
            </Link>
            <Link
              href="/alfaiataria/nova"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#1C1917] hover:bg-[#292524] text-[#FAF7F2] text-xs font-semibold shadow-xs"
            >
              <Plus className="w-4 h-4 text-[#A68A5B]" />
              Nova OS
            </Link>
          </div>
        </div>

        {error ? (
          <div className="p-4 rounded-xl bg-[#FEE2E2] border border-[#991B1B]/30 text-sm text-[#991B1B]">
            {error}
          </div>
        ) : null}

        {/* Cards de KPIs */}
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
            title="Indice de Retrabalho"
            value={
              loading ? "..." : `${Number(kpis?.reworkRate ?? 0).toFixed(1)}%`
            }
            subtitle={`Em retrabalho: ${kpis?.byStage?.REWORK ?? 0}`}
            icon={AlertTriangle}
            tone={(kpis?.reworkRate ?? 0) > 5 ? "danger" : "neutral"}
          />
          <KpiCard
            title="Aguardando Retirada"
            value={loading ? "..." : String(awaitingPickup)}
            subtitle="Etapa 4 CQ Aprovado"
            icon={CheckCircle2}
            tone="success"
          />
          <KpiCard
            title="Custo Total Atelie"
            value={loading ? "..." : formatCurrencyBRL(kpis?.totalCost ?? 0)}
            subtitle={`Media: ${formatCurrencyBRL(kpis?.avgCost ?? 0)}`}
            icon={Wallet}
            tone="bronze"
          />
        </div>

        {/* Funil por Etapa */}
        <section className="bg-white border border-[#D6CFC2] rounded-2xl p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-serif text-lg font-semibold text-[#1C1917]">
              Distribuicao por Etapa (Cadeia de Custodia)
            </h2>
            <Link
              href="/alfaiataria"
              className="text-xs font-semibold text-[#A68A5B] hover:text-[#1C1917] inline-flex items-center gap-1"
            >
              Abrir lista completa
              <ArrowRight className="w-3.5 h-3.5" />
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
            ).map((stage) => (
              <Link
                key={stage}
                href={`/alfaiataria?status=${stage}`}
                className="p-3 rounded-xl border border-[#D6CFC2] bg-[#FAF7F2] hover:border-[#A68A5B] transition-colors"
              >
                <p className="text-[11px] font-medium text-[#57534E] line-clamp-2 min-h-[32px]">
                  {ORDER_STATUS_LABELS[stage]}
                </p>
                <p className="text-2xl font-bold text-[#1C1917] mt-1 font-mono">
                  {kpis?.byStage?.[stage] ?? 0}
                </p>
              </Link>
            ))}
          </div>
        </section>

        {/* Painel de Gestao por Excecao */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-xl font-semibold text-[#1C1917]">
              Gestao por Excecao (Acoes Prioritarias)
            </h2>
            <span className="text-xs text-[#57534E]">
              Foco imediato no que exige intervencao
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <ExceptionCard
              title="OSs Atrasadas"
              count={exceptions?.overdue?.length ?? kpis?.overdueCount ?? 0}
              emptyText="Nenhuma OS fora do prazo no momento."
              items={exceptions?.overdue ?? []}
              hrefAll="/alfaiataria?tab=overdue"
              accent="border-l-4 border-l-[#991B1B]"
              badgeClass="bg-[#FEE2E2] text-[#991B1B]"
              icon={Clock}
              renderMeta={(os) => `Prazo: ${formatDateBR(os.expectedReturnAt)}`}
            />

            <ExceptionCard
              title="Retrabalhos Ativos"
              count={exceptions?.rework?.length ?? (kpis?.byStage?.REWORK ?? 0)}
              emptyText="Nenhum retrabalho em aberto."
              items={exceptions?.rework ?? []}
              hrefAll="/alfaiataria?status=REWORK"
              accent="border-l-4 border-l-[#B45309]"
              badgeClass="bg-[#FEF3C7] text-[#B45309]"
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
              accent="border-l-4 border-l-[#A68A5B]"
              badgeClass="bg-[#F3ECE1] text-[#1C1917]"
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
              accent="border-l-4 border-l-[#1C1917]"
              badgeClass="bg-[#E7E5E4] text-[#1C1917]"
              icon={Lock}
              renderMeta={(os) =>
                `Custo: ${formatCurrencyBRL(os.tailorServiceCost)}`
              }
            />
          </div>
        </section>

        {/* Arquitetura MR. WICK OS (Proximas Fases) */}
        <section className="bg-[#1C1917] text-[#FAF7F2] rounded-2xl p-6 border border-[#A68A5B]/40">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-5">
            <div>
              <div className="flex items-center gap-2 text-[#A68A5B] text-xs font-semibold uppercase tracking-[0.2em]">
                <Layers className="w-4 h-4" />
                <span>Arquitetura MR. WICK OS (Proximas Fases)</span>
              </div>
              <h2 className="font-serif text-xl font-semibold mt-1">
                Plataforma Modular Unificada
              </h2>
            </div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#1F6E4A]/30 border border-[#1F6E4A] text-xs font-semibold text-[#A7F3D0] w-fit">
              <Sparkles className="w-3.5 h-3.5" />
              Fase 1: Core + Alfaiataria Online
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {FUTURE_MODULES.map((mod) => (
              <div
                key={mod.name}
                className="rounded-xl bg-white/5 border border-white/10 p-4 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-mono uppercase tracking-wider text-[#A68A5B]">
                      {mod.phase}
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/10 text-[#D6CFC2]">
                      {mod.status}
                    </span>
                  </div>
                  <h3 className="font-serif text-base font-semibold text-[#FAF7F2] mt-2">
                    {mod.name}
                  </h3>
                  <p className="text-xs text-[#D6CFC2] mt-1.5 leading-relaxed">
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
  tone: "neutral" | "success" | "warning" | "danger" | "bronze";
}) {
  const toneColors: Record<typeof tone, string> = {
    neutral: "text-[#1C1917] bg-[#F3ECE1]",
    success: "text-[#1F6E4A] bg-[#D1FAE5]",
    warning: "text-[#B45309] bg-[#FEF3C7]",
    danger: "text-[#991B1B] bg-[#FEE2E2]",
    bronze: "text-[#1C1917] bg-[#A68A5B]/25",
  };

  return (
    <div className="bg-white border border-[#D6CFC2] rounded-2xl p-4 shadow-xs flex flex-col justify-between">
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-[#57534E]">
          {title}
        </span>
        <div className={`p-2 rounded-lg ${toneColors[tone]}`}>
          <Icon className="w-4 h-4" />
        </div>
      </div>
      <div className="mt-3">
        <p className="text-2xl font-bold text-[#1C1917] font-mono">{value}</p>
        <p className="text-xs text-[#78716C] mt-1">{subtitle}</p>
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
  accent,
  badgeClass,
  icon: Icon,
  renderMeta,
}: {
  title: string;
  count: number;
  emptyText: string;
  items: ServiceOrder[];
  hrefAll: string;
  accent: string;
  badgeClass: string;
  icon: React.ComponentType<{ className?: string }>;
  renderMeta: (os: ServiceOrder) => string;
}) {
  return (
    <div
      className={`bg-white border border-[#D6CFC2] ${accent} rounded-xl p-4 shadow-xs flex flex-col justify-between`}
    >
      <div>
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <Icon className="w-4 h-4 text-[#1C1917]" />
            <h3 className="text-sm font-semibold text-[#1C1917]">{title}</h3>
          </div>
          <span
            className={`px-2.5 py-0.5 rounded-full text-xs font-bold font-mono ${badgeClass}`}
          >
            {count}
          </span>
        </div>

        {items.length === 0 ? (
          <p className="text-xs text-[#78716C] py-3">{emptyText}</p>
        ) : (
          <ul className="divide-y divide-[#F3ECE1]">
            {items.slice(0, 5).map((os) => (
              <li key={os.id} className="py-2 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <Link
                    href={`/alfaiataria/${os.code}`}
                    className="text-xs font-semibold text-[#1C1917] hover:text-[#A68A5B] flex items-center gap-2"
                  >
                    <span className="font-mono">{os.code}</span>
                    <span className="truncate">{os.customerName}</span>
                  </Link>
                  <p className="text-[11px] text-[#78716C]">{renderMeta(os)}</p>
                </div>
                <Link
                  href={`/alfaiataria/${os.code}`}
                  className="text-[11px] font-semibold text-[#A68A5B] hover:underline shrink-0"
                >
                  Abrir
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="pt-3 mt-2 border-t border-[#F3ECE1] flex justify-end">
        <Link
          href={hrefAll}
          className="text-xs font-semibold text-[#1C1917] hover:text-[#A68A5B] inline-flex items-center gap-1"
        >
          Ver na fila
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
  );
}
