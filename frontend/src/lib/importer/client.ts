"use client";

import { IMPORT_LIMITS } from "./types";

export interface PreparedImage {
  id: string;
  file: File; // resized JPEG ready to upload
  previewUrl: string; // object URL for thumbnails
  base64: string; // for the AI
  mimeType: string;
  name: string;
}

/**
 * Downscale photos/screenshots in the browser (max 1600px, JPEG) so the AI
 * request is small and fast, while staying sharp enough to read prices.
 */
export async function prepareImage(file: File, maxSide = 1600): Promise<PreparedImage> {
  const bitmap = await loadBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const w = Math.max(1, Math.round(bitmap.width * scale));
  const h = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#ffffff"; // PNG transparency → white
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(bitmap as CanvasImageSource, 0, 0, w, h);

  let quality = 0.86;
  let blob = await toBlob(canvas, quality);
  while (blob.size > IMPORT_LIMITS.maxImageBytes && quality > 0.5) {
    quality -= 0.12;
    blob = await toBlob(canvas, quality);
  }
  const name = file.name.replace(/\.[^.]+$/, "") + ".jpg";
  const resized = new File([blob], name, { type: "image/jpeg" });
  return {
    id: `img-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    file: resized,
    previewUrl: URL.createObjectURL(resized),
    base64: await blobToBase64(blob),
    mimeType: "image/jpeg",
    name: file.name,
  };
}

async function loadBitmap(file: File): Promise<ImageBitmap | HTMLImageElement> {
  if ("createImageBitmap" in window) {
    try {
      return await createImageBitmap(file, { imageOrientation: "from-image" } as ImageBitmapOptions);
    } catch {
      /* fall back below (e.g. older Safari) */
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = "async";
    img.src = url;
    await img.decode();
    return img;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function toBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not process image"))), "image/jpeg", quality)
  );
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(",")[1] || "");
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });
}
