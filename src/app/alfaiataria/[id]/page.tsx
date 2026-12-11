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
        <div className="p-10 text-center text-sm text-[#516056]">
          Carregando detalhes da Ordem de Servico...
        </div>
      ) : !order ? (
        <div className="atelier-card p-8 text-center">
          <AlertCircle className="w-8 h-8 text-[#991B1B] mx-auto mb-2" />
          <p className="font-semibold text-[#16211A]">
            {errorMsg ?? "OS nao encontrada."}
          </p>
          <Link
            href="/alfaiataria"
            className="inline-flex items-center gap-1.5 mt-4 text-xs font-bold text-[#083A18] hover:underline"
          >
            <ArrowLeft className="w-4 h-4" />
            Voltar para listagem
          </Link>
        </div>
      ) : (
        <div className="space-y-6 pb-12">
          {/* Barra superior */}
          <div className="atelier-card-strong p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <Link
                href="/alfaiataria"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#516056] hover:text-[#083A18] mb-1.5 transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Voltar para Ordens de Servico
              </Link>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-[-0.02em] text-[#16211A]">
                  <span className="font-mono text-[#083A18]">{order.code}</span>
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
                  <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-[#FEE2E2] text-[#991B1B] border border-[#991B1B] inline-flex items-center gap-1">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    Atrasada
                  </span>
                ) : null}
              </div>
              <p className="text-xs text-[#516056] mt-1.5">
                WhatsApp:{" "}
                <strong className="text-[#16211A]">{order.customerPhone}</strong>{" "}
                | Vendedor:{" "}
                <strong className="text-[#16211A]">
                  {order.seller?.name ?? "Nao informado"}
                </strong>{" "}
                | Localizacao:{" "}
                <strong className="text-[#16211A]">
                  {LOCATION_LABELS[order.currentLocation]}
                </strong>{" "}
                | Compra: {formatDateBR(order.purchasedAt)} | Retorno previsto:{" "}
                <strong className="text-[#16211A]">
                  {formatDateBR(order.expectedReturnAt)}
                </strong>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                href={`/os/${order.code}`}
                className="btn-paper inline-flex items-center gap-1.5 px-4 min-h-[42px] text-xs"
              >
                <QrCode className="w-4 h-4 text-[#083A18]" />
                <span>Tela QR</span>
              </Link>
              <Link
                href={`/alfaiataria/${order.code}/imprimir`}
                className="btn-forest inline-flex items-center gap-2 px-5 min-h-[42px] text-xs"
              >
                <Printer className="w-4 h-4 text-[#D9F25C]" />
                <span>Imprimir 3 Vias</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {errorMsg ? (
            <div className="flex items-start gap-2.5 p-4 rounded-2xl bg-[#FEE2E2] border-[1.5px] border-[#991B1B] text-sm text-[#991B1B] font-medium">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          ) : null}

          {feedbackMsg ? (
            <div className="flex items-start gap-2.5 p-4 rounded-2xl bg-[#D1FAE5] border-[1.5px] border-[#083A18] text-sm text-[#083A18] font-medium">
              <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
              <span>{feedbackMsg}</span>
            </div>
          ) : null}

          {/* Stepper Visual das 5 Etapas */}
          <div className="atelier-card p-5">
            <h2 className="font-display text-sm font-bold uppercase tracking-wider text-[#516056] mb-3.5">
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
              <section className="atelier-card p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EDE8DC] pb-3">
                  <div className="flex items-center gap-2">
                    <Scissors className="w-4 h-4 text-[#083A18]" />
                    <h2 className="font-display text-lg font-bold text-[#16211A]">
                      Etapa 1: Ajuste Marcado em Loja ({order.totalPieces} pecas)
                    </h2>
                  </div>
                  <span className="text-xs font-mono text-[#516056]">
                    Entrada: {formatDateTimeBR(order.markedAt)}
                  </span>
                </div>

                <div className="overflow-x-auto rounded-2xl border-[1.5px] border-[#CFC7B5]">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#EDE8DC] border-b border-[#CFC7B5] text-[#16211A] font-mono uppercase text-[10px]">
                        <th className="py-2.5 px-3">Item</th>
                        <th className="py-2.5 px-3">Qtd</th>
                        <th className="py-2.5 px-3">Peca / Modelo / Cor</th>
                        <th className="py-2.5 px-3">Ajuste Solicitado</th>
                        <th className="py-2.5 px-3">Imperfeicao Previa</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EDE8DC]">
                      {order.items.map((item) => (
                        <tr key={item.id ?? item.itemNumber}>
                          <td className="py-2.5 px-3 font-mono font-bold text-[#083A18]">
                            #{String(item.itemNumber).padStart(2, "0")}
                          </td>
                          <td className="py-2.5 px-3 font-mono text-[#16211A]">
                            {item.quantity}
                          </td>
                          <td className="py-2.5 px-3 font-semibold text-[#16211A]">
                            {item.garmentDescription}
                          </td>
                          <td className="py-2.5 px-3 text-[#16211A]">
                            {item.adjustmentRequested}
                          </td>
                          <td className="py-2.5 px-3 text-[#516056]">
                            {item.priorImperfection || "Sem registro"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Medidas em cm */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                  <div className="p-4 rounded-2xl bg-[#FBF9F5] border border-[#CFC7B5] text-xs space-y-2">
                    <div className="flex items-center gap-1.5 font-mono font-bold uppercase text-[#083A18]">
                      <Ruler className="w-3.5 h-3.5" />
                      <span>Medidas Camisa / Paleto</span>
                    </div>
                    <p className="text-[#516056]">
                      Itens:{" "}
                      <strong className="text-[#16211A]">
                        {order.shirtItemRefs || "Nao informado"}
                      </strong>
                    </p>
                    <div className="grid grid-cols-2 gap-1.5 text-[#516056]">
                      <span>
                        Manga:{" "}
                        <strong className="text-[#16211A] font-mono">
                          {order.shirtSleeveCm ?? "-"} cm
                        </strong>
                      </span>
                      <span>
                        Punho:{" "}
                        <strong className="text-[#16211A] font-mono">
                          {order.shirtCuffCm ?? "-"} cm
                        </strong>
                      </span>
                      <span>
                        Colarinho:{" "}
                        <strong className="text-[#16211A] font-mono">
                          {order.shirtCollarCm ?? "-"} cm
                        </strong>
                      </span>
                      <span>
                        Cintura:{" "}
                        <strong className="text-[#16211A] font-mono">
                          {order.shirtWaistCm ?? "-"} cm
                        </strong>
                      </span>
                      <span>
                        Barra/Comp.:{" "}
                        <strong className="text-[#16211A] font-mono">
                          {order.shirtLengthCm ?? "-"} cm
                        </strong>
                      </span>
                    </div>
                    {order.shirtShoulderNotes ? (
                      <p className="text-[#516056]">
                        Ombro/Obs:{" "}
                        <strong className="text-[#16211A]">
                          {order.shirtShoulderNotes}
                        </strong>
                      </p>
                    ) : null}
                  </div>

                  <div className="p-4 rounded-2xl bg-[#FBF9F5] border border-[#CFC7B5] text-xs space-y-2">
                    <div className="flex items-center gap-1.5 font-mono font-bold uppercase text-[#083A18]">
                      <Ruler className="w-3.5 h-3.5" />
                      <span>Medidas Calca</span>
                    </div>
                    <p className="text-[#516056]">
                      Itens:{" "}
                      <strong className="text-[#16211A]">
                        {order.pantsItemRefs || "Nao informado"}
                      </strong>
                    </p>
                    <div className="grid grid-cols-2 gap-1.5 text-[#516056]">
                      <span>
                        Barra/Comp.:{" "}
                        <strong className="text-[#16211A] font-mono">
                          {order.pantsLengthCm ?? "-"} cm
                        </strong>
                      </span>
                      <span>
                        Tipo Barra:{" "}
                        <strong className="text-[#16211A]">
                          {order.pantsHemType || "-"}
                        </strong>
                      </span>
                      <span>
                        Boca:{" "}
                        <strong className="text-[#16211A] font-mono">
                          {order.pantsLegOpeningCm ?? "-"} cm
                        </strong>
                      </span>
                      <span>
                        Cintura:{" "}
                        <strong className="text-[#16211A] font-mono">
                          {order.pantsWaistCm ?? "-"} cm
                        </strong>
                      </span>
                      <span>
                        Acao Cintura:{" "}
                        <strong className="text-[#16211A]">
                          {order.pantsWaistAction || "-"}
                        </strong>
                      </span>
                    </div>
                  </div>
                </div>

                {order.generalNotes ? (
                  <p className="text-xs bg-[#EDE8DC] p-3.5 rounded-xl border border-[#CFC7B5] text-[#16211A]">
                    <strong>Observacoes Gerais:</strong> {order.generalNotes}
                  </p>
                ) : null}

                {/* Fotos */}
                <div className="pt-3 border-t border-[#EDE8DC] space-y-3">
                  <div className="flex items-center gap-2">
                    <Camera className="w-4 h-4 text-[#083A18]" />
                    <h3 className="text-sm font-bold text-[#16211A]">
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
                          className="border-[1.5px] border-[#16211A] rounded-2xl overflow-hidden bg-[#FBF9F5] block hover:shadow-[3px_3px_0px_#16211A] transition-shadow"
                        >
                          <div className="relative h-32 w-full bg-[#EDE8DC]">
                            <Image
                              src={photo.url}
                              alt={photo.caption || "Foto imperfeicao previa"}
                              fill
                              unoptimized
                              className="object-cover"
                            />
                          </div>
                          <div className="p-2.5 text-[11px]">
                            <p className="font-bold text-[#083A18]">
                              {photo.itemNumber
                                ? `Item #${String(photo.itemNumber).padStart(2, "0")}`
                                : "Geral"}
                            </p>
                            <p className="text-[#516056] truncate">
                              {photo.caption || "Sem legenda"}
                            </p>
                          </div>
                        </a>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-[#76847B]">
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
              <section className="atelier-card p-5 sm:p-6 space-y-3">
                <div className="flex items-center justify-between border-b border-[#EDE8DC] pb-3">
                  <div className="flex items-center gap-2">
                    <Send className="w-4 h-4 text-[#083A18]" />
                    <h2 className="font-display text-lg font-bold text-[#16211A]">
                      Etapa 2: Envio a Costureira / Atelie
                    </h2>
                  </div>
                  {order.sentToTailorAt ? (
                    <span className="text-xs font-mono text-[#083A18] font-bold">
                      Enviado em {formatDateTimeBR(order.sentToTailorAt)}
                    </span>
                  ) : null}
                </div>

                {order.sentToTailorAt ? (
                  <div className="text-xs text-[#516056] grid grid-cols-1 sm:grid-cols-3 gap-3 bg-[#FBF9F5] p-3.5 rounded-2xl border border-[#CFC7B5]">
                    <div>
                      <span className="text-[#76847B] block text-[10px] font-mono uppercase">
                        Atelie Destino
                      </span>
                      <strong className="text-[#16211A]">
                        {order.tailorName || "Nao informado"}
                      </strong>
                    </div>
                    <div>
                      <span className="text-[#76847B] block text-[10px] font-mono uppercase">
                        Romaneio
                      </span>
                      <strong className="font-mono text-[#083A18]">
                        {order.batchManifest?.code || "Envio individual"}
                      </strong>
                    </div>
                    <div>
                      <span className="text-[#76847B] block text-[10px] font-mono uppercase">
                        Enviado por
                      </span>
                      <strong className="text-[#16211A]">
                        {order.sentBy?.name || "Nao informado"}
                      </strong>
                    </div>
                  </div>
                ) : null}

                {canSendToTailor ? (
                  <div className="flex flex-col sm:flex-row gap-2.5 items-end pt-1">
                    <div className="flex-1 w-full">
                      <label className="block text-xs font-semibold text-[#516056] mb-1.5">
                        Atelie / Costureira Destino
                      </label>
                      <input
                        type="text"
                        value={tailorName}
                        onChange={(e) => setTailorName(e.target.value)}
                        className="atelier-input w-full h-11 px-3 text-sm"
                      />
                    </div>
                    <button
                      type="button"
                      disabled={busyAction !== null}
                      onClick={() =>
                        runTransition("SEND_TO_TAILOR", { tailorName })
                      }
                      className="btn-forest h-11 px-5 text-xs cursor-pointer disabled:opacity-50"
                    >
                      {busyAction === "SEND_TO_TAILOR"
                        ? "Enviando..."
                        : order.status === "REWORK"
                          ? "Reenviar (Retrabalho)"
                          : "Confirmar Envio"}
                    </button>
                    <Link
                      href="/alfaiataria/romaneio"
                      className="btn-paper h-11 px-4 text-xs inline-flex items-center"
                    >
                      Enviar em Lote
                    </Link>
                  </div>
                ) : null}
              </section>

              {/* ETAPA 3 */}
              <section className="atelier-card p-5 sm:p-6 space-y-3">
                <div className="flex items-center justify-between border-b border-[#EDE8DC] pb-3">
                  <div className="flex items-center gap-2">
                    <Truck className="w-4 h-4 text-[#083A18]" />
                    <h2 className="font-display text-lg font-bold text-[#16211A]">
                      Etapa 3: Retorno do Atelie
                    </h2>
                  </div>
                  {order.returnedFromTailorAt ? (
                    <span className="text-xs font-mono text-[#083A18] font-bold">
                      Retornou em {formatDateTimeBR(order.returnedFromTailorAt)}
                    </span>
                  ) : null}
                </div>

                {order.returnedFromTailorAt ? (
                  <div className="text-xs grid grid-cols-1 sm:grid-cols-3 gap-3 bg-[#FBF9F5] p-3.5 rounded-2xl border border-[#CFC7B5]">
                    <div>
                      <span className="text-[#76847B] block text-[10px] font-mono uppercase">
                        Via 3 Assinada?
                      </span>
                      <strong
                        className={
                          order.via3SignedReturned
                            ? "text-[#083A18]"
                            : "text-[#991B1B]"
                        }
                      >
                        {order.via3SignedReturned
                          ? "Sim, grampeada na Via 2"
                          : "Nao retornou assinada"}
                      </strong>
                    </div>
                    <div>
                      <span className="text-[#76847B] block text-[10px] font-mono uppercase">
                        Valor do Servico
                      </span>
                      <strong className="font-mono text-[#16211A]">
                        {formatCurrencyBRL(order.tailorServiceCost)}
                      </strong>
                    </div>
                    <div>
                      <span className="text-[#76847B] block text-[10px] font-mono uppercase">
                        Conferido por
                      </span>
                      <strong className="text-[#16211A]">
                        {order.tailorConfirmedBy || "Nao informado"}
                      </strong>
                    </div>
                    {order.tailorReturnNotes ? (
                      <div className="sm:col-span-3 pt-2 border-t border-[#EDE8DC] text-[#516056]">
                        <span>Observacoes: </span>
                        <span className="text-[#16211A]">
                          {order.tailorReturnNotes}
                        </span>
                      </div>
                    ) : null}
                  </div>
                ) : null}

                {canReturnFromTailor ? (
                  <div className="space-y-3 bg-[#FBF9F5] p-4 rounded-2xl border border-[#CFC7B5]">
                    <label className="flex items-center gap-2.5 text-sm font-semibold text-[#16211A] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={via3SignedReturned}
                        onChange={(e) =>
                          setVia3SignedReturned(e.target.checked)
                        }
                        className="w-4 h-4 accent-[#083A18]"
                      />
                      <span>
                        Via 3 voltou assinada pela costureira/alfaiate? (Obrigatorio para pagamento)
                      </span>
                    </label>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-[#516056] mb-1">
                          Valor do Servico (R$)
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          value={tailorServiceCost}
                          onChange={(e) => setTailorServiceCost(e.target.value)}
                          placeholder="Ex.: 85.00"
                          className="atelier-input w-full h-10 px-3 text-sm font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#516056] mb-1">
                          Recebido / Conferido por
                        </label>
                        <input
                          type="text"
                          value={tailorConfirmedBy}
                          onChange={(e) => setTailorConfirmedBy(e.target.value)}
                          placeholder={currentUser?.name || "Operador da loja"}
                          className="atelier-input w-full h-10 px-3 text-sm"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#516056] mb-1">
                        Observacoes do Retorno
                      </label>
                      <input
                        type="text"
                        value={tailorReturnNotes}
                        onChange={(e) => setTailorReturnNotes(e.target.value)}
                        placeholder="Ex.: Peca retornou passada e conforme Via 3"
                        className="atelier-input w-full h-10 px-3 text-sm"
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
                      className="btn-forest px-5 h-11 text-xs cursor-pointer disabled:opacity-50"
                    >
                      {busyAction === "RETURN_FROM_TAILOR"
                        ? "Salvando retorno..."
                        : "Registrar Retorno do Atelie"}
                    </button>
                  </div>
                ) : null}
              </section>

              {/* ETAPA 4 */}
              <section className="atelier-card p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EDE8DC] pb-3">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#083A18]" />
                    <h2 className="font-display text-lg font-bold text-[#16211A]">
                      Etapa 4: Controle de Qualidade (CQ) na Loja
                    </h2>
                  </div>
                  <span className="text-xs font-mono text-[#516056]">
                    {QC_STATUS_LABELS[order.qcStatus]} (Retrabalhos:{" "}
                    {order.reworkCount})
                  </span>
                </div>

                {order.qcNotes ? (
                  <p className="text-xs bg-[#FBF9F5] p-3.5 rounded-xl border border-[#CFC7B5] text-[#16211A]">
                    <strong>Notas do CQ:</strong> {order.qcNotes}{" "}
                    {order.qcCheckedBy ? `(por ${order.qcCheckedBy.name})` : ""}
                  </p>
                ) : null}

                {canDoQc ? (
                  <div className="space-y-3 bg-[#FBF9F5] p-4 rounded-2xl border border-[#CFC7B5]">
                    <div>
                      <label className="block text-xs font-semibold text-[#516056] mb-1.5">
                        Parecer / Motivo (obrigatorio se reprovar para retrabalho)
                      </label>
                      <input
                        type="text"
                        value={qcNotes}
                        onChange={(e) => setQcNotes(e.target.value)}
                        placeholder="Ex.: Caimento perfeito ou descreva o ajuste pendente..."
                        className="atelier-input w-full h-11 px-3 text-sm"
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
                        className="btn-forest inline-flex items-center gap-1.5 px-5 h-11 text-xs cursor-pointer disabled:opacity-50"
                      >
                        <CheckCircle2 className="w-4 h-4 text-[#D9F25C]" />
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
                        className="inline-flex items-center gap-1.5 px-5 h-11 rounded-full bg-[#FEE2E2] hover:bg-[#fecaca] border-[1.5px] border-[#991B1B] text-[#991B1B] text-xs font-bold cursor-pointer disabled:opacity-50"
                      >
                        <RotateCcw className="w-4 h-4" />
                        <span>Reprovado Retrabalho</span>
                      </button>
                    </div>
                  </div>
                ) : null}

                {/* Botao Destaque WhatsApp 1-Clique */}
                {canWhatsApp ? (
                  <div className="p-4 sm:p-5 rounded-2xl bg-[#083A18] text-[#F6F4EE] border-[1.5px] border-[#16211A] shadow-[3px_3px_0px_#16211A] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                      <p className="font-display text-base font-bold text-[#D9F25C]">
                        Peca pronta para retirada! Avisar cliente via WhatsApp
                      </p>
                      <p className="text-xs text-[#D7E4DB] mt-1">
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
                      className="inline-flex items-center justify-center gap-2 px-5 h-12 rounded-full bg-[#D9F25C] hover:bg-[#e5f880] text-[#16211A] border-[1.5px] border-[#16211A] text-xs font-bold cursor-pointer disabled:opacity-50 shrink-0 shadow-[2px_2px_0px_#16211A]"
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
              <section className="atelier-card p-5 sm:p-6 space-y-3">
                <div className="flex items-center justify-between border-b border-[#EDE8DC] pb-3">
                  <div className="flex items-center gap-2">
                    <PackageCheck className="w-4 h-4 text-[#083A18]" />
                    <h2 className="font-display text-lg font-bold text-[#16211A]">
                      Etapa 5: Entrega Final ao Cliente
                    </h2>
                  </div>
                  {order.deliveredAt ? (
                    <span className="text-xs font-mono text-[#083A18] font-bold">
                      Entregue em {formatDateTimeBR(order.deliveredAt)}
                    </span>
                  ) : null}
                </div>

                {order.deliveredAt ? (
                  <div className="text-xs bg-[#D1FAE5] border-[1.5px] border-[#083A18] rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 text-[#16211A]">
                    <div>
                      <span className="text-[#516056] block text-[10px] font-mono uppercase">
                        Entregue por
                      </span>
                      <strong>
                        {order.deliveredBy?.name || "Nao informado"}
                      </strong>
                    </div>
                    <div>
                      <span className="text-[#516056] block text-[10px] font-mono uppercase">
                        Recebido por
                      </span>
                      <strong>
                        {order.receivedByName || order.customerName}
                      </strong>
                    </div>
                    <div>
                      <span className="text-[#516056] block text-[10px] font-mono uppercase">
                        Data e Hora
                      </span>
                      <strong className="font-mono text-[#083A18]">
                        {formatDateTimeBR(order.deliveredAt)}
                      </strong>
                    </div>
                  </div>
                ) : canDeliver ? (
                  <div className="flex flex-col sm:flex-row gap-3 items-end bg-[#FBF9F5] p-4 rounded-2xl border border-[#CFC7B5]">
                    <div className="flex-1 w-full">
                      <label className="block text-xs font-semibold text-[#516056] mb-1.5">
                        Nome de quem retirou a peca
                      </label>
                      <input
                        type="text"
                        value={receivedByName}
                        onChange={(e) => setReceivedByName(e.target.value)}
                        className="atelier-input w-full h-11 px-3 text-sm"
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
                      className="btn-forest h-11 px-5 text-xs cursor-pointer disabled:opacity-50"
                    >
                      Confirmar Entrega Final
                    </button>
                  </div>
                ) : (
                  <p className="text-xs text-[#76847B]">
                    A entrega final e habilitada apos aprovacao no Controle de Qualidade (Etapa 4).
                  </p>
                )}
              </section>
            </div>

            {/* Coluna Lateral */}
            <div className="lg:col-span-4 space-y-6">
              {/* Auditoria Diaria 08h00 */}
              <section className="atelier-card p-5 space-y-3.5">
                <div className="flex items-center justify-between border-b border-[#EDE8DC] pb-3">
                  <div className="flex items-center gap-2">
                    <ClipboardCheck className="w-4 h-4 text-[#083A18]" />
                    <h2 className="font-display text-base font-bold text-[#16211A]">
                      Auditoria Diaria 08h00
                    </h2>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                      order.dailyAuditStatus === "OK"
                        ? "bg-[#D1FAE5] text-[#083A18] border-[#083A18]"
                        : order.dailyAuditStatus === "ISSUE"
                          ? "bg-[#FEE2E2] text-[#991B1B] border-[#991B1B]"
                          : "bg-[#FEF3C7] text-[#92400E] border-[#B45309]"
                    }`}
                  >
                    {DAILY_AUDIT_LABELS[order.dailyAuditStatus]}
                  </span>
                </div>

                {order.dailyAuditDate ? (
                  <div className="text-xs text-[#516056] bg-[#FBF9F5] p-3.5 rounded-xl border border-[#CFC7B5] space-y-1">
                    <p>
                      Auditor(a):{" "}
                      <strong className="text-[#16211A]">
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
                  <div className="p-3.5 rounded-xl bg-[#FEE2E2] border-[1.5px] border-[#991B1B] text-xs text-[#991B1B] flex items-start gap-2.5">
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
                      className="atelier-input w-full h-10 px-3 text-xs"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={busyAction !== null}
                        onClick={() => handleAudit08h("OK")}
                        className="btn-forest h-10 text-xs cursor-pointer disabled:opacity-50"
                      >
                        Auditar OK
                      </button>
                      <button
                        type="button"
                        disabled={busyAction !== null}
                        onClick={() => handleAudit08h("ISSUE")}
                        className="h-10 rounded-full bg-[#FEF3C7] hover:bg-[#fde68a] border-[1.5px] border-[#B45309] text-[#92400E] text-xs font-bold cursor-pointer disabled:opacity-50"
                      >
                        Divergencia
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-[#76847B]">
                    Disponivel apenas para Auditoria Comercial ou Diretoria (diferente do vendedor).
                  </p>
                )}
              </section>

              {/* Trava Tripla Financeira */}
              <section className="atelier-card p-5 space-y-3.5">
                <div className="flex items-center justify-between border-b border-[#EDE8DC] pb-3">
                  <div className="flex items-center gap-2">
                    <Wallet className="w-4 h-4 text-[#083A18]" />
                    <h2 className="font-display text-base font-bold text-[#16211A]">
                      Supervisao e Financeiro
                    </h2>
                  </div>
                  {order.paymentReleased ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#D1FAE5] text-[#083A18] border border-[#083A18] text-[11px] font-bold">
                      <Unlock className="w-3 h-3" />
                      Liberado
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FEF3C7] text-[#92400E] border border-[#B45309] text-[11px] font-bold">
                      <Lock className="w-3 h-3" />
                      Travado
                    </span>
                  )}
                </div>

                <div className="text-xs space-y-2.5">
                  <p className="text-[#516056]">
                    Valor informado do Atelie:{" "}
                    <strong className="font-mono text-[#16211A]">
                      {formatCurrencyBRL(order.tailorServiceCost)}
                    </strong>
                  </p>

                  <div className="space-y-2 bg-[#FBF9F5] p-3.5 rounded-xl border border-[#CFC7B5]">
                    <p className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#516056] mb-1">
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
                  <div className="p-3.5 rounded-xl bg-[#D1FAE5] border border-[#083A18] text-xs text-[#083A18] space-y-1">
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
                      className="atelier-input w-full h-10 px-3 text-xs"
                    />
                    <button
                      type="button"
                      disabled={busyAction !== null || !allThreeGatesOk}
                      onClick={handleFinanceRelease}
                      className="btn-forest w-full h-11 text-xs cursor-pointer disabled:opacity-40"
                    >
                      {allThreeGatesOk
                        ? "Liberar Pagamento ao Atelie"
                        : "Bloqueado: conclua as 3 travas"}
                    </button>
                  </div>
                ) : (
                  <p className="text-xs text-[#76847B]">
                    Liberacao exclusiva para Financeiro ou Diretoria apos as 3 travas.
                  </p>
                )}
              </section>

              {/* Cancelamento Auditado */}
              {canCancelRole &&
              order.status !== "STAGE_5_DELIVERED" &&
              order.status !== "CANCELLED" ? (
                <section className="atelier-card p-5 space-y-3">
                  <button
                    type="button"
                    onClick={() => setShowCancelBox((prev) => !prev)}
                    className="w-full flex items-center justify-between text-xs font-bold text-[#991B1B] cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Ban className="w-4 h-4" />
                      Cancelar OS com justificativa
                    </span>
                    <span>{showCancelBox ? "Fechar" : "Expandir"}</span>
                  </button>

                  {showCancelBox ? (
                    <div className="space-y-2.5 pt-1">
                      <p className="text-[11px] text-[#516056]">
                        OSs nunca sao apagadas do sistema. O cancelamento preserva o historico integral.
                      </p>
                      <textarea
                        rows={2}
                        value={cancellationReason}
                        onChange={(e) => setCancellationReason(e.target.value)}
                        placeholder="Informe o motivo detalhado do cancelamento..."
                        className="atelier-input w-full p-2.5 text-xs"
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
                        className="w-full h-10 rounded-full bg-[#FEE2E2] hover:bg-[#fecaca] border-[1.5px] border-[#991B1B] text-[#991B1B] text-xs font-bold cursor-pointer disabled:opacity-50"
                      >
                        Confirmar Cancelamento Auditado
                      </button>
                    </div>
                  ) : null}
                </section>
              ) : null}

              {order.status === "CANCELLED" ? (
                <section className="p-4 rounded-2xl bg-[#FEE2E2] border-[1.5px] border-[#991B1B] text-xs text-[#991B1B]">
                  <p className="font-bold">OS Cancelada</p>
                  <p className="mt-1">
                    Motivo: {order.cancellationReason || "Nao informado"}
                  </p>
                </section>
              ) : null}

              {/* Trilha de Auditoria Imutavel */}
              <section className="atelier-card p-5 space-y-3">
                <div className="flex items-center gap-2 border-b border-[#EDE8DC] pb-3">
                  <History className="w-4 h-4 text-[#083A18]" />
                  <h2 className="font-display text-base font-bold text-[#16211A]">
                    Trilha de Auditoria Imutavel
                  </h2>
                </div>

                {auditLogs.length === 0 ? (
                  <p className="text-xs text-[#76847B]">
                    Nenhum evento registrado ainda.
                  </p>
                ) : (
                  <ul className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
                    {auditLogs.map((log) => (
                      <li
                        key={log.id}
                        className="p-3 rounded-xl bg-[#FBF9F5] border border-[#CFC7B5] text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono font-bold text-[#083A18] text-[11px]">
                            {log.action}
                          </span>
                          <span className="text-[10px] font-mono text-[#76847B]">
                            {formatDateTimeBR(log.createdAt)}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#516056] mt-1">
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
      className={`p-3.5 rounded-2xl border-[1.5px] text-xs transition-all ${
        active
          ? "bg-[#083A18] text-[#F6F4EE] border-[#16211A] shadow-[2px_2px_0px_#16211A]"
          : done
            ? "bg-[#E7EFE9] text-[#16211A] border-[#083A18]/40"
            : "bg-[#FBF9F5] text-[#516056] border-[#CFC7B5]"
      }`}
    >
      <div className="flex items-center justify-between gap-1">
        <span
          className={`font-mono font-bold text-[10px] tracking-wider ${
            active
              ? "text-[#D9F25C]"
              : done
                ? "text-[#083A18]"
                : "text-[#76847B]"
          }`}
        >
          ETAPA 0{num}
        </span>
        {done ? (
          <CheckCircle2
            className={`w-3.5 h-3.5 ${
              active ? "text-[#D9F25C]" : "text-[#083A18]"
            }`}
          />
        ) : null}
      </div>
      <p className="font-display font-bold mt-1.5">{title}</p>
      <p
        className={`text-[11px] mt-0.5 truncate ${
          active ? "text-[#D7E4DB]" : "text-[#516056]"
        }`}
      >
        {detail}
      </p>
    </div>
  );
}

function GateRow({ label, ok }: { label: string; ok: boolean }) {
  return (
    <div className="flex items-center justify-between gap-2 text-xs">
      <span className={ok ? "text-[#16211A] font-medium" : "text-[#76847B]"}>
        {label}
      </span>
      <span
        className={`font-mono font-bold ${
          ok ? "text-[#083A18]" : "text-[#991B1B]"
        }`}
      >
        {ok ? "OK" : "Pendente"}
      </span>
    </div>
  );
}
