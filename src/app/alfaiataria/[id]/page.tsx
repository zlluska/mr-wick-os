"use client";

import React, { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowUpRight,
  Ban,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  History,
  Lock,
  MessageCircle,
  PackageCheck,
  Printer,
  QrCode,
  RotateCcw,
  Ruler,
  Scissors,
  Send,
  ShieldAlert,
  Truck,
  Unlock,
  Wallet,
} from "lucide-react";
import AppShell from "@/components/AppShell";
import PhotoUploadCompressor from "@/components/PhotoUploadCompressor";
import {
  AuditLogEntry,
  AuthUser,
  DAILY_AUDIT_LABELS,
  LOCATION_LABELS,
  ORDER_STATUS_LABELS,
  QC_STATUS_LABELS,
  ServiceOrder,
  formatCurrencyBRL,
  formatDateBR,
  formatDateTimeBR,
  isOrderOverdue,
  statusBadgeStyle,
} from "@/components/types";

export default function TailoringOrderDetailPage() {
  const params = useParams<{ id: string }>();
  const orderParam = params?.id ?? "";

  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [order, setOrder] = useState<ServiceOrder | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);

  // Etapa 2 form
  const [tailorName, setTailorName] = useState("Atelie Central (Parceiro)");

  // Etapa 3 form
  const [via3SignedReturned, setVia3SignedReturned] = useState(false);
  const [tailorServiceCost, setTailorServiceCost] = useState("");
  const [tailorReturnNotes, setTailorReturnNotes] = useState("");
  const [tailorConfirmedBy, setTailorConfirmedBy] = useState("");

  // Etapa 4 CQ form
  const [qcNotes, setQcNotes] = useState("");

  // Etapa 5 Entrega form
  const [receivedByName, setReceivedByName] = useState("");

  // Auditoria 08h00 form
  const [auditNotes, setAuditNotes] = useState("");

  // Financeiro form
  const [paymentNotes, setPaymentNotes] = useState("");

  // Cancelamento auditado
  const [showCancelBox, setShowCancelBox] = useState(false);
  const [cancellationReason, setCancellationReason] = useState("");

  const applyLoadedOrder = useCallback(
    (loadedOrder: ServiceOrder, loadedLogs: AuditLogEntry[]) => {
      setOrder(loadedOrder);
      setAuditLogs(loadedLogs);
      setTailorName(loadedOrder.tailorName || "Atelie Central (Parceiro)");
      setVia3SignedReturned(Boolean(loadedOrder.via3SignedReturned));
      setTailorServiceCost(
        loadedOrder.tailorServiceCost !== null &&
          loadedOrder.tailorServiceCost !== undefined
          ? String(loadedOrder.tailorServiceCost)
          : "",
      );
      setTailorReturnNotes(loadedOrder.tailorReturnNotes || "");
      setReceivedByName(loadedOrder.customerName || "");
    },
    [],
  );

  const loadOrder = useCallback(async () => {
    if (!orderParam) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch(
        `/api/tailoring/orders/${encodeURIComponent(orderParam)}`,
        {
          cache: "no-store",
        },
      );
      const data = (await res.json()) as {
        order?: ServiceOrder;
        auditLogs?: AuditLogEntry[];
        error?: string;
      };
      if (!res.ok || !data.order) {
        setErrorMsg(data.error ?? "Ordem de Servico nao encontrada.");
        return;
      }
      applyLoadedOrder(data.order, data.auditLogs ?? []);
    } catch {
      setErrorMsg("Erro de comunicacao ao carregar a OS.");
    } finally {
      setLoading(false);
    }
  }, [orderParam, applyLoadedOrder]);

  useEffect(() => {
    if (!orderParam) return;
    let cancelled = false;
    async function initialFetch() {
      try {
        const res = await fetch(
          `/api/tailoring/orders/${encodeURIComponent(orderParam)}`,
          {
            cache: "no-store",
          },
        );
        const data = (await res.json()) as {
          order?: ServiceOrder;
          auditLogs?: AuditLogEntry[];
          error?: string;
        };
        if (cancelled) return;
        if (!res.ok || !data.order) {
          setErrorMsg(data.error ?? "Ordem de Servico nao encontrada.");
          return;
        }
        applyLoadedOrder(data.order, data.auditLogs ?? []);
      } catch {
        if (!cancelled) {
          setErrorMsg("Erro de comunicacao ao carregar a OS.");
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
  }, [orderParam, applyLoadedOrder]);

  async function runTransition(
    action:
      | "SEND_TO_TAILOR"
      | "RETURN_FROM_TAILOR"
      | "QC_APPROVE"
      | "QC_REPROVE"
      | "DELIVER"
      | "CANCEL",
    payload: Record<string, unknown>,
  ) {
    if (!order) return;
    setBusyAction(action);
    setErrorMsg(null);
    setFeedbackMsg(null);
    try {
      const res = await fetch(`/api/tailoring/orders/${order.id}/transition`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ...payload }),
      });
      const data = (await res.json()) as {
        order?: ServiceOrder;
        error?: string;
      };
      if (!res.ok) {
        setErrorMsg(data.error ?? "Nao foi possivel executar a transicao.");
        return;
      }
      setFeedbackMsg("Etapa atualizada e registrada na trilha de auditoria.");
      setShowCancelBox(false);
      await loadOrder();
    } catch {
      setErrorMsg("Erro de conexao ao atualizar etapa.");
    } finally {
      setBusyAction(null);
    }
  }

  async function handleAudit08h(status: "OK" | "ISSUE") {
    if (!order) return;
    setBusyAction(`AUDIT_${status}`);
    setErrorMsg(null);
    setFeedbackMsg(null);
    try {
      const res = await fetch(`/api/tailoring/orders/${order.id}/audit-08h`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          notes: auditNotes.trim() || null,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setErrorMsg(data.error ?? "Auditoria 08h00 bloqueada.");
        return;
      }
      setFeedbackMsg(
        status === "OK"
          ? "Auditoria 08h00 aprovada com sucesso."
          : "Divergencia registrada na Auditoria 08h00.",
      );
      setAuditNotes("");
      await loadOrder();
    } catch {
      setErrorMsg("Erro de conexao ao registrar Auditoria 08h00.");
    } finally {
      setBusyAction(null);
    }
  }

  async function handleFinanceRelease() {
    if (!order) return;
    setBusyAction("FINANCE_RELEASE");
    setErrorMsg(null);
    setFeedbackMsg(null);
    try {
      const res = await fetch(
        `/api/tailoring/orders/${order.id}/finance-release`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ notes: paymentNotes.trim() || null }),
        },
      );
      const data = (await res.json()) as {
        error?: string;
        missingGates?: string[];
      };
      if (!res.ok) {
        const gatesText =
          data.missingGates && data.missingGates.length > 0
            ? ` Travas pendentes: ${data.missingGates.join(", ")}.`
            : "";
        setErrorMsg((data.error ?? "Pagamento bloqueado.") + gatesText);
        return;
      }
      setFeedbackMsg("Pagamento ao atelie liberado com sucesso.");
      setPaymentNotes("");
      await loadOrder();
    } catch {
      setErrorMsg("Erro de conexao ao liberar pagamento.");
    } finally {
      setBusyAction(null);
    }
  }

  async function handleWhatsAppNotify() {
    if (!order) return;
    setBusyAction("WHATSAPP");
    setErrorMsg(null);
    setFeedbackMsg(null);
    try {
      const res = await fetch(
        `/api/tailoring/orders/${order.id}/whatsapp-notify`,
        { method: "POST" },
      );
      const data = (await res.json()) as {
        url?: string;
        notifiedAt?: string;
        error?: string;
      };
      if (!res.ok || !data.url) {
        setErrorMsg(data.error ?? "Nao foi possivel gerar o link do WhatsApp.");
        return;
      }
      window.open(data.url, "_blank", "noopener,noreferrer");
      setFeedbackMsg("Notificacao WhatsApp registrada e aberta.");
      await loadOrder();
    } catch {
      setErrorMsg("Erro ao acionar notificacao WhatsApp.");
    } finally {
      setBusyAction(null);
    }
  }

  async function handlePhotoUpload(
    file: File,
    itemNumber: string,
    caption: string,
  ) {
    if (!order) return;
    const fd = new FormData();
    fd.append("file", file);
    if (itemNumber) fd.append("itemNumber", itemNumber);
    if (caption) fd.append("caption", caption);

    const res = await fetch(`/api/tailoring/orders/${order.id}/photos`, {
      method: "POST",
      body: fd,
    });
    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      setErrorMsg(data.error ?? "Erro ao enviar foto.");
      return;
    }
    setFeedbackMsg("Foto de imperfeicao previa adicionada a OS.");
    await loadOrder();
  }

  const isSelfSeller = Boolean(
    currentUser && order && currentUser.id === order.sellerId,
  );
  const canAuditRole =
    currentUser?.role === "AUDITOR_SALES" || currentUser?.role === "DIRECTOR";
  const canFinanceRole =
    currentUser?.role === "FINANCE" || currentUser?.role === "DIRECTOR";
  const canCancelRole =
    currentUser?.role === "DIRECTOR" ||
    currentUser?.role === "AUDITOR_SALES" ||
    currentUser?.role === "OPERATIONS";

  const gateVia3 = Boolean(order?.via3SignedReturned);
  const gateQc = order?.qcStatus === "APPROVED";
  const gateAudit08 = order?.dailyAuditStatus === "OK";
  const allThreeGatesOk = gateVia3 && gateQc && gateAudit08;

  const canSendToTailor =
    order?.status === "STAGE_1_ENTRY" || order?.status === "REWORK";
  const canReturnFromTailor = order?.status === "STAGE_2_SENT_TO_TAILOR";
  const canDoQc =
    order?.status === "STAGE_3_RETURNED_FROM_TAILOR" ||
    order?.status === "STAGE_4_QC";
  const canWhatsApp =
    (order?.status === "STAGE_4_QC" && order?.qcStatus === "APPROVED") ||
    order?.status === "STAGE_5_DELIVERED";
  const canDeliver =
    order?.status === "STAGE_4_QC" && order?.qcStatus === "APPROVED";

  return (
    <AppShell onUserLoaded={(u) => setCurrentUser(u)}>
      {loading ? (
        <div className="p-10 text-center text-sm text-[#9CA8A1]">
          Carregando detalhes da Ordem de Servico...
        </div>
      ) : !order ? (
        <div className="editorial-card p-8 text-center">
          <AlertCircle className="w-8 h-8 text-[#FCA5A5] mx-auto mb-2" />
          <p className="font-semibold text-[#F4F6F4]">
            {errorMsg ?? "OS nao encontrada."}
          </p>
          <Link
            href="/alfaiataria"
            className="inline-flex items-center gap-1.5 mt-4 text-xs font-semibold text-[#C6F135] hover:underline"
          >
            <ArrowLeft className="w-4 h-4" />
            Voltar para listagem
          </Link>
        </div>
      ) : (
        <div className="space-y-6 pb-12">
          {/* Barra superior */}
          <div className="editorial-card p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <Link
                href="/alfaiataria"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9CA8A1] hover:text-[#C6F135] mb-1.5 transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Voltar para Ordens de Servico
              </Link>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl sm:text-3xl font-bold tracking-[-0.03em] text-[#F4F6F4]">
                  <span className="font-mono text-[#C6F135]">{order.code}</span>
                  : {order.customerName}
                </h1>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-semibold border ${statusBadgeStyle(
                    order.status,
                  )}`}
                >
                  {ORDER_STATUS_LABELS[order.status]}
                </span>
                {isOrderOverdue(order) ? (
                  <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-500/15 text-[#FCA5A5] border border-rose-400/35 inline-flex items-center gap-1">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    Atrasada
                  </span>
                ) : null}
              </div>
              <p className="text-xs text-[#9CA8A1] mt-1.5">
                WhatsApp:{" "}
                <strong className="text-[#F4F6F4]">{order.customerPhone}</strong>{" "}
                | Vendedor:{" "}
                <strong className="text-[#F4F6F4]">
                  {order.seller?.name ?? "Nao informado"}
                </strong>{" "}
                | Localizacao:{" "}
                <strong className="text-[#F4F6F4]">
                  {LOCATION_LABELS[order.currentLocation]}
                </strong>{" "}
                | Compra: {formatDateBR(order.purchasedAt)} | Retorno previsto:{" "}
                <strong className="text-[#F4F6F4]">
                  {formatDateBR(order.expectedReturnAt)}
                </strong>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                href={`/os/${order.code}`}
                className="btn-glass inline-flex items-center gap-1.5 px-4 min-h-[42px] text-xs font-semibold"
              >
                <QrCode className="w-4 h-4 text-[#C6F135]" />
                <span>Tela QR</span>
              </Link>
              <Link
                href={`/alfaiataria/${order.code}/imprimir`}
                className="btn-volt inline-flex items-center gap-2 px-5 min-h-[42px] text-xs uppercase tracking-wider"
              >
                <Printer className="w-4 h-4" />
                <span>Imprimir 3 Vias</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {errorMsg ? (
            <div className="flex items-start gap-2.5 p-4 rounded-2xl bg-rose-500/15 border border-rose-400/35 text-sm text-[#FCA5A5]">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          ) : null}

          {feedbackMsg ? (
            <div className="flex items-start gap-2.5 p-4 rounded-2xl bg-emerald-500/15 border border-emerald-400/35 text-sm text-[#34D399]">
              <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
              <span>{feedbackMsg}</span>
            </div>
          ) : null}

          {/* Stepper Visual das 5 Etapas */}
          <div className="editorial-card p-5">
            <h2 className="text-[11px] font-mono uppercase tracking-[0.16em] text-[#9CA8A1] mb-3.5">
              Cadeia de Custodia da Peca (Via 2)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
              <StepPill
                num={1}
                title="Ajuste Marcado"
                done={true}
                active={order.status === "STAGE_1_ENTRY"}
                detail={formatDateBR(order.markedAt)}
              />
              <StepPill
                num={2}
                title="Envio ao Atelie"
                done={Boolean(order.sentToTailorAt)}
                active={order.status === "STAGE_2_SENT_TO_TAILOR"}
                detail={
                  order.tailorName
                    ? `${order.tailorName}${order.batchManifest ? ` (${order.batchManifest.code})` : ""}`
                    : "Pendente"
                }
              />
              <StepPill
                num={3}
                title="Retorno do Atelie"
                done={Boolean(order.returnedFromTailorAt)}
                active={order.status === "STAGE_3_RETURNED_FROM_TAILOR"}
                detail={
                  order.returnedFromTailorAt
                    ? order.via3SignedReturned
                      ? "Via 3 assinada OK"
                      : "Via 3 pendente"
                    : "Aguardando"
                }
              />
              <StepPill
                num={4}
                title="CQ Loja + WhatsApp"
                done={order.qcStatus === "APPROVED"}
                active={
                  order.status === "STAGE_4_QC" || order.status === "REWORK"
                }
                detail={
                  order.status === "REWORK"
                    ? `Retrabalho (${order.reworkCount})`
                    : QC_STATUS_LABELS[order.qcStatus]
                }
              />
              <StepPill
                num={5}
                title="Entrega Final"
                done={order.status === "STAGE_5_DELIVERED"}
                active={order.status === "STAGE_5_DELIVERED"}
                detail={
                  order.deliveredAt
                    ? formatDateBR(order.deliveredAt)
                    : "Aguardando cliente"
                }
              />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Coluna Principal */}
            <div className="lg:col-span-8 space-y-6">
              {/* ETAPA 1 */}
              <section className="editorial-card p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-3">
                  <div className="flex items-center gap-2">
                    <Scissors className="w-4 h-4 text-[#C6F135]" />
                    <h2 className="text-lg font-bold tracking-[-0.02em] text-[#F4F6F4]">
                      Etapa 1: Ajuste Marcado em Loja ({order.totalPieces} pecas)
                    </h2>
                  </div>
                  <span className="text-xs font-mono text-[#9CA8A1]">
                    Entrada: {formatDateTimeBR(order.markedAt)}
                  </span>
                </div>

                <div className="overflow-x-auto rounded-xl border border-white/[0.08]">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-white/[0.04] border-b border-white/[0.08] text-[#9CA8A1] font-mono uppercase text-[10px]">
                        <th className="py-2.5 px-3">Item</th>
                        <th className="py-2.5 px-3">Qtd</th>
                        <th className="py-2.5 px-3">Peca / Modelo / Cor</th>
                        <th className="py-2.5 px-3">Ajuste Solicitado</th>
                        <th className="py-2.5 px-3">Imperfeicao Previa</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.06]">
                      {order.items.map((item) => (
                        <tr key={item.id ?? item.itemNumber}>
                          <td className="py-2.5 px-3 font-mono font-bold text-[#C6F135]">
                            #{String(item.itemNumber).padStart(2, "0")}
                          </td>
                          <td className="py-2.5 px-3 font-mono text-[#F4F6F4]">
                            {item.quantity}
                          </td>
                          <td className="py-2.5 px-3 font-medium text-[#F4F6F4]">
                            {item.garmentDescription}
                          </td>
                          <td className="py-2.5 px-3 text-[#E6ECE8]">
                            {item.adjustmentRequested}
                          </td>
                          <td className="py-2.5 px-3 text-[#9CA8A1]">
                            {item.priorImperfection || "Sem registro"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Medidas em cm */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                  <div className="p-4 rounded-2xl bg-[#161C19] border border-white/[0.08] text-xs space-y-2">
                    <div className="flex items-center gap-1.5 font-mono font-bold uppercase text-[#C6F135]">
                      <Ruler className="w-3.5 h-3.5" />
                      <span>Medidas Camisa / Paleto</span>
                    </div>
                    <p className="text-[#9CA8A1]">
                      Itens:{" "}
                      <strong className="text-[#F4F6F4]">
                        {order.shirtItemRefs || "Nao informado"}
                      </strong>
                    </p>
                    <div className="grid grid-cols-2 gap-1.5 text-[#9CA8A1]">
                      <span>
                        Manga:{" "}
                        <strong className="text-[#F4F6F4] font-mono">
                          {order.shirtSleeveCm ?? "-"} cm
                        </strong>
                      </span>
                      <span>
                        Punho:{" "}
                        <strong className="text-[#F4F6F4] font-mono">
                          {order.shirtCuffCm ?? "-"} cm
                        </strong>
                      </span>
                      <span>
                        Colarinho:{" "}
                        <strong className="text-[#F4F6F4] font-mono">
                          {order.shirtCollarCm ?? "-"} cm
                        </strong>
                      </span>
                      <span>
                        Cintura:{" "}
                        <strong className="text-[#F4F6F4] font-mono">
                          {order.shirtWaistCm ?? "-"} cm
                        </strong>
                      </span>
                      <span>
                        Barra/Comp.:{" "}
                        <strong className="text-[#F4F6F4] font-mono">
                          {order.shirtLengthCm ?? "-"} cm
                        </strong>
                      </span>
                    </div>
                    {order.shirtShoulderNotes ? (
                      <p className="text-[#9CA8A1]">
                        Ombro/Obs:{" "}
                        <strong className="text-[#F4F6F4]">
                          {order.shirtShoulderNotes}
                        </strong>
                      </p>
                    ) : null}
                  </div>

                  <div className="p-4 rounded-2xl bg-[#161C19] border border-white/[0.08] text-xs space-y-2">
                    <div className="flex items-center gap-1.5 font-mono font-bold uppercase text-[#C6F135]">
                      <Ruler className="w-3.5 h-3.5" />
                      <span>Medidas Calca</span>
                    </div>
                    <p className="text-[#9CA8A1]">
                      Itens:{" "}
                      <strong className="text-[#F4F6F4]">
                        {order.pantsItemRefs || "Nao informado"}
                      </strong>
                    </p>
                    <div className="grid grid-cols-2 gap-1.5 text-[#9CA8A1]">
                      <span>
                        Barra/Comp.:{" "}
                        <strong className="text-[#F4F6F4] font-mono">
                          {order.pantsLengthCm ?? "-"} cm
                        </strong>
                      </span>
                      <span>
                        Tipo Barra:{" "}
                        <strong className="text-[#F4F6F4]">
                          {order.pantsHemType || "-"}
                        </strong>
                      </span>
                      <span>
                        Boca:{" "}
                        <strong className="text-[#F4F6F4] font-mono">
                          {order.pantsLegOpeningCm ?? "-"} cm
                        </strong>
                      </span>
                      <span>
                        Cintura:{" "}
                        <strong className="text-[#F4F6F4] font-mono">
                          {order.pantsWaistCm ?? "-"} cm
                        </strong>
                      </span>
                      <span>
                        Acao Cintura:{" "}
                        <strong className="text-[#F4F6F4]">
                          {order.pantsWaistAction || "-"}
                        </strong>
                      </span>
                    </div>
                  </div>
                </div>

                {order.generalNotes ? (
                  <p className="text-xs bg-white/[0.04] p-3.5 rounded-xl border border-white/[0.08] text-[#E6ECE8]">
                    <strong className="text-[#C6F135]">
                      Observacoes Gerais:
                    </strong>{" "}
                    {order.generalNotes}
                  </p>
                ) : null}

                {/* Fotos */}
                <div className="pt-3 border-t border-white/[0.08] space-y-3">
                  <div className="flex items-center gap-2">
                    <Camera className="w-4 h-4 text-[#C6F135]" />
                    <h3 className="text-sm font-bold text-[#F4F6F4]">
                      Fotos de Imperfeicao Previa ({order.photos.length})
                    </h3>
                  </div>

                  {order.photos.length > 0 ? (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      {order.photos.map((photo) => (
                        <a
                          key={photo.id}
                          href={photo.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="border border-white/[0.1] rounded-2xl overflow-hidden bg-[#161C19] block hover:border-[#C6F135]/50 transition-colors"
                        >
                          <div className="relative h-32 w-full bg-[#0A0D0C]">
                            <Image
                              src={photo.url}
                              alt={photo.caption || "Foto imperfeicao previa"}
                              fill
                              unoptimized
                              className="object-cover"
                            />
                          </div>
                          <div className="p-2.5 text-[11px]">
                            <p className="font-semibold text-[#C6F135]">
                              {photo.itemNumber
                                ? `Item #${String(photo.itemNumber).padStart(2, "0")}`
                                : "Geral"}
                            </p>
                            <p className="text-[#9CA8A1] truncate">
                              {photo.caption || "Sem legenda"}
                            </p>
                          </div>
                        </a>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-[#6E7B74]">
                      Nenhuma foto anexada ate o momento.
                    </p>
                  )}

                  {order.status !== "STAGE_5_DELIVERED" &&
                  order.status !== "CANCELLED" ? (
                    <div className="pt-2">
                      <PhotoUploadCompressor
                        mode="direct"
                        maxItemNumber={order.items.length || 10}
                        onDirectUpload={handlePhotoUpload}
                      />
                    </div>
                  ) : null}
                </div>
              </section>

              {/* ETAPA 2 */}
              <section className="editorial-card p-5 sm:p-6 space-y-3">
                <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
                  <div className="flex items-center gap-2">
                    <Send className="w-4 h-4 text-[#C6F135]" />
                    <h2 className="text-lg font-bold tracking-[-0.02em] text-[#F4F6F4]">
                      Etapa 2: Envio a Costureira / Atelie
                    </h2>
                  </div>
                  {order.sentToTailorAt ? (
                    <span className="text-xs font-mono text-[#34D399] font-semibold">
                      Enviado em {formatDateTimeBR(order.sentToTailorAt)}
                    </span>
                  ) : null}
                </div>

                {order.sentToTailorAt ? (
                  <div className="text-xs text-[#9CA8A1] grid grid-cols-1 sm:grid-cols-3 gap-3 bg-[#161C19] p-3.5 rounded-2xl border border-white/[0.08]">
                    <div>
                      <span className="text-[#6E7B74] block text-[10px] font-mono uppercase">
                        Atelie Destino
                      </span>
                      <strong className="text-[#F4F6F4]">
                        {order.tailorName || "Nao informado"}
                      </strong>
                    </div>
                    <div>
                      <span className="text-[#6E7B74] block text-[10px] font-mono uppercase">
                        Romaneio
                      </span>
                      <strong className="font-mono text-[#C6F135]">
                        {order.batchManifest?.code || "Envio individual"}
                      </strong>
                    </div>
                    <div>
                      <span className="text-[#6E7B74] block text-[10px] font-mono uppercase">
                        Enviado por
                      </span>
                      <strong className="text-[#F4F6F4]">
                        {order.sentBy?.name || "Nao informado"}
                      </strong>
                    </div>
                  </div>
                ) : null}

                {canSendToTailor ? (
                  <div className="flex flex-col sm:flex-row gap-2.5 items-end pt-1">
                    <div className="flex-1 w-full">
                      <label className="block text-[10px] font-mono uppercase text-[#9CA8A1] mb-1.5">
                        Atelie / Costureira Destino
                      </label>
                      <input
                        type="text"
                        value={tailorName}
                        onChange={(e) => setTailorName(e.target.value)}
                        className="editorial-input w-full h-11 px-3 text-sm"
                      />
                    </div>
                    <button
                      type="button"
                      disabled={busyAction !== null}
                      onClick={() =>
                        runTransition("SEND_TO_TAILOR", { tailorName })
                      }
                      className="btn-volt h-11 px-5 text-xs uppercase tracking-wider cursor-pointer disabled:opacity-50"
                    >
                      {busyAction === "SEND_TO_TAILOR"
                        ? "Enviando..."
                        : order.status === "REWORK"
                          ? "Reenviar (Retrabalho)"
                          : "Confirmar Envio"}
                    </button>
                    <Link
                      href="/alfaiataria/romaneio"
                      className="btn-glass h-11 px-4 text-xs font-semibold inline-flex items-center"
                    >
                      Enviar em Lote
                    </Link>
                  </div>
                ) : null}
              </section>

              {/* ETAPA 3 */}
              <section className="editorial-card p-5 sm:p-6 space-y-3">
                <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
                  <div className="flex items-center gap-2">
                    <Truck className="w-4 h-4 text-[#C6F135]" />
                    <h2 className="text-lg font-bold tracking-[-0.02em] text-[#F4F6F4]">
                      Etapa 3: Retorno do Atelie
                    </h2>
                  </div>
                  {order.returnedFromTailorAt ? (
                    <span className="text-xs font-mono text-[#34D399] font-semibold">
                      Retornou em {formatDateTimeBR(order.returnedFromTailorAt)}
                    </span>
                  ) : null}
                </div>

                {order.returnedFromTailorAt ? (
                  <div className="text-xs grid grid-cols-1 sm:grid-cols-3 gap-3 bg-[#161C19] p-3.5 rounded-2xl border border-white/[0.08]">
                    <div>
                      <span className="text-[#6E7B74] block text-[10px] font-mono uppercase">
                        Via 3 Assinada?
                      </span>
                      <strong
                        className={
                          order.via3SignedReturned
                            ? "text-[#34D399]"
                            : "text-[#FCA5A5]"
                        }
                      >
                        {order.via3SignedReturned
                          ? "Sim, grampeada na Via 2"
                          : "Nao retornou assinada"}
                      </strong>
                    </div>
                    <div>
                      <span className="text-[#6E7B74] block text-[10px] font-mono uppercase">
                        Valor do Servico
                      </span>
                      <strong className="font-mono text-[#F4F6F4]">
                        {formatCurrencyBRL(order.tailorServiceCost)}
                      </strong>
                    </div>
                    <div>
                      <span className="text-[#6E7B74] block text-[10px] font-mono uppercase">
                        Conferido por
                      </span>
                      <strong className="text-[#F4F6F4]">
                        {order.tailorConfirmedBy || "Nao informado"}
                      </strong>
                    </div>
                    {order.tailorReturnNotes ? (
                      <div className="sm:col-span-3 pt-2 border-t border-white/[0.07] text-[#9CA8A1]">
                        <span>Observacoes: </span>
                        <span className="text-[#F4F6F4]">
                          {order.tailorReturnNotes}
                        </span>
                      </div>
                    ) : null}
                  </div>
                ) : null}

                {canReturnFromTailor ? (
                  <div className="space-y-3 bg-[#161C19] p-4 rounded-2xl border border-white/[0.08]">
                    <label className="flex items-center gap-2.5 text-sm font-semibold text-[#F4F6F4] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={via3SignedReturned}
                        onChange={(e) =>
                          setVia3SignedReturned(e.target.checked)
                        }
                        className="w-4 h-4 accent-[#C6F135]"
                      />
                      <span>
                        Via 3 voltou assinada pela costureira/alfaiate? (Obrigatorio para pagamento)
                      </span>
                    </label>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[10px] font-mono uppercase text-[#9CA8A1] mb-1">
                          Valor do Servico (R$)
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          value={tailorServiceCost}
                          onChange={(e) => setTailorServiceCost(e.target.value)}
                          placeholder="Ex.: 85.00"
                          className="editorial-input w-full h-10 px-3 text-sm font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-mono uppercase text-[#9CA8A1] mb-1">
                          Recebido / Conferido por
                        </label>
                        <input
                          type="text"
                          value={tailorConfirmedBy}
                          onChange={(e) => setTailorConfirmedBy(e.target.value)}
                          placeholder={currentUser?.name || "Operador da loja"}
                          className="editorial-input w-full h-10 px-3 text-sm"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-mono uppercase text-[#9CA8A1] mb-1">
                        Observacoes do Retorno
                      </label>
                      <input
                        type="text"
                        value={tailorReturnNotes}
                        onChange={(e) => setTailorReturnNotes(e.target.value)}
                        placeholder="Ex.: Peca retornou passada e conforme Via 3"
                        className="editorial-input w-full h-10 px-3 text-sm"
                      />
                    </div>

                    <button
                      type="button"
                      disabled={busyAction !== null}
                      onClick={() =>
                        runTransition("RETURN_FROM_TAILOR", {
                          via3SignedReturned,
                          tailorServiceCost: tailorServiceCost
                            ? Number(tailorServiceCost)
                            : null,
                          tailorReturnNotes: tailorReturnNotes.trim() || null,
                          tailorConfirmedBy: tailorConfirmedBy.trim() || null,
                        })
                      }
                      className="btn-volt px-5 h-11 text-xs uppercase tracking-wider cursor-pointer disabled:opacity-50"
                    >
                      {busyAction === "RETURN_FROM_TAILOR"
                        ? "Salvando retorno..."
                        : "Registrar Retorno do Atelie"}
                    </button>
                  </div>
                ) : null}
              </section>

              {/* ETAPA 4 */}
              <section className="editorial-card p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-3">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#C6F135]" />
                    <h2 className="text-lg font-bold tracking-[-0.02em] text-[#F4F6F4]">
                      Etapa 4: Controle de Qualidade (CQ) na Loja
                    </h2>
                  </div>
                  <span className="text-xs font-mono text-[#9CA8A1]">
                    {QC_STATUS_LABELS[order.qcStatus]} (Retrabalhos:{" "}
                    {order.reworkCount})
                  </span>
                </div>

                {order.qcNotes ? (
                  <p className="text-xs bg-[#161C19] p-3.5 rounded-xl border border-white/[0.08] text-[#E6ECE8]">
                    <strong className="text-[#C6F135]">Notas do CQ:</strong>{" "}
                    {order.qcNotes}{" "}
                    {order.qcCheckedBy ? `(por ${order.qcCheckedBy.name})` : ""}
                  </p>
                ) : null}

                {canDoQc ? (
                  <div className="space-y-3 bg-[#161C19] p-4 rounded-2xl border border-white/[0.08]">
                    <div>
                      <label className="block text-[10px] font-mono uppercase text-[#9CA8A1] mb-1.5">
                        Parecer / Motivo (obrigatorio se reprovar para retrabalho)
                      </label>
                      <input
                        type="text"
                        value={qcNotes}
                        onChange={(e) => setQcNotes(e.target.value)}
                        placeholder="Ex.: Caimento perfeito ou descreva o ajuste pendente..."
                        className="editorial-input w-full h-11 px-3 text-sm"
                      />
                    </div>
                    <div className="flex flex-wrap gap-2.5">
                      <button
                        type="button"
                        disabled={busyAction !== null}
                        onClick={() =>
                          runTransition("QC_APPROVE", {
                            qcNotes: qcNotes.trim() || null,
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-5 h-11 rounded-full bg-emerald-500 hover:bg-emerald-400 text-[#0A0D0C] text-xs font-bold uppercase tracking-wider cursor-pointer disabled:opacity-50"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Tudo OK Aprovado</span>
                      </button>
                      <button
                        type="button"
                        disabled={busyAction !== null}
                        onClick={() =>
                          runTransition("QC_REPROVE", {
                            qcNotes: qcNotes.trim(),
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-5 h-11 rounded-full bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/40 text-[#FCA5A5] text-xs font-bold uppercase tracking-wider cursor-pointer disabled:opacity-50"
                      >
                        <RotateCcw className="w-4 h-4" />
                        <span>Reprovado Retrabalho</span>
                      </button>
                    </div>
                  </div>
                ) : null}

                {/* Botao Destaque WhatsApp 1-Clique */}
                {canWhatsApp ? (
                  <div className="p-4 sm:p-5 rounded-2xl bg-[#083A18]/75 border border-[#C6F135]/40 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                      <p className="text-sm font-bold text-[#C6F135]">
                        Peca pronta para retirada! Avisar cliente via WhatsApp
                      </p>
                      <p className="text-xs text-[#D6E6DC] mt-1">
                        {order.clientNotifiedAt
                          ? `Ultima notificacao registrada em ${formatDateTimeBR(
                              order.clientNotifiedAt,
                            )}${
                              order.clientNotifiedBy
                                ? ` por ${order.clientNotifiedBy.name}`
                                : ""
                            }`
                          : "Clique para registrar na auditoria e abrir conversa pronta no WhatsApp."}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={busyAction !== null}
                      onClick={handleWhatsAppNotify}
                      className="btn-volt inline-flex items-center justify-center gap-2 px-5 h-12 text-xs uppercase tracking-wider cursor-pointer disabled:opacity-50 shrink-0"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>
                        {busyAction === "WHATSAPP"
                          ? "Abrindo..."
                          : "WhatsApp 1-Clique"}
                      </span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : null}
              </section>

              {/* ETAPA 5 */}
              <section className="editorial-card p-5 sm:p-6 space-y-3">
                <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
                  <div className="flex items-center gap-2">
                    <PackageCheck className="w-4 h-4 text-[#C6F135]" />
                    <h2 className="text-lg font-bold tracking-[-0.02em] text-[#F4F6F4]">
                      Etapa 5: Entrega Final ao Cliente
                    </h2>
                  </div>
                  {order.deliveredAt ? (
                    <span className="text-xs font-mono text-[#34D399] font-semibold">
                      Entregue em {formatDateTimeBR(order.deliveredAt)}
                    </span>
                  ) : null}
                </div>

                {order.deliveredAt ? (
                  <div className="text-xs bg-emerald-500/15 border border-emerald-400/30 rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <span className="text-[#9CA8A1] block text-[10px] font-mono uppercase">
                        Entregue por
                      </span>
                      <strong className="text-[#F4F6F4]">
                        {order.deliveredBy?.name || "Nao informado"}
                      </strong>
                    </div>
                    <div>
                      <span className="text-[#9CA8A1] block text-[10px] font-mono uppercase">
                        Recebido por
                      </span>
                      <strong className="text-[#F4F6F4]">
                        {order.receivedByName || order.customerName}
                      </strong>
                    </div>
                    <div>
                      <span className="text-[#9CA8A1] block text-[10px] font-mono uppercase">
                        Data e Hora
                      </span>
                      <strong className="font-mono text-[#34D399]">
                        {formatDateTimeBR(order.deliveredAt)}
                      </strong>
                    </div>
                  </div>
                ) : canDeliver ? (
                  <div className="flex flex-col sm:flex-row gap-3 items-end bg-[#161C19] p-4 rounded-2xl border border-white/[0.08]">
                    <div className="flex-1 w-full">
                      <label className="block text-[10px] font-mono uppercase text-[#9CA8A1] mb-1.5">
                        Nome de quem retirou a peca
                      </label>
                      <input
                        type="text"
                        value={receivedByName}
                        onChange={(e) => setReceivedByName(e.target.value)}
                        className="editorial-input w-full h-11 px-3 text-sm"
                      />
                    </div>
                    <button
                      type="button"
                      disabled={busyAction !== null}
                      onClick={() =>
                        runTransition("DELIVER", {
                          receivedByName:
                            receivedByName.trim() || order.customerName,
                        })
                      }
                      className="btn-volt h-11 px-5 text-xs uppercase tracking-wider cursor-pointer disabled:opacity-50"
                    >
                      Confirmar Entrega Final
                    </button>
                  </div>
                ) : (
                  <p className="text-xs text-[#6E7B74]">
                    A entrega final e habilitada apos aprovacao no Controle de Qualidade (Etapa 4).
                  </p>
                )}
              </section>
            </div>

            {/* Coluna Lateral */}
            <div className="lg:col-span-4 space-y-6">
              {/* Auditoria Diaria 08h00 */}
              <section className="editorial-card p-5 space-y-3.5">
                <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
                  <div className="flex items-center gap-2">
                    <ClipboardCheck className="w-4 h-4 text-[#C6F135]" />
                    <h2 className="text-base font-bold text-[#F4F6F4]">
                      Auditoria Diaria 08h00
                    </h2>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                      order.dailyAuditStatus === "OK"
                        ? "bg-emerald-500/15 text-[#34D399] border-emerald-400/30"
                        : order.dailyAuditStatus === "ISSUE"
                          ? "bg-rose-500/15 text-[#FCA5A5] border-rose-400/30"
                          : "bg-amber-500/15 text-[#FBBF24] border-amber-400/30"
                    }`}
                  >
                    {DAILY_AUDIT_LABELS[order.dailyAuditStatus]}
                  </span>
                </div>

                {order.dailyAuditDate ? (
                  <div className="text-xs text-[#9CA8A1] bg-[#161C19] p-3.5 rounded-xl border border-white/[0.08] space-y-1">
                    <p>
                      Auditor(a):{" "}
                      <strong className="text-[#F4F6F4]">
                        {order.dailyAuditBy?.name || "-"}
                      </strong>
                    </p>
                    <p>Data: {formatDateTimeBR(order.dailyAuditDate)}</p>
                    {order.dailyAuditNotes ? (
                      <p>Notas: {order.dailyAuditNotes}</p>
                    ) : null}
                  </div>
                ) : null}

                {isSelfSeller ? (
                  <div className="p-3.5 rounded-xl bg-rose-500/15 border border-rose-400/35 text-xs text-[#FCA5A5] flex items-start gap-2.5">
                    <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold">Bloqueio Anti-Autoauditoria</p>
                      <p className="mt-1 leading-relaxed">
                        Voce e o(a) vendedor(a) desta OS. Pela regra de compliance, voce nao pode auditar a propria venda. Solicite a substituta ou a diretoria.
                      </p>
                    </div>
                  </div>
                ) : canAuditRole && order.status !== "CANCELLED" ? (
                  <div className="space-y-2.5 pt-1">
                    <input
                      type="text"
                      value={auditNotes}
                      onChange={(e) => setAuditNotes(e.target.value)}
                      placeholder="Observacoes da conferencia 08h00..."
                      className="editorial-input w-full h-10 px-3 text-xs"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={busyAction !== null}
                        onClick={() => handleAudit08h("OK")}
                        className="h-10 rounded-full bg-emerald-500 hover:bg-emerald-400 text-[#0A0D0C] text-xs font-bold cursor-pointer disabled:opacity-50"
                      >
                        Auditar OK
                      </button>
                      <button
                        type="button"
                        disabled={busyAction !== null}
                        onClick={() => handleAudit08h("ISSUE")}
                        className="h-10 rounded-full bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-[#FBBF24] text-xs font-bold cursor-pointer disabled:opacity-50"
                      >
                        Divergencia
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-[#6E7B74]">
                    Disponivel apenas para Auditoria Comercial ou Diretoria (diferente do vendedor).
                  </p>
                )}
              </section>

              {/* Trava Tripla Financeira */}
              <section className="editorial-card p-5 space-y-3.5">
                <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
                  <div className="flex items-center gap-2">
                    <Wallet className="w-4 h-4 text-[#C6F135]" />
                    <h2 className="text-base font-bold text-[#F4F6F4]">
                      Supervisao e Financeiro
                    </h2>
                  </div>
                  {order.paymentReleased ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-[#34D399] border border-emerald-400/30 text-[11px] font-bold">
                      <Unlock className="w-3 h-3" />
                      Liberado
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/15 text-[#FBBF24] border border-amber-400/30 text-[11px] font-bold">
                      <Lock className="w-3 h-3" />
                      Travado
                    </span>
                  )}
                </div>

                <div className="text-xs space-y-2.5">
                  <p className="text-[#9CA8A1]">
                    Valor informado do Atelie:{" "}
                    <strong className="font-mono text-[#F4F6F4]">
                      {formatCurrencyBRL(order.tailorServiceCost)}
                    </strong>
                  </p>

                  <div className="space-y-2 bg-[#161C19] p-3.5 rounded-xl border border-white/[0.08]">
                    <p className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#9CA8A1] mb-1">
                      Checklist Trava Tripla (3/3 obrigatorias)
                    </p>
                    <GateRow
                      label="1. Via 3 voltou assinada"
                      ok={gateVia3}
                    />
                    <GateRow label="2. CQ Etapa 4 Aprovado" ok={gateQc} />
                    <GateRow
                      label="3. Auditoria 08h00 OK"
                      ok={gateAudit08}
                    />
                  </div>
                </div>

                {order.paymentReleased ? (
                  <div className="p-3.5 rounded-xl bg-emerald-500/15 border border-emerald-400/30 text-xs text-[#34D399] space-y-1">
                    <p className="font-bold">Pagamento liberado</p>
                    <p>
                      Por {order.paymentReleasedBy?.name || "-"} em{" "}
                      {formatDateTimeBR(order.paymentReleasedAt)}
                    </p>
                    {order.paymentNotes ? (
                      <p>Obs: {order.paymentNotes}</p>
                    ) : null}
                  </div>
                ) : canFinanceRole && order.status !== "CANCELLED" ? (
                  <div className="space-y-2.5 pt-1">
                    <input
                      type="text"
                      value={paymentNotes}
                      onChange={(e) => setPaymentNotes(e.target.value)}
                      placeholder="Nota de liberacao / lote pagamento..."
                      className="editorial-input w-full h-10 px-3 text-xs"
                    />
                    <button
                      type="button"
                      disabled={busyAction !== null || !allThreeGatesOk}
                      onClick={handleFinanceRelease}
                      className="btn-volt w-full h-11 text-xs uppercase tracking-wider cursor-pointer disabled:opacity-40"
                    >
                      {allThreeGatesOk
                        ? "Liberar Pagamento ao Atelie"
                        : "Bloqueado: conclua as 3 travas"}
                    </button>
                  </div>
                ) : (
                  <p className="text-xs text-[#6E7B74]">
                    Liberacao exclusiva para Financeiro ou Diretoria apos as 3 travas.
                  </p>
                )}
              </section>

              {/* Cancelamento Auditado */}
              {canCancelRole &&
              order.status !== "STAGE_5_DELIVERED" &&
              order.status !== "CANCELLED" ? (
                <section className="editorial-card p-5 space-y-3">
                  <button
                    type="button"
                    onClick={() => setShowCancelBox((prev) => !prev)}
                    className="w-full flex items-center justify-between text-xs font-semibold text-[#FCA5A5] cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Ban className="w-4 h-4" />
                      Cancelar OS com justificativa
                    </span>
                    <span>{showCancelBox ? "Fechar" : "Expandir"}</span>
                  </button>

                  {showCancelBox ? (
                    <div className="space-y-2.5 pt-1">
                      <p className="text-[11px] text-[#9CA8A1]">
                        OSs nunca sao apagadas do sistema. O cancelamento preserva o historico integral.
                      </p>
                      <textarea
                        rows={2}
                        value={cancellationReason}
                        onChange={(e) => setCancellationReason(e.target.value)}
                        placeholder="Informe o motivo detalhado do cancelamento..."
                        className="editorial-input w-full p-2.5 text-xs"
                      />
                      <button
                        type="button"
                        disabled={
                          busyAction !== null ||
                          cancellationReason.trim().length < 5
                        }
                        onClick={() =>
                          runTransition("CANCEL", {
                            cancellationReason: cancellationReason.trim(),
                          })
                        }
                        className="w-full h-10 rounded-full bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/40 text-[#FCA5A5] text-xs font-bold cursor-pointer disabled:opacity-50"
                      >
                        Confirmar Cancelamento Auditado
                      </button>
                    </div>
                  ) : null}
                </section>
              ) : null}

              {order.status === "CANCELLED" ? (
                <section className="p-4 rounded-2xl bg-rose-500/15 border border-rose-400/35 text-xs text-[#FCA5A5]">
                  <p className="font-bold">OS Cancelada</p>
                  <p className="mt-1">
                    Motivo: {order.cancellationReason || "Nao informado"}
                  </p>
                </section>
              ) : null}

              {/* Trilha de Auditoria Imutavel */}
              <section className="editorial-card p-5 space-y-3">
                <div className="flex items-center gap-2 border-b border-white/[0.08] pb-3">
                  <History className="w-4 h-4 text-[#C6F135]" />
                  <h2 className="text-base font-bold text-[#F4F6F4]">
                    Trilha de Auditoria Imutavel
                  </h2>
                </div>

                {auditLogs.length === 0 ? (
                  <p className="text-xs text-[#6E7B74]">
                    Nenhum evento registrado ainda.
                  </p>
                ) : (
                  <ul className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
                    {auditLogs.map((log) => (
                      <li
                        key={log.id}
                        className="p-3 rounded-xl bg-[#161C19] border border-white/[0.07] text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono font-semibold text-[#C6F135] text-[11px]">
                            {log.action}
                          </span>
                          <span className="text-[10px] font-mono text-[#6E7B74]">
                            {formatDateTimeBR(log.createdAt)}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#9CA8A1] mt-1">
                          Operador: {log.actor?.name || "Sistema"}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}

function StepPill({
  num,
  title,
  done,
  active,
  detail,
}: {
  num: number;
  title: string;
  done: boolean;
  active: boolean;
  detail: string;
}) {
  return (
    <div
      className={`p-3.5 rounded-2xl border text-xs transition-all ${
        active
          ? "bg-[#083A18]/80 text-[#F4F6F4] border-[#C6F135] shadow-md"
          : done
            ? "bg-emerald-500/10 text-[#F4F6F4] border-emerald-400/30"
            : "bg-[#161C19] text-[#9CA8A1] border-white/[0.08]"
      }`}
    >
      <div className="flex items-center justify-between gap-1">
        <span
          className={`font-mono font-bold text-[10px] tracking-wider ${
            active
              ? "text-[#C6F135]"
              : done
                ? "text-[#34D399]"
                : "text-[#6E7B74]"
          }`}
        >
          ETAPA 0{num}
        </span>
        {done ? (
          <CheckCircle2
            className={`w-3.5 h-3.5 ${
              active ? "text-[#C6F135]" : "text-[#34D399]"
            }`}
          />
        ) : null}
      </div>
      <p className="font-bold mt-1.5 text-[#F4F6F4]">{title}</p>
      <p className="text-[11px] mt-0.5 truncate text-[#9CA8A1]">{detail}</p>
    </div>
  );
}

function GateRow({ label, ok }: { label: string; ok: boolean }) {
  return (
    <div className="flex items-center justify-between gap-2 text-xs">
      <span className={ok ? "text-[#F4F6F4]" : "text-[#6E7B74]"}>{label}</span>
      <span
        className={`font-mono font-bold ${
          ok ? "text-[#34D399]" : "text-[#FCA5A5]"
        }`}
      >
        {ok ? "OK" : "Pendente"}
      </span>
    </div>
  );
}
