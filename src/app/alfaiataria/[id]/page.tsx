"use client";

import React, { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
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
      const res = await fetch(`/api/tailoring/orders/${encodeURIComponent(orderParam)}`, {
        cache: "no-store",
      });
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
        const res = await fetch(`/api/tailoring/orders/${encodeURIComponent(orderParam)}`, {
          cache: "no-store",
        });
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
      const data = (await res.json()) as { order?: ServiceOrder; error?: string };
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

  const isSelfSeller =
    Boolean(currentUser && order && currentUser.id === order.sellerId);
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
        <div className="p-10 text-center text-sm text-[#57534E]">
          Carregando detalhes da Ordem de Servico...
        </div>
      ) : !order ? (
        <div className="bg-white border border-[#D6CFC2] rounded-2xl p-8 text-center">
          <AlertCircle className="w-8 h-8 text-[#991B1B] mx-auto mb-2" />
          <p className="font-semibold text-[#1C1917]">
            {errorMsg ?? "OS nao encontrada."}
          </p>
          <Link
            href="/alfaiataria"
            className="inline-flex items-center gap-1.5 mt-4 text-xs font-semibold text-[#A68A5B] hover:underline"
          >
            <ArrowLeft className="w-4 h-4" />
            Voltar para listagem
          </Link>
        </div>
      ) : (
        <div className="space-y-6 pb-12">
          {/* Barra superior */}
          <div className="bg-white border border-[#D6CFC2] rounded-2xl p-5 shadow-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <Link
                href="/alfaiataria"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#57534E] hover:text-[#1C1917] mb-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Voltar para Ordens de Servico
              </Link>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#1C1917]">
                  <span className="font-mono">{order.code}</span>: {order.customerName}
                </h1>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-semibold border ${statusBadgeStyle(
                    order.status,
                  )}`}
                >
                  {ORDER_STATUS_LABELS[order.status]}
                </span>
                {isOrderOverdue(order) ? (
                  <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-[#FEE2E2] text-[#991B1B] border border-[#991B1B]/30 inline-flex items-center gap-1">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    Atrasada
                  </span>
                ) : null}
              </div>
              <p className="text-xs text-[#57534E] mt-1">
                WhatsApp: <strong>{order.customerPhone}</strong> | Vendedor:{" "}
                <strong>{order.seller?.name ?? "Nao informado"}</strong> | Localizacao:{" "}
                <strong>{LOCATION_LABELS[order.currentLocation]}</strong> | Compra:{" "}
                {formatDateBR(order.purchasedAt)} | Retorno previsto:{" "}
                <strong>{formatDateBR(order.expectedReturnAt)}</strong>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Link
                href={`/os/${order.code}`}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-[#D6CFC2] bg-[#FAF7F2] hover:bg-[#F3ECE1] text-xs font-semibold text-[#1C1917]"
              >
                <QrCode className="w-4 h-4 text-[#A68A5B]" />
                Tela QR
              </Link>
              <Link
                href={`/alfaiataria/${order.code}/imprimir`}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#1C1917] hover:bg-[#292524] text-[#FAF7F2] text-xs font-semibold shadow-xs"
              >
                <Printer className="w-4 h-4 text-[#A68A5B]" />
                Imprimir 3 Vias / Etiqueta
              </Link>
            </div>
          </div>

          {errorMsg ? (
            <div className="flex items-start gap-2.5 p-4 rounded-xl bg-[#FEE2E2] border border-[#991B1B]/30 text-sm text-[#991B1B]">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          ) : null}

          {feedbackMsg ? (
            <div className="flex items-start gap-2.5 p-4 rounded-xl bg-[#D1FAE5] border border-[#1F6E4A]/30 text-sm text-[#1F6E4A]">
              <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
              <span>{feedbackMsg}</span>
            </div>
          ) : null}

          {/* Stepper Visual das 5 Etapas */}
          <div className="bg-white border border-[#D6CFC2] rounded-2xl p-4 sm:p-5 shadow-xs">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#57534E] mb-3">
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
                active={order.status === "STAGE_4_QC" || order.status === "REWORK"}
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
            {/* Coluna Principal: 5 Etapas + Itens + Medidas + Fotos */}
            <div className="lg:col-span-8 space-y-6">
              {/* ETAPA 1: Itens, Medidas e Fotos */}
              <section className="bg-white border border-[#D6CFC2] rounded-2xl p-5 shadow-xs space-y-4">
                <div className="flex items-center justify-between border-b border-[#F3ECE1] pb-2">
                  <div className="flex items-center gap-2">
                    <Scissors className="w-4 h-4 text-[#A68A5B]" />
                    <h2 className="font-serif text-lg font-semibold text-[#1C1917]">
                      Etapa 1: Ajuste Marcado em Loja ({order.totalPieces} pecas)
                    </h2>
                  </div>
                  <span className="text-xs text-[#57534E]">
                    Entrada: {formatDateTimeBR(order.markedAt)}
                  </span>
                </div>

                {/* Tabela de Itens */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#F3ECE1] border border-[#D6CFC2] text-[#57534E] uppercase">
                        <th className="py-2 px-2.5 border border-[#D6CFC2]">Item</th>
                        <th className="py-2 px-2.5 border border-[#D6CFC2]">Qtd</th>
                        <th className="py-2 px-2.5 border border-[#D6CFC2]">Peca / Modelo / Cor</th>
                        <th className="py-2 px-2.5 border border-[#D6CFC2]">Ajuste Solicitado</th>
                        <th className="py-2 px-2.5 border border-[#D6CFC2]">Imperfeicao Previa</th>
                      </tr>
                    </thead>
                    <tbody>
                      {order.items.map((item) => (
                        <tr key={item.id ?? item.itemNumber}>
                          <td className="py-2 px-2.5 border border-[#D6CFC2] font-mono font-bold">
                            #{String(item.itemNumber).padStart(2, "0")}
                          </td>
                          <td className="py-2 px-2.5 border border-[#D6CFC2] font-mono">
                            {item.quantity}
                          </td>
                          <td className="py-2 px-2.5 border border-[#D6CFC2] font-medium">
                            {item.garmentDescription}
                          </td>
                          <td className="py-2 px-2.5 border border-[#D6CFC2]">
                            {item.adjustmentRequested}
                          </td>
                          <td className="py-2 px-2.5 border border-[#D6CFC2] text-[#57534E]">
                            {item.priorImperfection || "Sem registro"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Medidas em cm */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                  <div className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#D6CFC2] text-xs space-y-1.5">
                    <div className="flex items-center gap-1.5 font-bold uppercase text-[#1C1917]">
                      <Ruler className="w-3.5 h-3.5 text-[#A68A5B]" />
                      <span>Medidas Camisa / Paleto</span>
                    </div>
                    <p>Itens: <strong>{order.shirtItemRefs || "Nao informado"}</strong></p>
                    <div className="grid grid-cols-2 gap-1">
                      <span>Manga: <strong>{order.shirtSleeveCm ?? "-"} cm</strong></span>
                      <span>Punho: <strong>{order.shirtCuffCm ?? "-"} cm</strong></span>
                      <span>Colarinho: <strong>{order.shirtCollarCm ?? "-"} cm</strong></span>
                      <span>Cintura: <strong>{order.shirtWaistCm ?? "-"} cm</strong></span>
                      <span>Barra/Comp.: <strong>{order.shirtLengthCm ?? "-"} cm</strong></span>
                    </div>
                    {order.shirtShoulderNotes ? (
                      <p>Ombro/Obs: <strong>{order.shirtShoulderNotes}</strong></p>
                    ) : null}
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#D6CFC2] text-xs space-y-1.5">
                    <div className="flex items-center gap-1.5 font-bold uppercase text-[#1C1917]">
                      <Ruler className="w-3.5 h-3.5 text-[#A68A5B]" />
                      <span>Medidas Calca</span>
                    </div>
                    <p>Itens: <strong>{order.pantsItemRefs || "Nao informado"}</strong></p>
                    <div className="grid grid-cols-2 gap-1">
                      <span>Barra/Comp.: <strong>{order.pantsLengthCm ?? "-"} cm</strong></span>
                      <span>Tipo Barra: <strong>{order.pantsHemType || "-"}</strong></span>
                      <span>Boca: <strong>{order.pantsLegOpeningCm ?? "-"} cm</strong></span>
                      <span>Cintura: <strong>{order.pantsWaistCm ?? "-"} cm</strong></span>
                      <span>Acao Cintura: <strong>{order.pantsWaistAction || "-"}</strong></span>
                    </div>
                  </div>
                </div>

                {order.generalNotes ? (
                  <p className="text-xs bg-[#F3ECE1] p-3 rounded-lg border border-[#D6CFC2]">
                    <strong>Observacoes Gerais:</strong> {order.generalNotes}
                  </p>
                ) : null}

                {/* Fotos de Imperfeicao Previa */}
                <div className="pt-2 border-t border-[#F3ECE1] space-y-3">
                  <div className="flex items-center gap-2">
                    <Camera className="w-4 h-4 text-[#A68A5B]" />
                    <h3 className="text-sm font-semibold text-[#1C1917]">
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
                          className="border border-[#D6CFC2] rounded-xl overflow-hidden bg-[#FAF7F2] block hover:border-[#A68A5B]"
                        >
                          <div className="relative h-32 w-full bg-[#E7E5E4]">
                            <Image
                              src={photo.url}
                              alt={photo.caption || "Foto imperfeicao previa"}
                              fill
                              unoptimized
                              className="object-cover"
                            />
                          </div>
                          <div className="p-2 text-[11px]">
                            <p className="font-semibold text-[#1C1917]">
                              {photo.itemNumber
                                ? `Item #${String(photo.itemNumber).padStart(2, "0")}`
                                : "Geral"}
                            </p>
                            <p className="text-[#57534E] truncate">
                              {photo.caption || "Sem legenda"}
                            </p>
                          </div>
                        </a>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-[#78716C]">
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

              {/* ETAPA 2: Envio ao Atelie */}
              <section className="bg-white border border-[#D6CFC2] rounded-2xl p-5 shadow-xs space-y-3">
                <div className="flex items-center justify-between border-b border-[#F3ECE1] pb-2">
                  <div className="flex items-center gap-2">
                    <Send className="w-4 h-4 text-[#A68A5B]" />
                    <h2 className="font-serif text-lg font-semibold text-[#1C1917]">
                      Etapa 2: Envio a Costureira / Atelie
                    </h2>
                  </div>
                  {order.sentToTailorAt ? (
                    <span className="text-xs text-[#1F6E4A] font-semibold">
                      Enviado em {formatDateTimeBR(order.sentToTailorAt)}
                    </span>
                  ) : null}
                </div>

                {order.sentToTailorAt ? (
                  <div className="text-xs text-[#44403C] grid grid-cols-1 sm:grid-cols-3 gap-2 bg-[#FAF7F2] p-3 rounded-xl border border-[#D6CFC2]">
                    <div>
                      <span className="text-[#78716C] block">Atelie Destino</span>
                      <strong>{order.tailorName || "Nao informado"}</strong>
                    </div>
                    <div>
                      <span className="text-[#78716C] block">Romaneio</span>
                      <strong className="font-mono">
                        {order.batchManifest?.code || "Envio individual"}
                      </strong>
                    </div>
                    <div>
                      <span className="text-[#78716C] block">Enviado por</span>
                      <strong>{order.sentBy?.name || "Nao informado"}</strong>
                    </div>
                  </div>
                ) : null}

                {canSendToTailor ? (
                  <div className="flex flex-col sm:flex-row gap-2.5 items-end pt-1">
                    <div className="flex-1 w-full">
                      <label className="block text-[11px] font-semibold uppercase text-[#57534E] mb-1">
                        Atelie / Costureira Destino
                      </label>
                      <input
                        type="text"
                        value={tailorName}
                        onChange={(e) => setTailorName(e.target.value)}
                        className="w-full h-10 px-3 rounded-lg border border-[#D6CFC2] bg-[#FAF7F2] text-sm"
                      />
                    </div>
                    <button
                      type="button"
                      disabled={busyAction !== null}
                      onClick={() =>
                        runTransition("SEND_TO_TAILOR", { tailorName })
                      }
                      className="h-10 px-4 rounded-lg bg-[#1C1917] text-[#FAF7F2] text-xs font-semibold cursor-pointer disabled:opacity-50"
                    >
                      {busyAction === "SEND_TO_TAILOR"
                        ? "Enviando..."
                        : order.status === "REWORK"
                          ? "Reenviar ao Atelie (Retrabalho)"
                          : "Confirmar Envio ao Atelie"}
                    </button>
                    <Link
                      href="/alfaiataria/romaneio"
                      className="h-10 px-3.5 rounded-lg border border-[#D6CFC2] bg-[#F3ECE1] text-xs font-semibold text-[#1C1917] inline-flex items-center"
                    >
                      Enviar em Lote (Romaneio)
                    </Link>
                  </div>
                ) : null}
              </section>

              {/* ETAPA 3: Retorno do Atelie */}
              <section className="bg-white border border-[#D6CFC2] rounded-2xl p-5 shadow-xs space-y-3">
                <div className="flex items-center justify-between border-b border-[#F3ECE1] pb-2">
                  <div className="flex items-center gap-2">
                    <Truck className="w-4 h-4 text-[#A68A5B]" />
                    <h2 className="font-serif text-lg font-semibold text-[#1C1917]">
                      Etapa 3: Retorno do Atelie
                    </h2>
                  </div>
                  {order.returnedFromTailorAt ? (
                    <span className="text-xs text-[#1F6E4A] font-semibold">
                      Retornou em {formatDateTimeBR(order.returnedFromTailorAt)}
                    </span>
                  ) : null}
                </div>

                {order.returnedFromTailorAt ? (
                  <div className="text-xs grid grid-cols-1 sm:grid-cols-3 gap-2 bg-[#FAF7F2] p-3 rounded-xl border border-[#D6CFC2]">
                    <div>
                      <span className="text-[#78716C] block">Via 3 Assinada?</span>
                      <strong
                        className={
                          order.via3SignedReturned
                            ? "text-[#1F6E4A]"
                            : "text-[#991B1B]"
                        }
                      >
                        {order.via3SignedReturned
                          ? "Sim, grampeada na Via 2"
                          : "Nao retornou assinada"}
                      </strong>
                    </div>
                    <div>
                      <span className="text-[#78716C] block">Valor do Servico</span>
                      <strong className="font-mono">
                        {formatCurrencyBRL(order.tailorServiceCost)}
                      </strong>
                    </div>
                    <div>
                      <span className="text-[#78716C] block">Conferido por</span>
                      <strong>{order.tailorConfirmedBy || "Nao informado"}</strong>
                    </div>
                    {order.tailorReturnNotes ? (
                      <div className="sm:col-span-3 pt-1 border-t border-[#E7E5E4]">
                        <span className="text-[#78716C]">Observacoes: </span>
                        <span>{order.tailorReturnNotes}</span>
                      </div>
                    ) : null}
                  </div>
                ) : null}

                {canReturnFromTailor ? (
                  <div className="space-y-3 bg-[#FAF7F2] p-4 rounded-xl border border-[#D6CFC2]">
                    <label className="flex items-center gap-2.5 text-sm font-semibold text-[#1C1917] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={via3SignedReturned}
                        onChange={(e) => setVia3SignedReturned(e.target.checked)}
                        className="w-4 h-4 accent-[#1F6E4A]"
                      />
                      <span>
                        Via 3 voltou assinada pela costureira/alfaiate? (Obrigatorio para pagamento)
                      </span>
                    </label>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold uppercase text-[#57534E] mb-1">
                          Valor do Servico (R$)
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          value={tailorServiceCost}
                          onChange={(e) => setTailorServiceCost(e.target.value)}
                          placeholder="Ex.: 85.00"
                          className="w-full h-10 px-3 rounded-lg border border-[#D6CFC2] bg-white text-sm font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold uppercase text-[#57534E] mb-1">
                          Recebido / Conferido por
                        </label>
                        <input
                          type="text"
                          value={tailorConfirmedBy}
                          onChange={(e) => setTailorConfirmedBy(e.target.value)}
                          placeholder={currentUser?.name || "Operador da loja"}
                          className="w-full h-10 px-3 rounded-lg border border-[#D6CFC2] bg-white text-sm"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold uppercase text-[#57534E] mb-1">
                        Observacoes do Retorno
                      </label>
                      <input
                        type="text"
                        value={tailorReturnNotes}
                        onChange={(e) => setTailorReturnNotes(e.target.value)}
                        placeholder="Ex.: Peca retornou passada e conforme Via 3"
                        className="w-full h-10 px-3 rounded-lg border border-[#D6CFC2] bg-white text-sm"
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
                      className="px-4 py-2.5 rounded-lg bg-[#1C1917] text-[#FAF7F2] text-xs font-semibold cursor-pointer disabled:opacity-50"
                    >
                      {busyAction === "RETURN_FROM_TAILOR"
                        ? "Salvando retorno..."
                        : "Registrar Retorno do Atelie"}
                    </button>
                  </div>
                ) : null}
              </section>

              {/* ETAPA 4: Controle de Qualidade (CQ) + WhatsApp 1-Clique */}
              <section className="bg-white border border-[#D6CFC2] rounded-2xl p-5 shadow-xs space-y-4">
                <div className="flex items-center justify-between border-b border-[#F3ECE1] pb-2">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#1F6E4A]" />
                    <h2 className="font-serif text-lg font-semibold text-[#1C1917]">
                      Etapa 4: Controle de Qualidade (CQ) na Loja
                    </h2>
                  </div>
                  <span className="text-xs font-semibold text-[#57534E]">
                    Status CQ: {QC_STATUS_LABELS[order.qcStatus]} (Retrabalhos: {order.reworkCount})
                  </span>
                </div>

                {order.qcNotes ? (
                  <p className="text-xs bg-[#FAF7F2] p-3 rounded-xl border border-[#D6CFC2]">
                    <strong>Notas do CQ:</strong> {order.qcNotes}{" "}
                    {order.qcCheckedBy ? `(por ${order.qcCheckedBy.name})` : ""}
                  </p>
                ) : null}

                {canDoQc ? (
                  <div className="space-y-3 bg-[#FAF7F2] p-4 rounded-xl border border-[#D6CFC2]">
                    <div>
                      <label className="block text-[11px] font-semibold uppercase text-[#57534E] mb-1">
                        Parecer / Motivo (obrigatorio se reprovar para retrabalho)
                      </label>
                      <input
                        type="text"
                        value={qcNotes}
                        onChange={(e) => setQcNotes(e.target.value)}
                        placeholder="Ex.: Caimento perfeito ou descreva o ajuste pendente..."
                        className="w-full h-10 px-3 rounded-lg border border-[#D6CFC2] bg-white text-sm"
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
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#1F6E4A] hover:bg-[#195a3c] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        Tudo OK Aprovado
                      </button>
                      <button
                        type="button"
                        disabled={busyAction !== null}
                        onClick={() =>
                          runTransition("QC_REPROVE", {
                            qcNotes: qcNotes.trim(),
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#991B1B] hover:bg-[#7f1d1d] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                      >
                        <RotateCcw className="w-4 h-4" />
                        Reprovado Retrabalho
                      </button>
                    </div>
                  </div>
                ) : null}

                {/* Botao Destaque WhatsApp 1-Clique */}
                {canWhatsApp ? (
                  <div className="p-4 rounded-xl bg-[#ECFDF5] border border-[#1F6E4A]/40 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div>
                      <p className="text-sm font-bold text-[#1F6E4A]">
                        Peca pronta para retirada! Avisar cliente via WhatsApp
                      </p>
                      <p className="text-xs text-[#065F46] mt-0.5">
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
                      className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#1F6E4A] hover:bg-[#18593b] text-white text-sm font-bold shadow-sm cursor-pointer disabled:opacity-50 shrink-0"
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

              {/* ETAPA 5: Entrega Final ao Cliente */}
              <section className="bg-white border border-[#D6CFC2] rounded-2xl p-5 shadow-xs space-y-3">
                <div className="flex items-center justify-between border-b border-[#F3ECE1] pb-2">
                  <div className="flex items-center gap-2">
                    <PackageCheck className="w-4 h-4 text-[#A68A5B]" />
                    <h2 className="font-serif text-lg font-semibold text-[#1C1917]">
                      Etapa 5: Entrega Final ao Cliente
                    </h2>
                  </div>
                  {order.deliveredAt ? (
                    <span className="text-xs text-[#1F6E4A] font-semibold">
                      Entregue em {formatDateTimeBR(order.deliveredAt)}
                    </span>
                  ) : null}
                </div>

                {order.deliveredAt ? (
                  <div className="text-xs bg-[#D1FAE5]/40 border border-[#1F6E4A]/30 rounded-xl p-3 grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <div>
                      <span className="text-[#57534E] block">Entregue por</span>
                      <strong>{order.deliveredBy?.name || "Nao informado"}</strong>
                    </div>
                    <div>
                      <span className="text-[#57534E] block">Recebido por</span>
                      <strong>{order.receivedByName || order.customerName}</strong>
                    </div>
                    <div>
                      <span className="text-[#57534E] block">Data e Hora</span>
                      <strong>{formatDateTimeBR(order.deliveredAt)}</strong>
                    </div>
                  </div>
                ) : canDeliver ? (
                  <div className="flex flex-col sm:flex-row gap-3 items-end bg-[#FAF7F2] p-4 rounded-xl border border-[#D6CFC2]">
                    <div className="flex-1 w-full">
                      <label className="block text-[11px] font-semibold uppercase text-[#57534E] mb-1">
                        Nome de quem retirou a peca
                      </label>
                      <input
                        type="text"
                        value={receivedByName}
                        onChange={(e) => setReceivedByName(e.target.value)}
                        className="w-full h-10 px-3 rounded-lg border border-[#D6CFC2] bg-white text-sm"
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
                      className="h-10 px-5 rounded-lg bg-[#1C1917] text-[#FAF7F2] text-xs font-semibold cursor-pointer disabled:opacity-50"
                    >
                      Confirmar Entrega Final
                    </button>
                  </div>
                ) : (
                  <p className="text-xs text-[#78716C]">
                    A entrega final e habilitada apos aprovacao no Controle de Qualidade (Etapa 4).
                  </p>
                )}
              </section>
            </div>

            {/* Coluna Lateral: Auditoria 08h00, Trava Tripla Financeira, Cancelamento e Logs */}
            <div className="lg:col-span-4 space-y-6">
              {/* Painel Auditoria Diaria 08h00 */}
              <section className="bg-white border border-[#D6CFC2] rounded-2xl p-5 shadow-xs space-y-3">
                <div className="flex items-center justify-between border-b border-[#F3ECE1] pb-2">
                  <div className="flex items-center gap-2">
                    <ClipboardCheck className="w-4 h-4 text-[#A68A5B]" />
                    <h2 className="font-serif text-base font-semibold text-[#1C1917]">
                      Auditoria Diaria 08h00
                    </h2>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                      order.dailyAuditStatus === "OK"
                        ? "bg-[#D1FAE5] text-[#1F6E4A]"
                        : order.dailyAuditStatus === "ISSUE"
                          ? "bg-[#FEE2E2] text-[#991B1B]"
                          : "bg-[#FEF3C7] text-[#B45309]"
                    }`}
                  >
                    {DAILY_AUDIT_LABELS[order.dailyAuditStatus]}
                  </span>
                </div>

                {order.dailyAuditDate ? (
                  <div className="text-xs text-[#44403C] bg-[#FAF7F2] p-3 rounded-lg border border-[#D6CFC2] space-y-1">
                    <p>
                      Auditor(a): <strong>{order.dailyAuditBy?.name || "-"}</strong>
                    </p>
                    <p>Data: {formatDateTimeBR(order.dailyAuditDate)}</p>
                    {order.dailyAuditNotes ? (
                      <p>Notas: {order.dailyAuditNotes}</p>
                    ) : null}
                  </div>
                ) : null}

                {isSelfSeller ? (
                  <div className="p-3.5 rounded-xl bg-[#FEE2E2] border border-[#991B1B]/40 text-xs text-[#991B1B] flex items-start gap-2">
                    <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold">Bloqueio Anti-Autoauditoria</p>
                      <p className="mt-0.5">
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
                      className="w-full h-9 px-3 rounded-lg border border-[#D6CFC2] bg-[#FAF7F2] text-xs"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={busyAction !== null}
                        onClick={() => handleAudit08h("OK")}
                        className="h-9 rounded-lg bg-[#1F6E4A] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                      >
                        Auditar OK
                      </button>
                      <button
                        type="button"
                        disabled={busyAction !== null}
                        onClick={() => handleAudit08h("ISSUE")}
                        className="h-9 rounded-lg bg-[#B45309] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                      >
                        Sinalizar Divergencia
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-[#78716C]">
                    Disponivel apenas para Auditoria Comercial ou Diretoria (diferente do vendedor).
                  </p>
                )}
              </section>

              {/* Painel Supervisao e Batecao Financeira (Trava Tripla) */}
              <section className="bg-white border border-[#D6CFC2] rounded-2xl p-5 shadow-xs space-y-3">
                <div className="flex items-center justify-between border-b border-[#F3ECE1] pb-2">
                  <div className="flex items-center gap-2">
                    <Wallet className="w-4 h-4 text-[#A68A5B]" />
                    <h2 className="font-serif text-base font-semibold text-[#1C1917]">
                      Supervisao e Financeiro
                    </h2>
                  </div>
                  {order.paymentReleased ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#D1FAE5] text-[#1F6E4A] text-[11px] font-bold">
                      <Unlock className="w-3 h-3" />
                      Liberado
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FEF3C7] text-[#B45309] text-[11px] font-bold">
                      <Lock className="w-3 h-3" />
                      Travado
                    </span>
                  )}
                </div>

                <div className="text-xs space-y-2">
                  <p className="text-[#57534E]">
                    Valor informado do Atelie:{" "}
                    <strong className="font-mono text-[#1C1917]">
                      {formatCurrencyBRL(order.tailorServiceCost)}
                    </strong>
                  </p>

                  <div className="space-y-1.5 bg-[#FAF7F2] p-3 rounded-xl border border-[#D6CFC2]">
                    <p className="text-[11px] font-bold uppercase text-[#57534E] mb-1">
                      Checklist Trava Tripla (3/3 obrigatorias)
                    </p>
                    <GateRow
                      label="1. Via 3 voltou assinada"
                      ok={gateVia3}
                    />
                    <GateRow
                      label="2. CQ Etapa 4 Aprovado"
                      ok={gateQc}
                    />
                    <GateRow
                      label="3. Auditoria 08h00 OK"
                      ok={gateAudit08}
                    />
                  </div>
                </div>

                {order.paymentReleased ? (
                  <div className="p-3 rounded-xl bg-[#D1FAE5]/40 border border-[#1F6E4A]/30 text-xs text-[#1F6E4A] space-y-1">
                    <p className="font-bold">Pagamento liberado</p>
                    <p>
                      Por {order.paymentReleasedBy?.name || "-"} em{" "}
                      {formatDateTimeBR(order.paymentReleasedAt)}
                    </p>
                    {order.paymentNotes ? <p>Obs: {order.paymentNotes}</p> : null}
                  </div>
                ) : canFinanceRole && order.status !== "CANCELLED" ? (
                  <div className="space-y-2 pt-1">
                    <input
                      type="text"
                      value={paymentNotes}
                      onChange={(e) => setPaymentNotes(e.target.value)}
                      placeholder="Nota de liberacao / lote pagamento..."
                      className="w-full h-9 px-3 rounded-lg border border-[#D6CFC2] bg-[#FAF7F2] text-xs"
                    />
                    <button
                      type="button"
                      disabled={busyAction !== null || !allThreeGatesOk}
                      onClick={handleFinanceRelease}
                      className="w-full h-10 rounded-lg bg-[#1C1917] hover:bg-[#292524] text-[#FAF7F2] text-xs font-semibold cursor-pointer disabled:opacity-45"
                    >
                      {allThreeGatesOk
                        ? "Liberar Pagamento ao Atelie"
                        : "Bloqueado: conclua as 3 travas acima"}
                    </button>
                  </div>
                ) : (
                  <p className="text-xs text-[#78716C]">
                    Liberacao exclusiva para Financeiro ou Diretoria apos as 3 travas.
                  </p>
                )}
              </section>

              {/* Cancelamento Auditado (nunca deletar) */}
              {canCancelRole &&
              order.status !== "STAGE_5_DELIVERED" &&
              order.status !== "CANCELLED" ? (
                <section className="bg-white border border-[#D6CFC2] rounded-2xl p-5 shadow-xs space-y-3">
                  <button
                    type="button"
                    onClick={() => setShowCancelBox((prev) => !prev)}
                    className="w-full flex items-center justify-between text-xs font-semibold text-[#991B1B] cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Ban className="w-4 h-4" />
                      Cancelar OS com justificativa
                    </span>
                    <span>{showCancelBox ? "Fechar" : "Expandir"}</span>
                  </button>

                  {showCancelBox ? (
                    <div className="space-y-2 pt-1">
                      <p className="text-[11px] text-[#57534E]">
                        OSs nunca sao apagadas do sistema. O cancelamento preserva o historico integral.
                      </p>
                      <textarea
                        rows={2}
                        value={cancellationReason}
                        onChange={(e) => setCancellationReason(e.target.value)}
                        placeholder="Informe o motivo detalhado do cancelamento..."
                        className="w-full p-2.5 rounded-lg border border-[#D6CFC2] bg-[#FAF7F2] text-xs"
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
                        className="w-full h-9 rounded-lg bg-[#991B1B] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                      >
                        Confirmar Cancelamento Auditado
                      </button>
                    </div>
                  ) : null}
                </section>
              ) : null}

              {order.status === "CANCELLED" ? (
                <section className="bg-[#FEE2E2] border border-[#991B1B]/30 rounded-2xl p-4 text-xs text-[#991B1B]">
                  <p className="font-bold">OS Cancelada</p>
                  <p className="mt-1">
                    Motivo: {order.cancellationReason || "Nao informado"}
                  </p>
                </section>
              ) : null}

              {/* Trilha de Auditoria Imutavel */}
              <section className="bg-white border border-[#D6CFC2] rounded-2xl p-5 shadow-xs space-y-3">
                <div className="flex items-center gap-2 border-b border-[#F3ECE1] pb-2">
                  <History className="w-4 h-4 text-[#A68A5B]" />
                  <h2 className="font-serif text-base font-semibold text-[#1C1917]">
                    Trilha de Auditoria Imutavel
                  </h2>
                </div>

                {auditLogs.length === 0 ? (
                  <p className="text-xs text-[#78716C]">
                    Nenhum evento registrado ainda.
                  </p>
                ) : (
                  <ul className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
                    {auditLogs.map((log) => (
                      <li
                        key={log.id}
                        className="p-2.5 rounded-lg bg-[#FAF7F2] border border-[#E7E5E4] text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono font-semibold text-[#1C1917] text-[11px]">
                            {log.action}
                          </span>
                          <span className="text-[10px] text-[#78716C]">
                            {formatDateTimeBR(log.createdAt)}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#57534E] mt-0.5">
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
      className={`p-3 rounded-xl border text-xs transition-colors ${
        active
          ? "bg-[#1C1917] text-[#FAF7F2] border-[#A68A5B]"
          : done
            ? "bg-[#D1FAE5]/40 text-[#1C1917] border-[#1F6E4A]/40"
            : "bg-[#FAF7F2] text-[#57534E] border-[#D6CFC2]"
      }`}
    >
      <div className="flex items-center justify-between gap-1">
        <span
          className={`font-mono font-bold text-[11px] ${
            active ? "text-[#A68A5B]" : done ? "text-[#1F6E4A]" : "text-[#78716C]"
          }`}
        >
          ETAPA {num}
        </span>
        {done ? (
          <CheckCircle2
            className={`w-3.5 h-3.5 ${
              active ? "text-[#A68A5B]" : "text-[#1F6E4A]"
            }`}
          />
        ) : null}
      </div>
      <p className="font-semibold mt-1">{title}</p>
      <p
        className={`text-[11px] mt-0.5 truncate ${
          active ? "text-[#D6CFC2]" : "text-[#78716C]"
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
      <span className={ok ? "text-[#1C1917]" : "text-[#78716C]"}>{label}</span>
      <span
        className={`font-semibold ${
          ok ? "text-[#1F6E4A]" : "text-[#991B1B]"
        }`}
      >
        {ok ? "OK" : "Pendente"}
      </span>
    </div>
  );
}
