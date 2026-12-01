"use client";

import React, { useState } from "react";
import { ArrowRight, Palette, Truck, Users } from "lucide-react";
import { MiniAppConfig } from "@/types/miniapp";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";

const SWATCHES = ["#235347", "#0E8C99", "#2563EB", "#7C3AED", "#DB2777", "#EA580C", "#0F172A"];
const ACCENTS = ["#F59E0B", "#F97316", "#EF4444", "#10B981", "#06B6D4", "#A855F7"];

/**
 * Forced first-visit setup for a freshly generated shop. Only shown to the owner
 * while `setupCompleted` is false; it cannot be dismissed until saved.
 */
export default function ShopSetupSheet({
  app,
  onDone,
}: {
  app: MiniAppConfig;
  onDone: (updated: Partial<MiniAppConfig>) => void;
}) {
  const [themeColor, setThemeColor] = useState(app.themeColor || app.primaryColor || SWATCHES[0]);
  const [accentColor, setAccentColor] = useState(app.accentColor || ACCENTS[0]);
  const [inside, setInside] = useState(String(app.deliveryFeeInsideDhaka ?? 70));
  const [outside, setOutside] = useState(String(app.deliveryFeeOutsideDhaka ?? 130));
  const [groupBuy, setGroupBuy] = useState(app.groupBuyEnabled ?? true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    const patch = {
      themeColor,
      accentColor,
      deliveryFeeInsideDhaka: Math.max(0, parseInt(inside, 10) || 0),
      deliveryFeeOutsideDhaka: Math.max(0, parseInt(outside, 10) || 0),
      groupBuyEnabled: groupBuy,
      setupCompleted: true,
    };
    try {
      const res = await fetch(`/api/apps/${encodeURIComponent(app.slug)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || data.message || "Could not save. Please try again.");
        return;
      }
      onDone(data.app || patch);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const Swatch = ({
    color,
    active,
    onClick,
  }: {
    color: string;
    active: boolean;
    onClick: () => void;
  }) => (
    <button
      type="button"
      aria-label={color}
      onClick={onClick}
      className={`pressable w-9 h-9 rounded-full outline outline-2 outline-offset-2 ${
        active ? "outline-slate-900" : "outline-transparent"
      }`}
      style={{ background: color }}
    />
  );

  return (
    <Dialog open onOpenChange={() => {}}>
      <DialogContent
        hideClose
        onEscapeKeyDown={(e) => e.preventDefault()}
        onPointerDownOutside={(e) => e.preventDefault()}
        onInteractOutside={(e) => e.preventDefault()}
      >
        <form onSubmit={save} className="space-y-5">
          <div>
            <span className="inline-flex items-center rounded-full bg-brand-50 border border-brand-100 text-brand-700 text-[11px] font-semibold px-2.5 py-0.5">
              Step 2 of 2 · Finish setup
            </span>
            <DialogTitle className="mt-2 text-[20px]">Set up {app.title}</DialogTitle>
            <p className="text-[13px] text-slate-500 mt-1">
              Your shop is live. Confirm these once so customers see the right look and delivery
              charges.
            </p>
          </div>

          <section className="soft-card rounded-[22px] p-4 space-y-3">
            <h3 className="flex items-center gap-2 text-[14px] font-semibold text-slate-900">
              <Palette className="w-4 h-4 text-brand-600" /> Brand colours
            </h3>
            <div>
              <p className="text-[12px] text-slate-500 mb-2">Theme colour</p>
              <div className="flex flex-wrap gap-2.5">
                {SWATCHES.map((c) => (
                  <Swatch key={c} color={c} active={themeColor === c} onClick={() => setThemeColor(c)} />
                ))}
              </div>
            </div>
            <div>
              <p className="text-[12px] text-slate-500 mb-2">Accent colour</p>
              <div className="flex flex-wrap gap-2.5">
                {ACCENTS.map((c) => (
                  <Swatch key={c} color={c} active={accentColor === c} onClick={() => setAccentColor(c)} />
                ))}
              </div>
            </div>
          </section>

          <section className="soft-card rounded-[22px] p-4 space-y-3">
            <h3 className="flex items-center gap-2 text-[14px] font-semibold text-slate-900">
              <Truck className="w-4 h-4 text-brand-600" /> Delivery fee (৳)
            </h3>
            <div className="grid grid-cols-2 gap-2.5">
              <label className="block">
                <span className="text-[12px] text-slate-500">Inside Dhaka</span>
                <Input
                  required
                  inputMode="numeric"
                  value={inside}
                  onChange={(e) => setInside(e.target.value.replace(/\D/g, ""))}
                  className="mt-1"
                />
              </label>
              <label className="block">
                <span className="text-[12px] text-slate-500">Outside Dhaka</span>
                <Input
                  required
                  inputMode="numeric"
                  value={outside}
                  onChange={(e) => setOutside(e.target.value.replace(/\D/g, ""))}
                  className="mt-1"
                />
              </label>
            </div>
          </section>

          <section className="soft-card rounded-[22px] p-4 flex items-center justify-between gap-3">
            <div>
              <h3 className="flex items-center gap-2 text-[14px] font-semibold text-slate-900">
                <Users className="w-4 h-4 text-brand-600" /> Squad group-buy
              </h3>
              <p className="text-[12px] text-slate-500 mt-0.5">
                Let customers team up for a lower price
              </p>
            </div>
            <Switch checked={groupBuy} onCheckedChange={setGroupBuy} />
          </section>

          {error && (
            <p className="rounded-2xl bg-rose-500/10 border border-rose-600/15 px-4 py-3 text-[13px] text-rose-700">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="pressable w-full h-[54px] rounded-full royal-gradient text-white font-semibold text-[15px] flex items-center justify-between pl-6 pr-1.5 disabled:opacity-60"
          >
            {saving ? "Saving..." : "Save & open my shop"}
            <span className="w-[42px] h-[42px] rounded-full bg-white/20 flex items-center justify-center">
              <ArrowRight className="w-5 h-5" />
            </span>
          </button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
