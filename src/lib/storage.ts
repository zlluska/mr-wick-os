import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

export const ALLOWED_PHOTO_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export const MAX_PHOTO_SIZE_BYTES = 5 * 1024 * 1024; // 5MB

const MIME_EXTENSION_MAP: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export interface UploadPhotoResult {
  url: string;
  provider: "supabase" | "local";
  filename: string;
}

export class StorageValidationError extends Error {
  statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = "StorageValidationError";
    this.statusCode = statusCode;
  }
}

export function validatePhotoFile(file: {
  type: string;
  size: number;
}): { extension: string } {
  if (
    !ALLOWED_PHOTO_MIME_TYPES.includes(
      file.type as (typeof ALLOWED_PHOTO_MIME_TYPES)[number],
    )
  ) {
    throw new StorageValidationError(
      "Formato de imagem invalido. Envie apenas JPEG, PNG ou WEBP.",
      400,
    );
  }

  if (file.size <= 0) {
    throw new StorageValidationError("Arquivo de imagem vazio.", 400);
  }

  if (file.size > MAX_PHOTO_SIZE_BYTES) {
    throw new StorageValidationError(
      "Arquivo excede o limite maximo de 5 MB.",
      413,
    );
  }

  return {
    extension: MIME_EXTENSION_MAP[file.type] ?? "jpg",
  };
}

export async function uploadTailoringPhoto(
  file: File,
  orderCode: string,
): Promise<UploadPhotoResult> {
  const { extension } = validatePhotoFile({
    type: file.type,
    size: file.size,
  });

  const safeOrderCode = orderCode.replace(/[^a-zA-Z0-9_-]/g, "");
  const filename = `${safeOrderCode}-${Date.now()}-${randomUUID().slice(0, 8)}.${extension}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  const supabaseUrl = process.env.SUPABASE_URL?.trim();
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (supabaseUrl && supabaseKey) {
    const bucket =
      process.env.SUPABASE_STORAGE_BUCKET?.trim() || "tailoring-photos";
    const objectPath = `orders/${safeOrderCode}/${filename}`;
    const normalizedBaseUrl = supabaseUrl.replace(/\/+$/, "");
    const uploadEndpoint = `${normalizedBaseUrl}/storage/v1/object/${encodeURIComponent(bucket)}/${objectPath}`;

    const response = await fetch(uploadEndpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${supabaseKey}`,
        apikey: supabaseKey,
        "Content-Type": file.type,
        "x-upsert": "true",
      },
      body: buffer,
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => "");
      throw new StorageValidationError(
        `Falha ao enviar foto para Supabase Storage (${response.status}): ${errorText || "erro desconhecido"}`,
        502,
      );
    }

    const publicUrl = `${normalizedBaseUrl}/storage/v1/object/public/${encodeURIComponent(bucket)}/${objectPath}`;
    return {
      url: publicUrl,
      provider: "supabase",
      filename,
    };
  }

  const uploadsDir = path.join(process.cwd(), "public", "uploads");
  await mkdir(uploadsDir, { recursive: true });
  const destination = path.join(uploadsDir, filename);
  await writeFile(destination, buffer);

  return {
    url: `/uploads/${filename}`,
    provider: "local",
    filename,
  };
}
