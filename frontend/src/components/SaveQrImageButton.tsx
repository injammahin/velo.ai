"use client";

import React, { useRef, useState } from "react";
import { QRCodeCanvas } from "qrcode.react";
import { Download } from "lucide-react";
import { cn } from "@/lib/utils";

const W = 1080;
const H = 1350; // 4:5 portrait — fits Instagram & Facebook feeds

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function fitText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, startSize: number, weight = 700) {
  let size = startSize;
  do {
    ctx.font = `${weight} ${size}px Inter, "Hind Siliguri", system-ui, sans-serif`;
    if (ctx.measureText(text).width <= maxWidth) break;
    size -= 2;
  } while (size > 24);
  return size;
}

function drawVeloMark(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  const k = s / 48;
  const g = ctx.createLinearGradient(x, y, x + s, y + s);
  g.addColorStop(0, "#2E6858");
  g.addColorStop(1, "#235347");
  ctx.fillStyle = g;
  roundRect(ctx, x, y, s, s, 13 * k);
  ctx.fill();
  ctx.fillStyle = "#fff";
  [
    [10, 12],
    [16.6, 18],
    [23.2, 24],
    [29.8, 18],
    [36.4, 12],
  ].forEach(([bx, bh]) => {
    roundRect(ctx, x + bx * k, y + 12 * k, 4.4 * k, bh * k, 2.2 * k);
    ctx.fill();
  });
  ctx.fillStyle = "#FDE68A";
  ctx.beginPath();
  ctx.arc(x + 40 * k, y + 38 * k, 2.4 * k, 0, Math.PI * 2);
  ctx.fill();
}

export default function SaveQrImageButton({
  url,
  title,
  subtitle,
  className,
  label = "Save as image",
}: {
  url: string;
  title: string;
  subtitle?: string;
  className?: string;
  label?: string;
}) {
  const qrRef = useRef<HTMLCanvasElement>(null);
  const [busy, setBusy] = useState(false);

  const buildPoster = async (): Promise<Blob | null> => {
    if (document.fonts?.ready) await document.fonts.ready;
    const qr = qrRef.current;
    if (!qr) return null;

    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const ctx = c.getContext("2d");
    if (!ctx) return null;

    // Background: brand mint → peach
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, "#DAF1DE");
    bg.addColorStop(0.55, "#F3F7F0");
    bg.addColorStop(1, "#FBF2EA");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Brand row
    drawVeloMark(ctx, 96, 88, 64);
    ctx.fillStyle = "#0F172A";
    ctx.font = `700 40px Inter, system-ui, sans-serif`;
    ctx.textBaseline = "middle";
    ctx.fillText("Vel", 180, 121);
    const velW = ctx.measureText("Vel").width;
    ctx.fillStyle = "#235347";
    ctx.fillText("o", 180 + velW, 121);

    // Title & subtitle
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = "#0F172A";
    fitText(ctx, title, W - 192, 76, 700);
    ctx.fillText(title, W / 2, 300);
    if (subtitle) {
      ctx.fillStyle = "#64748B";
      fitText(ctx, subtitle, W - 192, 36, 500);
      ctx.fillText(subtitle, W / 2, 360);
    }

    // QR card
    const card = 620;
    const cx = (W - card) / 2;
    const cy = 430;
    ctx.fillStyle = "#FFFFFF";
    roundRect(ctx, cx, cy, card, card, 56);
    ctx.fill();
    ctx.strokeStyle = "rgba(35,83,71,0.12)";
    ctx.lineWidth = 2;
    ctx.stroke();
    const pad = 60;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(qr, cx + pad, cy + pad, card - pad * 2, card - pad * 2);
    ctx.imageSmoothingEnabled = true;

    // Call to action pill
    const pillW = 560;
    const pillH = 92;
    const px = (W - pillW) / 2;
    const py = cy + card + 56;
    const pill = ctx.createLinearGradient(px, py, px + pillW, py + pillH);
    pill.addColorStop(0, "#2E6858");
    pill.addColorStop(1, "#235347");
    ctx.fillStyle = pill;
    roundRect(ctx, px, py, pillW, pillH, pillH / 2);
    ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ctx.font = `600 36px Inter, system-ui, sans-serif`;
    ctx.textBaseline = "middle";
    ctx.fillText("Scan to order now", W / 2, py + pillH / 2 + 1);

    // Link
    ctx.fillStyle = "#235347";
    const shortUrl = url.replace(/^https?:\/\//, "");
    fitText(ctx, shortUrl, W - 192, 32, 600);
    ctx.fillText(shortUrl, W / 2, py + pillH + 70);

    ctx.fillStyle = "#94A3B8";
    ctx.font = `500 26px Inter, system-ui, sans-serif`;
    ctx.fillText("bKash & Cash on Delivery · No app download", W / 2, H - 70);

    return new Promise((resolve) => c.toBlob((b) => resolve(b), "image/png"));
  };

  const handleSave = async () => {
    setBusy(true);
    try {
      const blob = await buildPoster();
      if (!blob) return;
      const fileName = `${title.replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "") || "shop"}-qr.png`;
      const file = new File([blob], fileName, { type: "image/png" });

      // Phones: open the share sheet (Save Image / Facebook / WhatsApp …)
      const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
      if (nav.canShare?.({ files: [file] }) && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)) {
        try {
          await nav.share({ files: [file], title, text: url });
          return;
        } catch {
          // user cancelled share — fall back to download below
        }
      }

      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      {/* Hidden high-res QR used as the poster source */}
      <div className="hidden" aria-hidden>
        <QRCodeCanvas ref={qrRef} value={url} size={1000} marginSize={0} fgColor="#0F172A" level="M" />
      </div>
      <button
        type="button"
        onClick={handleSave}
        disabled={busy}
        className={cn(
          "pressable inline-flex items-center justify-center gap-2 h-12 px-5 rounded-full bg-white border border-brand-100 text-brand-700 text-[14px] font-semibold hover:bg-brand-50 disabled:opacity-60",
          className
        )}
      >
        <Download className="w-4 h-4" />
        {busy ? "Preparing…" : label}
      </button>
    </>
  );
}
