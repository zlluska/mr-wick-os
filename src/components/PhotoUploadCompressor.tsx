"use client";

import React, { useState } from "react";
import Image from "next/image";
import { Camera, Loader2, Trash2, Upload } from "lucide-react";

export interface QueuedCompressedPhoto {
  id: string;
  file: File;
  previewUrl: string;
  originalSizeKb: number;
  compressedSizeKb: number;
  itemNumber: string;
  caption: string;
}

export async function compressImageWithCanvas(
  file: File,
  maxDimension = 1400,
  quality = 0.78,
): Promise<{
  compressedFile: File;
  previewUrl: string;
  originalSizeKb: number;
  compressedSizeKb: number;
}> {
  const originalSizeKb = Math.max(1, Math.round(file.size / 1024));

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Erro ao ler arquivo de imagem."));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new window.Image();
    image.onload = () => resolve(image);
    image.onerror = () =>
      reject(new Error("Nao foi possivel decodificar a imagem."));
    image.src = dataUrl;
  });

  let width = img.naturalWidth || img.width;
  let height = img.naturalHeight || img.height;

  if (width > maxDimension || height > maxDimension) {
    if (width >= height) {
      height = Math.round((height * maxDimension) / width);
      width = maxDimension;
    } else {
      width = Math.round((width * maxDimension) / height);
      height = maxDimension;
    }
  }

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Contexto Canvas 2D indisponivel no navegador.");
  }

  ctx.drawImage(img, 0, 0, width, height);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => {
        if (b) resolve(b);
        else reject(new Error("Falha ao comprimir imagem via Canvas."));
      },
      "image/jpeg",
      quality,
    );
  });

  const baseName = file.name.replace(/\.[^.]+$/, "");
  const compressedFile = new File([blob], `${baseName}.jpg`, {
    type: "image/jpeg",
  });
  const previewUrl = URL.createObjectURL(compressedFile);
  const compressedSizeKb = Math.max(
    1,
    Math.round(compressedFile.size / 1024),
  );

  return { compressedFile, previewUrl, originalSizeKb, compressedSizeKb };
}

interface PhotoUploadCompressorProps {
  mode: "queue" | "direct";
  queuedPhotos?: QueuedCompressedPhoto[];
  onQueueChange?: (photos: QueuedCompressedPhoto[]) => void;
  onDirectUpload?: (
    file: File,
    itemNumber: string,
    caption: string,
  ) => Promise<void>;
  maxItemNumber?: number;
}

export default function PhotoUploadCompressor({
  mode,
  queuedPhotos = [],
  onQueueChange,
  onDirectUpload,
  maxItemNumber = 10,
}: PhotoUploadCompressorProps) {
  const [compressing, setCompressing] = useState(false);
  const [itemNumber, setItemNumber] = useState<string>("");
  const [caption, setCaption] = useState<string>("");
  const [error, setError] = useState<string | null>(null);

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setError(null);
    setCompressing(true);

    try {
      if (mode === "direct" && onDirectUpload) {
        for (const f of Array.from(files)) {
          const { compressedFile, previewUrl } =
            await compressImageWithCanvas(f);
          URL.revokeObjectURL(previewUrl);
          await onDirectUpload(compressedFile, itemNumber, caption);
        }
        setCaption("");
      } else if (mode === "queue" && onQueueChange) {
        const added: QueuedCompressedPhoto[] = [];
        for (const f of Array.from(files)) {
          const res = await compressImageWithCanvas(f);
          added.push({
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            file: res.compressedFile,
            previewUrl: res.previewUrl,
            originalSizeKb: res.originalSizeKb,
            compressedSizeKb: res.compressedSizeKb,
            itemNumber,
            caption,
          });
        }
        onQueueChange([...queuedPhotos, ...added]);
        setCaption("");
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Erro ao processar foto.",
      );
    } finally {
      setCompressing(false);
      e.target.value = "";
    }
  }

  function removeQueued(id: string) {
    if (!onQueueChange) return;
    const target = queuedPhotos.find((p) => p.id === id);
    if (target) URL.revokeObjectURL(target.previewUrl);
    onQueueChange(queuedPhotos.filter((p) => p.id !== id));
  }

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
        <div className="sm:col-span-3">
          <label className="block text-xs font-semibold text-[#516056] mb-1.5">
            Vincular ao Item
          </label>
          <select
            value={itemNumber}
            onChange={(e) => setItemNumber(e.target.value)}
            className="atelier-input w-full h-11 px-3 py-0 leading-normal text-xs"
          >
            <option value="">Geral da OS</option>
            {Array.from({ length: maxItemNumber }, (_, i) => i + 1).map((n) => (
              <option key={n} value={String(n)}>
                Item #{String(n).padStart(2, "0")}
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-5">
          <label className="block text-xs font-semibold text-[#516056] mb-1.5">
            Legenda da Imperfeicao / Observacao
          </label>
          <input
            type="text"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Ex.: Fio puxado na manga direita"
            className="atelier-input w-full h-11 px-3 text-xs"
          />
        </div>

        <div className="sm:col-span-4">
          <label className="btn-forest w-full h-11 px-4 text-xs flex items-center justify-center gap-2 cursor-pointer">
            {compressing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-[#D9F25C]" />
                <span>Comprimindo...</span>
              </>
            ) : (
              <>
                <Camera className="w-4 h-4 text-[#D9F25C]" />
                <span>Adicionar Foto (Auto)</span>
              </>
            )}
            <input
              type="file"
              accept="image/*"
              capture="environment"
              multiple={mode === "queue"}
              onChange={handleFileSelect}
              disabled={compressing}
              className="hidden"
            />
          </label>
        </div>
      </div>

      {error ? (
        <p className="text-xs text-[#991B1B] font-semibold">{error}</p>
      ) : null}

      {mode === "queue" && queuedPhotos.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 pt-2">
          {queuedPhotos.map((photo) => (
            <div
              key={photo.id}
              className="border-[1.5px] border-[#16211A] rounded-2xl bg-[#FBF9F5] overflow-hidden flex flex-col"
            >
              <div className="relative h-36 w-full bg-[#EDE8DC]">
                <Image
                  src={photo.previewUrl}
                  alt={photo.caption || "Foto de imperfeicao previa"}
                  fill
                  unoptimized
                  className="object-cover"
                />
              </div>
              <div className="p-3 flex items-start justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <p className="font-bold text-[#16211A] truncate">
                    {photo.itemNumber
                      ? `Item #${photo.itemNumber.padStart(2, "0")}`
                      : "Geral da OS"}
                  </p>
                  <p className="text-[#516056] truncate">
                    {photo.caption || "Sem legenda"}
                  </p>
                  <p className="text-[10px] text-[#083A18] font-mono font-semibold mt-1 flex items-center gap-1">
                    <Upload className="w-3 h-3" />
                    {photo.originalSizeKb}KB para {photo.compressedSizeKb}KB
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => removeQueued(photo.id)}
                  className="p-1.5 rounded-lg text-[#991B1B] hover:bg-[#FEE2E2] cursor-pointer"
                  title="Remover foto"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
