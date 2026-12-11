"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Camera,
  Plus,
  Printer,
  Ruler,
  Save,
  Trash2,
} from "lucide-react";
import AppShell from "@/components/AppShell";
import PhotoUploadCompressor, {
  QueuedCompressedPhoto,
} from "@/components/PhotoUploadCompressor";
import {
  AuthUser,
  PantsHemType,
  PantsWaistAction,
  QuickListUser,
  ServiceOrder,
} from "@/components/types";

interface DraftItem {
  itemNumber: number;
  quantity: number;
  garmentDescription: string;
  adjustmentRequested: string;
  priorImperfection: string;
}

function todayDateInput(): string {
  const d = new Date();
  return d.toISOString().slice(0, 10);
}

function addDaysInput(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

function toOptionalNumber(val: string): number | null {
  const trimmed = val.trim().replace(",", ".");
  if (!trimmed) return null;
  const num = Number(trimmed);
  return Number.isFinite(num) ? num : null;
}

export default function NewTailoringOrderPage() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [sellers, setSellers] = useState<QuickListUser[]>([]);

  // Dados principais
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [sellerId, setSellerId] = useState("");
  const [sellerPhone, setSellerPhone] = useState("");
  const [purchasedAt, setPurchasedAt] = useState(todayDateInput());
  const [expectedReturnAt, setExpectedReturnAt] = useState(addDaysInput(3));
  const [hasPriorImperfection, setHasPriorImperfection] = useState(false);
  const [customerConfirmedEntry, setCustomerConfirmedEntry] = useState(true);
  const [generalNotes, setGeneralNotes] = useState("");

  // Itens 1 a 10
  const [items, setItems] = useState<DraftItem[]>([
    {
      itemNumber: 1,
      quantity: 1,
      garmentDescription: "",
      adjustmentRequested: "",
      priorImperfection: "",
    },
  ]);

  // Medidas Camisa / Paleto
  const [shirtItemRefs, setShirtItemRefs] = useState("");
  const [shirtSleeveCm, setShirtSleeveCm] = useState("");
  const [shirtCuffCm, setShirtCuffCm] = useState("");
  const [shirtCollarCm, setShirtCollarCm] = useState("");
  const [shirtWaistCm, setShirtWaistCm] = useState("");
  const [shirtLengthCm, setShirtLengthCm] = useState("");
  const [shirtShoulderNotes, setShirtShoulderNotes] = useState("");

  // Medidas Calca
  const [pantsItemRefs, setPantsItemRefs] = useState("");
  const [pantsLengthCm, setPantsLengthCm] = useState("");
  const [pantsHemType, setPantsHemType] = useState<PantsHemType | "">("");
  const [pantsLegOpeningCm, setPantsLegOpeningCm] = useState("");
  const [pantsWaistCm, setPantsWaistCm] = useState("");
  const [pantsWaistAction, setPantsWaistAction] = useState<
    PantsWaistAction | ""
  >("");

  // Fotos comprimidas na fila
  const [queuedPhotos, setQueuedPhotos] = useState<QueuedCompressedPhoto[]>([]);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function loadSellers() {
      try {
        const res = await fetch("/api/users/quick-list", { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as { users?: QuickListUser[] };
        if (!cancelled && data.users) {
          setSellers(data.users);
        }
      } catch {
        // Silencioso
      }
    }
    loadSellers();
    return () => {
      cancelled = true;
    };
  }, []);

  const defaultSellerId =
    currentUser?.id ||
    sellers.find((u) => u.role === "SALES" || u.role === "AUDITOR_SALES")
      ?.id ||
    sellers[0]?.id ||
    "";
  const effectiveSellerId = sellerId || defaultSellerId;

  function addItemRow() {
    if (items.length >= 10) return;
    setItems((prev) => [
      ...prev,
      {
        itemNumber: prev.length + 1,
        quantity: 1,
        garmentDescription: "",
        adjustmentRequested: "",
        priorImperfection: "",
      },
    ]);
  }

  function removeItemRow(index: number) {
    if (items.length <= 1) return;
    setItems((prev) =>
      prev
        .filter((_, i) => i !== index)
        .map((item, idx) => ({ ...item, itemNumber: idx + 1 })),
    );
  }

  function updateItem(index: number, patch: Partial<DraftItem>) {
    setItems((prev) =>
      prev.map((item, i) => (i === index ? { ...item, ...patch } : item)),
    );
  }

  const totalPieces = items.reduce(
    (sum, item) => sum + (Number(item.quantity) > 0 ? Number(item.quantity) : 1),
    0,
  );

  async function submitOrder(andPrint: boolean) {
    setErrorMsg(null);

    if (customerName.trim().length < 2) {
      setErrorMsg("Informe o nome completo do cliente.");
      return;
    }
    if (customerPhone.trim().length < 8) {
      setErrorMsg("Informe o WhatsApp / telefone do cliente com DDD.");
      return;
    }
    if (!effectiveSellerId) {
      setErrorMsg("Selecione o vendedor responsavel.");
      return;
    }

    const invalidItem = items.find(
      (i) =>
        i.garmentDescription.trim().length < 2 ||
        i.adjustmentRequested.trim().length < 2,
    );
    if (invalidItem) {
      setErrorMsg(
        `Preencha a peca e o ajuste solicitado no Item #${String(
          invalidItem.itemNumber,
        ).padStart(2, "0")}.`,
      );
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        sellerId: effectiveSellerId,
        sellerPhone: sellerPhone.trim() || null,
        purchasedAt: new Date(`${purchasedAt}T12:00:00`).toISOString(),
        expectedReturnAt: new Date(`${expectedReturnAt}T18:00:00`).toISOString(),
        totalPieces,
        hasPriorImperfection:
          hasPriorImperfection ||
          queuedPhotos.length > 0 ||
          items.some((i) => i.priorImperfection.trim().length > 0),
        customerConfirmedEntry,
        generalNotes: generalNotes.trim() || null,

        shirtItemRefs: shirtItemRefs.trim() || null,
        shirtSleeveCm: toOptionalNumber(shirtSleeveCm),
        shirtCuffCm: toOptionalNumber(shirtCuffCm),
        shirtCollarCm: toOptionalNumber(shirtCollarCm),
        shirtWaistCm: toOptionalNumber(shirtWaistCm),
        shirtLengthCm: toOptionalNumber(shirtLengthCm),
        shirtShoulderNotes: shirtShoulderNotes.trim() || null,

        pantsItemRefs: pantsItemRefs.trim() || null,
        pantsLengthCm: toOptionalNumber(pantsLengthCm),
        pantsHemType: pantsHemType || null,
        pantsLegOpeningCm: toOptionalNumber(pantsLegOpeningCm),
        pantsWaistCm: toOptionalNumber(pantsWaistCm),
        pantsWaistAction: pantsWaistAction || null,

        items: items.map((item, idx) => ({
          itemNumber: idx + 1,
          quantity: Math.max(1, Number(item.quantity) || 1),
          garmentDescription: item.garmentDescription.trim(),
          adjustmentRequested: item.adjustmentRequested.trim(),
          priorImperfection: item.priorImperfection.trim() || null,
        })),
      };

      const res = await fetch("/api/tailoring/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as {
        order?: ServiceOrder;
        error?: string;
      };
      if (!res.ok || !data.order) {
        setErrorMsg(data.error ?? "Nao foi possivel criar a Ordem de Servico.");
        return;
      }

      const createdOrder = data.order;

      for (const photo of queuedPhotos) {
        const fd = new FormData();
        fd.append("file", photo.file);
        if (photo.itemNumber) fd.append("itemNumber", photo.itemNumber);
        if (photo.caption) fd.append("caption", photo.caption);

        await fetch(`/api/tailoring/orders/${createdOrder.id}/photos`, {
          method: "POST",
          body: fd,
        }).catch(() => null);
        URL.revokeObjectURL(photo.previewUrl);
      }

      if (andPrint) {
        router.push(`/alfaiataria/${createdOrder.code}/imprimir?autoprint=1`);
      } else {
        router.push(`/alfaiataria/${createdOrder.code}`);
      }
    } catch {
      setErrorMsg("Erro de comunicacao ao salvar a Ordem de Servico.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AppShell onUserLoaded={(u) => setCurrentUser(u)}>
      <div className="space-y-6 pb-10">
        {/* Topo */}
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
          <div>
            <Link
              href="/alfaiataria"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#516056] hover:text-[#083A18] mb-1.5 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Voltar para Ordens de Servico
            </Link>
            <h1 className="font-display text-3xl font-extrabold tracking-[-0.02em] text-[#16211A]">
              Nova Ordem de Servico{" "}
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#D9F25C] border border-[#16211A] text-sm align-middle">
                Etapa 1: Entrada
              </span>
            </h1>
            <p className="text-xs text-[#516056] mt-1">
              Preencha uma unica vez para gerar automaticamente as 3 Vias A4 e a Etiqueta de Cabide com QR Code.
            </p>
          </div>
        </div>

        {errorMsg ? (
          <div className="flex items-start gap-2.5 p-4 rounded-2xl bg-[#FEE2E2] border-[1.5px] border-[#991B1B] text-sm text-[#991B1B] font-medium">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        ) : null}

        {/* Bloco 1: Cliente, Vendedor e Prazos */}
        <section className="atelier-card p-5 sm:p-6 space-y-5">
          <h2 className="font-display text-lg font-bold text-[#16211A] border-b border-[#EDE8DC] pb-3">
            1. Dados do Cliente e Atendimento
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#516056] mb-1.5">
                Nome Completo do Cliente *
              </label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Ex.: Carlos Henrique Almeida"
                className="atelier-input w-full h-11 px-3.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#516056] mb-1.5">
                Telefone / WhatsApp do Cliente *
              </label>
              <input
                type="tel"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="(87) 99999-0000"
                className="atelier-input w-full h-11 px-3.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#516056] mb-1.5">
                Vendedor(a) Responsavel *
              </label>
              <select
                value={effectiveSellerId}
                onChange={(e) => setSellerId(e.target.value)}
                className="atelier-input w-full h-11 px-3.5 py-0 leading-normal text-sm"
              >
                <option value="">Selecione...</option>
                {sellers.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.departmentName})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#516056] mb-1.5">
                Contato do Vendedor (opcional)
              </label>
              <input
                type="tel"
                value={sellerPhone}
                onChange={(e) => setSellerPhone(e.target.value)}
                placeholder="(87) 99999-0001"
                className="atelier-input w-full h-11 px-3.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#516056] mb-1.5">
                Data da Compra *
              </label>
              <input
                type="date"
                value={purchasedAt}
                onChange={(e) => setPurchasedAt(e.target.value)}
                className="atelier-input w-full h-11 px-3.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#516056] mb-1.5">
                Retorno Previsto para Loja *
              </label>
              <input
                type="date"
                value={expectedReturnAt}
                onChange={(e) => setExpectedReturnAt(e.target.value)}
                className="atelier-input w-full h-11 px-3.5 text-sm"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-6 pt-1">
            <label className="inline-flex items-center gap-2.5 text-sm text-[#16211A] cursor-pointer">
              <input
                type="checkbox"
                checked={hasPriorImperfection}
                onChange={(e) => setHasPriorImperfection(e.target.checked)}
                className="w-4 h-4 accent-[#083A18]"
              />
              <span>Peca(s) possuem imperfeicao previa registrada</span>
            </label>

            <label className="inline-flex items-center gap-2.5 text-sm text-[#16211A] cursor-pointer">
              <input
                type="checkbox"
                checked={customerConfirmedEntry}
                onChange={(e) => setCustomerConfirmedEntry(e.target.checked)}
                className="w-4 h-4 accent-[#083A18]"
              />
              <span>Cliente conferiu e confirmou a marcacao em loja</span>
            </label>
          </div>
        </section>

        {/* Bloco 2: Itens 1 a 10 */}
        <section className="atelier-card p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-[#EDE8DC] pb-3">
            <div>
              <h2 className="font-display text-lg font-bold text-[#16211A]">
                2. Pecas e Ajustes Solicitados (Itens 1 a 10)
              </h2>
              <p className="text-xs text-[#516056] mt-0.5">
                Total de pecas somadas:{" "}
                <strong className="font-mono text-[#083A18]">
                  {totalPieces}
                </strong>
              </p>
            </div>
            <button
              type="button"
              onClick={addItemRow}
              disabled={items.length >= 10}
              className="btn-paper inline-flex items-center gap-1.5 px-4 min-h-[40px] text-xs cursor-pointer disabled:opacity-45"
            >
              <Plus className="w-4 h-4 text-[#083A18]" />
              <span>Adicionar Item ({items.length}/10)</span>
            </button>
          </div>

          <div className="space-y-3">
            {items.map((item, index) => (
              <div
                key={item.itemNumber}
                className="p-4 rounded-2xl border border-[#CFC7B5] bg-[#FBF9F5] grid grid-cols-1 lg:grid-cols-12 gap-3 items-start"
              >
                <div className="lg:col-span-1 flex items-center justify-between lg:block">
                  <span className="text-[10px] font-mono uppercase text-[#76847B] block">
                    Item
                  </span>
                  <span className="font-mono text-sm font-bold text-[#083A18]">
                    #{String(item.itemNumber).padStart(2, "0")}
                  </span>
                </div>

                <div className="lg:col-span-1">
                  <label className="block text-[11px] font-semibold text-[#516056] mb-1">
                    Qtd
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={99}
                    value={item.quantity}
                    onChange={(e) =>
                      updateItem(index, {
                        quantity: Math.max(1, Number(e.target.value) || 1),
                      })
                    }
                    className="atelier-input w-full h-10 px-2.5 text-sm font-mono"
                  />
                </div>

                <div className="lg:col-span-4">
                  <label className="block text-[11px] font-semibold text-[#516056] mb-1">
                    Peca (Modelo / Cor / Tam) *
                  </label>
                  <input
                    type="text"
                    value={item.garmentDescription}
                    onChange={(e) =>
                      updateItem(index, { garmentDescription: e.target.value })
                    }
                    placeholder="Ex.: Paleto Slim Azul Marinho Tam 50"
                    className="atelier-input w-full h-10 px-3 text-sm"
                  />
                </div>

                <div className="lg:col-span-3">
                  <label className="block text-[11px] font-semibold text-[#516056] mb-1">
                    Ajuste Solicitado *
                  </label>
                  <input
                    type="text"
                    value={item.adjustmentRequested}
                    onChange={(e) =>
                      updateItem(index, { adjustmentRequested: e.target.value })
                    }
                    placeholder="Ex.: Subir manga 2 cm e acinturar"
                    className="atelier-input w-full h-10 px-3 text-sm"
                  />
                </div>

                <div className="lg:col-span-2">
                  <label className="block text-[11px] font-semibold text-[#516056] mb-1">
                    Imperfeicao Previa / Obs
                  </label>
                  <input
                    type="text"
                    value={item.priorImperfection}
                    onChange={(e) =>
                      updateItem(index, { priorImperfection: e.target.value })
                    }
                    placeholder="Opcional"
                    className="atelier-input w-full h-10 px-3 text-sm"
                  />
                </div>

                <div className="lg:col-span-1 flex justify-end lg:pt-6">
                  <button
                    type="button"
                    onClick={() => removeItemRow(index)}
                    disabled={items.length <= 1}
                    className="p-2 rounded-lg text-[#991B1B] hover:bg-[#FEE2E2] disabled:opacity-30 cursor-pointer"
                    title="Remover item"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Bloco 3: Medidas Tradicionais em cm */}
        <section className="atelier-card p-5 sm:p-6 space-y-5">
          <div className="flex items-center gap-2 border-b border-[#EDE8DC] pb-3">
            <Ruler className="w-5 h-5 text-[#083A18]" />
            <h2 className="font-display text-lg font-bold text-[#16211A]">
              3. Medidas Tradicionais (em cm)
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Camisa / Paleto */}
            <div className="p-4 rounded-2xl border border-[#CFC7B5] bg-[#FBF9F5] space-y-3">
              <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-[#083A18]">
                Camisa / Paleto
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <MeasureInput
                  label="Itens n"
                  value={shirtItemRefs}
                  onChange={setShirtItemRefs}
                  placeholder="Ex.: #01, #02"
                  type="text"
                />
                <MeasureInput
                  label="Comp. Manga (cm)"
                  value={shirtSleeveCm}
                  onChange={setShirtSleeveCm}
                  placeholder="62.5"
                />
                <MeasureInput
                  label="Punho (cm)"
                  value={shirtCuffCm}
                  onChange={setShirtCuffCm}
                  placeholder="22.0"
                />
                <MeasureInput
                  label="Colarinho (cm)"
                  value={shirtCollarCm}
                  onChange={setShirtCollarCm}
                  placeholder="40.0"
                />
                <MeasureInput
                  label="Cintura (cm)"
                  value={shirtWaistCm}
                  onChange={setShirtWaistCm}
                  placeholder="94.0"
                />
                <MeasureInput
                  label="Comp./Barra Camisa (cm)"
                  value={shirtLengthCm}
                  onChange={setShirtLengthCm}
                  placeholder="74.0"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#516056] mb-1">
                  Ombro / Costas / Obs
                </label>
                <input
                  type="text"
                  value={shirtShoulderNotes}
                  onChange={(e) => setShirtShoulderNotes(e.target.value)}
                  placeholder="Ex.: Tirar sobra nas costas"
                  className="atelier-input w-full h-10 px-3 text-sm"
                />
              </div>
            </div>

            {/* Calca */}
            <div className="p-4 rounded-2xl border border-[#CFC7B5] bg-[#FBF9F5] space-y-3">
              <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-[#083A18]">
                Calca
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <MeasureInput
                  label="Itens n"
                  value={pantsItemRefs}
                  onChange={setPantsItemRefs}
                  placeholder="Ex.: #03"
                  type="text"
                />
                <MeasureInput
                  label="Comp. Calca Barra (cm)"
                  value={pantsLengthCm}
                  onChange={setPantsLengthCm}
                  placeholder="102.0"
                />
                <MeasureInput
                  label="Boca da Calca (cm)"
                  value={pantsLegOpeningCm}
                  onChange={setPantsLegOpeningCm}
                  placeholder="18.5"
                />
                <MeasureInput
                  label="Cintura Calca (cm)"
                  value={pantsWaistCm}
                  onChange={setPantsWaistCm}
                  placeholder="86.0"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <span className="block text-[11px] font-semibold text-[#516056] mb-1.5">
                    Tipo de Barra
                  </span>
                  <div className="flex gap-2">
                    {(["NORMAL", "ITALIANA"] as PantsHemType[]).map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() =>
                          setPantsHemType((prev) => (prev === opt ? "" : opt))
                        }
                        className={`flex-1 h-10 rounded-xl border-[1.5px] text-xs font-semibold cursor-pointer transition-colors ${
                          pantsHemType === opt
                            ? "bg-[#083A18] text-[#F6F4EE] border-[#16211A]"
                            : "bg-white text-[#516056] border-[#CFC7B5]"
                        }`}
                      >
                        {opt === "NORMAL" ? "Normal" : "Italiana"}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="block text-[11px] font-semibold text-[#516056] mb-1.5">
                    Ajuste na Cintura
                  </span>
                  <div className="flex gap-2">
                    {(["APERTAR", "SOLTAR"] as PantsWaistAction[]).map(
                      (opt) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() =>
                            setPantsWaistAction((prev) =>
                              prev === opt ? "" : opt,
                            )
                          }
                          className={`flex-1 h-10 rounded-xl border-[1.5px] text-xs font-semibold cursor-pointer transition-colors ${
                            pantsWaistAction === opt
                              ? "bg-[#083A18] text-[#F6F4EE] border-[#16211A]"
                              : "bg-white text-[#516056] border-[#CFC7B5]"
                          }`}
                        >
                          {opt === "APERTAR" ? "Apertar" : "Soltar"}
                        </button>
                      ),
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#516056] mb-1.5">
              Observacoes Gerais da OS
            </label>
            <textarea
              rows={2}
              value={generalNotes}
              onChange={(e) => setGeneralNotes(e.target.value)}
              placeholder="Informacoes adicionais para o atelie ou entrega..."
              className="atelier-input w-full p-3 text-sm"
            />
          </div>
        </section>

        {/* Bloco 4: Fotos de Imperfeicao Previa */}
        <section className="atelier-card p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2.5 border-b border-[#EDE8DC] pb-3">
            <Camera className="w-5 h-5 text-[#083A18]" />
            <div>
              <h2 className="font-display text-lg font-bold text-[#16211A]">
                4. Registro Fotografico de Imperfeicao Previa
              </h2>
              <p className="text-xs text-[#516056]">
                As imagens sao comprimidas automaticamente no navegador via Canvas antes do envio.
              </p>
            </div>
          </div>

          <PhotoUploadCompressor
            mode="queue"
            queuedPhotos={queuedPhotos}
            onQueueChange={setQueuedPhotos}
            maxItemNumber={items.length}
          />
        </section>

        {/* Botoes de Acao */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-3 pt-2">
          <Link
            href="/alfaiataria"
            className="btn-paper px-6 min-h-[48px] flex items-center justify-center text-sm"
          >
            Cancelar
          </Link>
          <button
            type="button"
            disabled={submitting}
            onClick={() => submitOrder(false)}
            className="btn-paper inline-flex items-center justify-center gap-2 px-6 min-h-[48px] text-sm cursor-pointer disabled:opacity-50"
          >
            <Save className="w-4 h-4 text-[#083A18]" />
            <span>{submitting ? "Salvando..." : "Salvar OS"}</span>
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={() => submitOrder(true)}
            className="btn-forest inline-flex items-center justify-center gap-2 px-7 min-h-[48px] text-sm cursor-pointer disabled:opacity-50"
          >
            <Printer className="w-4 h-4 text-[#D9F25C]" />
            <span>
              {submitting
                ? "Salvando e gerando..."
                : "Salvar e Imprimir 3 Vias"}
            </span>
          </button>
        </div>
      </div>
    </AppShell>
  );
}

function MeasureInput({
  label,
  value,
  onChange,
  placeholder,
  type = "number",
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  type?: "number" | "text";
}) {
  return (
    <div>
      <label className="block text-[11px] font-semibold text-[#516056] mb-1">
        {label}
      </label>
      <input
        type={type}
        step={type === "number" ? "0.1" : undefined}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="atelier-input w-full h-10 px-2.5 text-xs font-mono"
      />
    </div>
  );
}
