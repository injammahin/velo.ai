"use client";

import React, { useEffect, useState } from "react";
import { Check, Copy, Link2, MessageCircle, Send, Share2, ShoppingBag } from "lucide-react";
import { CatalogItem, MiniAppConfig } from "@/types/miniapp";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { productPath, shopPath } from "@/lib/share-links";

/**
 * Share a product (or the whole shop) with a link preview, copy buttons and
 * one-tap sharing to WhatsApp, Messenger and Facebook.
 */
export default function ShareSheet({
  app,
  item,
  open,
  onOpenChange,
}: {
  app: MiniAppConfig;
  item?: CatalogItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [origin, setOrigin] = useState("");
  const [copied, setCopied] = useState<"" | "link" | "buy">("");
  const [imgLoaded, setImgLoaded] = useState(false);

  useEffect(() => setOrigin(window.location.origin), []);
  useEffect(() => {
    if (open) setImgLoaded(false);
  }, [open, item?.id]);

  const link = `${origin}${item ? productPath(app.slug, app.items, item) : shopPath(app.slug)}`;
  const buyLink = item ? `${origin}${productPath(app.slug, app.items, item, { checkout: true })}` : "";
  const preview = `/api/og?shop=${encodeURIComponent(app.slug)}${item ? `&item=${encodeURIComponent(item.id)}` : ""}`;
  const text = item
    ? `${item.name} — ৳${item.price.toLocaleString("en-IN")} at ${app.title}. Order here:`
    : `Shop ${app.title} online — bKash or Cash on Delivery:`;

  const copy = async (value: string, kind: "link" | "buy") => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = value;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    setCopied(kind);
    setTimeout(() => setCopied(""), 1800);
  };

  const nativeShare = async () => {
    try {
      await navigator.share({ title: item?.name || app.title, text, url: link });
    } catch {
      /* cancelled */
    }
  };

  const isMobile = typeof navigator !== "undefined" && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  const channels: { label: string; icon: typeof Send; color: string; href: string; copyFirst?: boolean }[] = [
    {
      label: "WhatsApp",
      icon: MessageCircle,
      color: "#25D366",
      href: `https://wa.me/?text=${encodeURIComponent(`${text} ${link}`)}`,
    },
    {
      label: "Messenger",
      icon: Send,
      color: "#0084FF",
      // Phones open the Messenger share screen; on desktop we copy the link and open messenger.com to paste it.
      href: isMobile ? `fb-messenger://share/?link=${encodeURIComponent(link)}` : "https://www.messenger.com/",
      copyFirst: !isMobile,
    },
    {
      label: "Facebook",
      icon: Share2,
      color: "#1877F2",
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(link)}`,
    },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{item ? "Share this product" : "Share your shop"}</DialogTitle>
          <p className="text-[13px] text-slate-500">
            Paste it in Facebook comments, Messenger or WhatsApp — it shows a preview like this:
          </p>
        </DialogHeader>

        {/* Link preview, as Facebook/Messenger will show it */}
        <div className="mt-4 rounded-[20px] overflow-hidden border border-slate-900/[0.08] bg-white">
          <div className="relative aspect-[1200/630] bg-slate-900/[0.04]">
            {!imgLoaded && <div className="absolute inset-0 animate-pulse bg-slate-900/[0.05]" />}
            {open && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={preview}
                alt="Link preview"
                onLoad={() => setImgLoaded(true)}
                className={`w-full h-full object-cover transition-opacity ${imgLoaded ? "opacity-100" : "opacity-0"}`}
              />
            )}
          </div>
          <div className="px-3.5 py-2.5 bg-slate-900/[0.03]">
            <p className="text-[11px] uppercase tracking-wide text-slate-400 truncate">{origin.replace(/^https?:\/\//, "")}</p>
            <p className="text-[14px] font-semibold text-slate-900 truncate">
              {item ? `${item.name} — ৳${item.price.toLocaleString("en-IN")}` : app.title}
            </p>
          </div>
        </div>

        {/* Links */}
        <div className="mt-4 space-y-2.5">
          <div className="flex items-center gap-2 rounded-full bg-slate-900/[0.04] border border-slate-900/[0.08] p-1.5 pl-4">
            <Link2 className="w-4 h-4 text-slate-400 shrink-0" />
            <span className="flex-1 min-w-0 truncate text-[13px] font-medium text-slate-700">{link.replace(/^https?:\/\//, "")}</span>
            <button
              type="button"
              onClick={() => copy(link, "link")}
              className="pressable shrink-0 h-9 px-4 rounded-full royal-gradient text-white text-[13px] font-semibold inline-flex items-center gap-1.5"
            >
              {copied === "link" ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copied === "link" ? "Copied" : "Copy"}
            </button>
          </div>
          {item && (
            <button
              type="button"
              onClick={() => copy(buyLink, "buy")}
              className="pressable w-full flex items-center gap-3 rounded-[18px] border border-slate-900/[0.08] bg-white/70 px-4 py-3 text-left"
            >
              <span className="w-9 h-9 rounded-xl bg-brand-50 text-brand-700 flex items-center justify-center shrink-0">
                <ShoppingBag className="w-4 h-4" />
              </span>
              <span className="flex-1 min-w-0">
                <span className="block text-[13px] font-semibold text-slate-900">
                  {copied === "buy" ? "Checkout link copied!" : "Copy checkout link"}
                </span>
                <span className="block text-[12px] text-slate-500">Opens straight into ordering — best for DMs</span>
              </span>
              {copied === "buy" ? <Check className="w-4 h-4 text-brand-600" /> : <Copy className="w-4 h-4 text-slate-400" />}
            </button>
          )}
        </div>

        {/* Channels */}
        <div className="mt-4 grid grid-cols-4 gap-2">
          {channels.map(({ label, icon: Icon, color, href, copyFirst }) => (
            <a
              key={label}
              href={href}
              onClick={() => copyFirst && copy(link, "link")}
              target="_blank"
              rel="noopener noreferrer"
              className="pressable flex flex-col items-center gap-1.5 rounded-[18px] py-3 hover:bg-slate-900/[0.04]"
            >
              <span className="w-11 h-11 rounded-full flex items-center justify-center text-white" style={{ background: color }}>
                <Icon className="w-5 h-5" />
              </span>
              <span className="text-[12px] font-medium text-slate-700">{label}</span>
            </a>
          ))}
          <button
            type="button"
            onClick={() => (typeof navigator !== "undefined" && "share" in navigator ? nativeShare() : copy(link, "link"))}
            className="pressable flex flex-col items-center gap-1.5 rounded-[18px] py-3 hover:bg-slate-900/[0.04]"
          >
            <span className="w-11 h-11 rounded-full flex items-center justify-center bg-slate-900 text-white">
              <Share2 className="w-5 h-5" />
            </span>
            <span className="text-[12px] font-medium text-slate-700">More</span>
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
