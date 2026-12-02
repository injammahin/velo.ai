"use client";

import React, { useState } from "react";
import { ImagePlus, Palette, Store, Trash2 } from "lucide-react";
import { MiniAppConfig } from "@/types/miniapp";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { makeShopCover, makeShopLogo } from "@/lib/shop-art";
import { uploadImage } from "@/lib/upload-image";

type Patch = Partial<MiniAppConfig>;

/**
 * Everything about the shop's identity in one place:
 * logo, cover image, name, banner text, business type, location, contact & delivery.
 */
export default function ShopBrandingPanel({
  app,
  onSave,
}: {
  app: MiniAppConfig;
  onSave: (patch: Patch, message: string) => Promise<boolean>;
}) {
  const [title, setTitle] = useState(app.title);
  const [tagline, setTagline] = useState(app.tagline);
  const [category, setCategory] = useState(app.category);
  const [location, setLocation] = useState(app.location);
  const [whatsapp, setWhatsapp] = useState(app.whatsappNumber || "");
  const [bkash, setBkash] = useState(app.bkashNumber || "");
  const [deliveryNote, setDeliveryNote] = useState(app.deliveryNote || "");
  const [busy, setBusy] = useState<"" | "logo" | "cover" | "save">("");
  const [error, setError] = useState("");

  const cover = app.coverUrl || makeShopCover(title || app.title, app.template, app.themeColor);
  const logo = app.logoUrl || makeShopLogo(title || app.title, app.template, app.themeColor);

  const upload = (kind: "logo" | "cover") => async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setBusy(kind);
    setError("");
    try {
      const url = await uploadImage(file);
      await onSave(kind === "logo" ? { logoUrl: url } : { coverUrl: url }, kind === "logo" ? "Logo updated" : "Cover image updated");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setBusy("");
    }
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const digits = bkash.replace(/\D/g, "").replace(/^88/, "");
    if (!/^01[3-9]\d{8}$/.test(digits)) {
      setError("bKash number must be 11 digits, e.g. 01712345678.");
      return;
    }
    if (!title.trim()) {
      setError("Shop name can't be empty.");
      return;
    }
    setBusy("save");
    await onSave(
      {
        title: title.trim(),
        tagline: tagline.trim() || app.tagline,
        category: category.trim() || app.category,
        location: location.trim() || app.location,
        bkashNumber: digits,
        whatsappNumber: whatsapp.trim() ? `88${whatsapp.replace(/\D/g, "").replace(/^88/, "")}` : `88${digits}`,
        deliveryNote: deliveryNote.trim() || app.deliveryNote,
      },
      "Shop details saved & live!"
    );
    setBusy("");
  };

  const ImageButton = ({ kind, has }: { kind: "logo" | "cover"; has: boolean }) => (
    <div className="flex items-center gap-2">
      <label className="pressable cursor-pointer inline-flex items-center gap-2 h-9 px-3.5 rounded-full bg-white/90 border border-white text-slate-800 text-[12px] font-semibold">
        <ImagePlus className="w-4 h-4" />
        {busy === kind ? "Uploading…" : has ? "Change" : "Upload"}
        <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={upload(kind)} className="hidden" />
      </label>
      {has && (
        <button
          type="button"
          aria-label={`Remove ${kind}`}
          onClick={() => onSave(kind === "logo" ? { logoUrl: null } : { coverUrl: null }, "Using the designed default")}
          className="pressable w-9 h-9 rounded-full bg-white/90 border border-white text-rose-600 flex items-center justify-center"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      )}
    </div>
  );

  return (
    <form onSubmit={save} className="space-y-4">
      {/* Cover + logo */}
      <div className="soft-card rounded-[26px] overflow-hidden">
        <div className="relative h-40 sm:h-52">
          <img src={cover} alt="" className="absolute inset-0 w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/35 to-transparent" />
          <div className="absolute right-3 top-3">
            <ImageButton kind="cover" has={Boolean(app.coverUrl)} />
          </div>
          <span className="absolute left-4 bottom-3 text-[11px] font-medium text-white/90">
            Cover image · shown in your shop&apos;s banner
          </span>
        </div>
        <div className="px-4 sm:px-5 pb-4 flex flex-col sm:flex-row sm:items-end gap-3 -mt-9 relative">
          <img src={logo} alt="" className="w-20 h-20 rounded-full object-cover border-4 border-white bg-white shrink-0" />
          <div className="flex-1 min-w-0 sm:pb-1">
            <p className="font-semibold text-slate-900 text-[16px] truncate">{title || app.title}</p>
            <p className="text-[12px] text-slate-500">
              {app.logoUrl || app.coverUrl
                ? "Your own images"
                : "No images yet — we designed these from your shop name & colours"}
            </p>
          </div>
          <ImageButton kind="logo" has={Boolean(app.logoUrl)} />
        </div>
      </div>

      {/* Details */}
      <div className="soft-card rounded-[26px] p-4 sm:p-5 space-y-3.5">
        <h3 className="flex items-center gap-2 text-[15px] font-semibold text-slate-900">
          <Store className="w-4 h-4 text-brand-600" /> Shop details
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <label className="block">
            <span className="text-[12px] font-medium text-slate-600">Shop name</span>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={60} className="mt-1" />
          </label>
          <label className="block">
            <span className="text-[12px] font-medium text-slate-600">Business type</span>
            <Input value={category} onChange={(e) => setCategory(e.target.value)} maxLength={60} placeholder="e.g. Kids Clothing" className="mt-1" />
          </label>
        </div>
        <label className="block">
          <span className="text-[12px] font-medium text-slate-600">Banner text (headline in your shop)</span>
          <Textarea
            rows={2}
            value={tagline}
            onChange={(e) => setTagline(e.target.value)}
            maxLength={140}
            className="mt-1 min-h-[72px]"
          />
          <span className="block text-right text-[11px] text-slate-400 mt-1">{tagline.length}/140</span>
        </label>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <label className="block">
            <span className="text-[12px] font-medium text-slate-600">Location / area</span>
            <Input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="e.g. Dhanmondi, Dhaka" className="mt-1" />
          </label>
          <label className="block">
            <span className="text-[12px] font-medium text-slate-600">Delivery note</span>
            <Input value={deliveryNote} onChange={(e) => setDeliveryNote(e.target.value)} placeholder="Inside Dhaka 24–48h" className="mt-1" />
          </label>
          <label className="block">
            <span className="text-[12px] font-medium text-slate-600">bKash number</span>
            <Input inputMode="tel" value={bkash} onChange={(e) => setBkash(e.target.value)} placeholder="01XXXXXXXXX" className="mt-1" />
          </label>
          <label className="block">
            <span className="text-[12px] font-medium text-slate-600">WhatsApp number</span>
            <Input inputMode="tel" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} placeholder="01XXXXXXXXX" className="mt-1" />
          </label>
        </div>

        {error && <p className="text-[13px] text-rose-600">{error}</p>}

        <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
          <button
            type="submit"
            disabled={busy === "save"}
            className="pressable flex-1 h-12 rounded-full royal-gradient text-white font-semibold text-[15px] disabled:opacity-60"
          >
            {busy === "save" ? "Saving…" : "Save shop details"}
          </button>
          <a
            href={`/m/${app.slug}?design=1`}
            className="pressable h-12 px-5 rounded-full bg-brand-50 border border-brand-100 text-brand-700 font-semibold text-[14px] inline-flex items-center justify-center gap-2"
          >
            <Palette className="w-4 h-4" /> Template & colours
          </a>
        </div>
      </div>
    </form>
  );
}
