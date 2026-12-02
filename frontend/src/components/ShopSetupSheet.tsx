"use client";

import React, { useState } from "react";
import { ArrowLeft, ArrowRight, Check, LayoutTemplate, Palette, Truck, Users, Wallet, X } from "lucide-react";
import { MiniAppConfig } from "@/types/miniapp";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import TemplatePreview from "@/components/TemplatePreview";
import { DEFAULT_TEMPLATE_ID, STORE_TEMPLATES, getTemplate } from "@/lib/store-templates";

const SWATCHES = [
  "#235347", "#1B7F3B", "#0E8C99", "#0E7490", "#1E3A8A", "#7C3AED",
  "#9B2C4B", "#E11D48", "#EA580C", "#D9734E", "#B07A5B", "#6B4226",
  "#5B6B2F", "#D4A857", "#EAB308", "#22D3EE", "#111111", "#F4F4F5",
];

type Step = "payment" | "template" | "colors" | "delivery";
const STEPS: { id: Step; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "template", label: "Template", icon: LayoutTemplate },
  { id: "payment", label: "bKash", icon: Wallet },
  { id: "colors", label: "Colours", icon: Palette },
  { id: "delivery", label: "Delivery", icon: Truck },
];

export interface SavedDesign {
  template?: string;
  themeColor?: string;
}

/**
 * Store design & setup.
 * - mode "setup": forced after the AI creates a shop (cannot be dismissed), step by step.
 * - mode "edit": opened from the owner's "Design" button, any tab, can be cancelled.
 * Changes preview live on the store behind the sheet via `onPreview`.
 */
export default function ShopSetupSheet({
  app,
  mode = "setup",
  onDone,
  onPreview,
  onCancel,
}: {
  app: MiniAppConfig;
  mode?: "setup" | "edit";
  onDone: (saved: SavedDesign) => void;
  onPreview?: (next: SavedDesign) => void;
  onCancel?: () => void;
}) {
  const isSetup = mode === "setup";
  const [step, setStep] = useState<Step>("template");
  // A placeholder number from the AI step doesn't count as set.
  const isPlaceholder = (v?: string) => !v || /^(88)?0?1700000000$/.test(v.replace(/\D/g, ""));
  const initialBkash = isPlaceholder(app.bkashNumber) ? "" : app.bkashNumber;
  const [bkash, setBkash] = useState(initialBkash);
  const [bkashConfirm, setBkashConfirm] = useState(initialBkash);
  const [whatsapp, setWhatsapp] = useState(isPlaceholder(app.whatsappNumber) ? "" : app.whatsappNumber);
  const [templateId, setTemplateId] = useState(app.template || DEFAULT_TEMPLATE_ID);
  const [themeColor, setThemeColor] = useState(
    app.themeColor || getTemplate(app.template).colors.accent
  );
  const [inside, setInside] = useState(String(app.deliveryFeeInsideDhaka ?? 70));
  const [outside, setOutside] = useState(String(app.deliveryFeeOutsideDhaka ?? 130));
  const [groupBuy, setGroupBuy] = useState(app.groupBuyEnabled ?? true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const pickTemplate = (id: string) => {
    const accent = getTemplate(id).colors.accent;
    setTemplateId(id);
    setThemeColor(accent); // each template comes with its own colour; owner can change it next
    onPreview?.({ template: id, themeColor: accent });
  };
  const pickColor = (c: string) => {
    setThemeColor(c);
    onPreview?.({ template: templateId, themeColor: c });
  };

  const stepIndex = STEPS.findIndex((s) => s.id === step);

  const normBd = (v: string) => v.replace(/\D/g, "").replace(/^88/, "");
  const bkashDigits = normBd(bkash);
  const bkashValid = /^01[3-9]\d{8}$/.test(bkashDigits);
  const bkashMatches = bkashValid && bkashDigits === normBd(bkashConfirm);
  const paymentError = !bkash
    ? "Enter the bKash number where customers should send money."
    : !bkashValid
    ? "bKash number must be 11 digits, e.g. 01712345678."
    : !bkashMatches
    ? "The two numbers don't match. Please check again."
    : "";

  const save = async () => {
    setSaving(true);
    setError("");
    if (paymentError) {
      setStep("payment");
      setError(paymentError);
      return;
    }
    const waDigits = normBd(whatsapp) || bkashDigits;
    const patch = {
      bkashNumber: bkashDigits,
      whatsappNumber: `88${waDigits}`,
      template: templateId,
      themeColor,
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
      onDone({ template: templateId, themeColor });
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const next = () => {
    if (step === "payment" && paymentError) {
      setError(paymentError);
      return;
    }
    setError("");
    if (stepIndex < STEPS.length - 1) setStep(STEPS[stepIndex + 1].id);
    else save();
  };

  const selected = getTemplate(templateId);

  return (
    <Dialog open onOpenChange={(o) => !o && !isSetup && onCancel?.()}>
      <DialogContent
        hideClose
        className="sm:max-w-3xl !p-0 overflow-hidden flex flex-col max-h-[92dvh] sm:max-h-[90vh]"
        onEscapeKeyDown={(e) => isSetup && e.preventDefault()}
        onPointerDownOutside={(e) => isSetup && e.preventDefault()}
        onInteractOutside={(e) => isSetup && e.preventDefault()}
      >
        {/* Header */}
        <div className="px-5 sm:px-7 pt-7 sm:pt-6 pb-4 hairline-b">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <span className="inline-flex items-center rounded-full bg-brand-50 border border-brand-100 text-brand-700 text-[11px] font-semibold px-2.5 py-0.5">
                {isSetup ? `Step ${stepIndex + 1} of ${STEPS.length} · Your shop is live` : "Store design"}
              </span>
              <DialogTitle className="mt-2 text-[20px] t-heading">
                {step === "payment" && "Where should customers pay you?"}
                {step === "template" && "Choose your store style"}
                {step === "colors" && "Pick your brand colour"}
                {step === "delivery" && "Delivery & squad deals"}
              </DialogTitle>
              <p className="text-[13px] text-slate-500 mt-0.5">
                {step === "payment" && "Customers send money straight to your bKash. Velo never holds your money."}
                {step === "template" && "20 premium designs. You can change it anytime."}
                {step === "colors" && "We pre-filled the template's colour — make it yours."}
                {step === "delivery" && "Customers see these at checkout."}
              </p>
            </div>
            {!isSetup && (
              <button
                type="button"
                aria-label="Close"
                onClick={onCancel}
                className="pressable shrink-0 w-9 h-9 rounded-full bg-slate-900/[0.06] flex items-center justify-center text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Step tabs */}
          <div className="mt-4 grid grid-cols-4 gap-1 p-1 rounded-full bg-slate-900/[0.05]">
            {STEPS.map((s, i) => {
              const Icon = s.icon;
              const active = s.id === step;
              const reachable = !isSetup || i <= stepIndex;
              return (
                <button
                  key={s.id}
                  type="button"
                  disabled={!reachable}
                  onClick={() => setStep(s.id)}
                  className={`pressable h-9 rounded-full text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-40 ${
                    active ? "royal-gradient text-white" : "text-slate-600"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {s.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain px-5 sm:px-7 py-5">
          {step === "payment" && (
            <div className="space-y-4 max-w-md mx-auto">
              <div className="soft-card rounded-[24px] p-4 space-y-3">
                <div className="flex items-center gap-2.5">
                  <span className="w-10 h-10 rounded-2xl bg-pink-500/[0.08] flex items-center justify-center">
                    <img src="/bkash-bird.png" alt="" className="w-6 h-6 object-contain" />
                  </span>
                  <div>
                    <p className="text-[14px] font-semibold text-slate-900">
                      <span className="text-bkash-600">b</span>Kash number
                    </p>
                    <p className="text-[12px] text-slate-500">Personal or merchant number</p>
                  </div>
                </div>
                <label className="block">
                  <span className="text-[12px] text-slate-500">bKash number</span>
                  <Input
                    inputMode="tel"
                    autoComplete="tel"
                    placeholder="01XXXXXXXXX"
                    value={bkash}
                    onChange={(e) => {
                      setBkash(e.target.value);
                      setError("");
                    }}
                    className="mt-1 text-[16px] tracking-wide font-medium"
                  />
                </label>
                <label className="block">
                  <span className="text-[12px] text-slate-500">Confirm bKash number</span>
                  <div className="relative">
                    <Input
                      inputMode="tel"
                      autoComplete="off"
                      placeholder="Type it once more"
                      value={bkashConfirm}
                      onChange={(e) => {
                        setBkashConfirm(e.target.value);
                        setError("");
                      }}
                      onPaste={(e) => e.preventDefault()}
                      className={`mt-1 pr-11 text-[16px] tracking-wide font-medium ${
                        bkashConfirm && !bkashMatches ? "border-rose-400" : ""
                      }`}
                    />
                    {bkashMatches && (
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 mt-0.5 w-6 h-6 rounded-full royal-gradient text-white flex items-center justify-center">
                        <Check className="w-3.5 h-3.5" />
                      </span>
                    )}
                  </div>
                  {bkashConfirm && bkashValid && !bkashMatches && (
                    <span className="block mt-1 text-[12px] text-rose-600">Numbers don&apos;t match</span>
                  )}
                </label>
              </div>
              <label className="soft-card rounded-[24px] p-4 block">
                <span className="text-[13px] font-semibold text-slate-900">WhatsApp number (optional)</span>
                <span className="block text-[12px] text-slate-500">
                  Customers send order receipts here. Leave empty to use your bKash number.
                </span>
                <Input
                  inputMode="tel"
                  placeholder="01XXXXXXXXX"
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  className="mt-2 text-[16px]"
                />
              </label>
            </div>
          )}

          {step === "template" && (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
              {STORE_TEMPLATES.map((t) => {
                const active = t.id === templateId;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => pickTemplate(t.id)}
                    className={`pressable text-left rounded-[22px] p-1.5 border-2 transition-colors ${
                      active ? "border-brand-600 bg-brand-50" : "border-transparent hover:bg-slate-900/[0.03]"
                    }`}
                  >
                    <div className="relative">
                      <TemplatePreview t={t} title={app.title.split(" ").slice(0, 2).join(" ")} />
                      {active && (
                        <span className="absolute top-2 right-2 w-6 h-6 rounded-full royal-gradient text-white flex items-center justify-center">
                          <Check className="w-3.5 h-3.5" />
                        </span>
                      )}
                    </div>
                    <div className="px-1.5 pt-2 pb-1">
                      <p className="text-[13px] font-semibold text-slate-900 flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: t.colors.accent }} />
                        {t.name}
                      </p>
                      <p className="text-[11px] text-slate-500 leading-snug mt-0.5">{t.bestFor}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {step === "colors" && (
            <div className="grid sm:grid-cols-[180px_1fr] gap-6 items-start">
              <div className="mx-auto w-[150px] sm:w-full">
                <TemplatePreview t={selected} accent={themeColor} title={app.title.split(" ").slice(0, 2).join(" ")} />
                <p className="text-center text-[12px] text-slate-500 mt-2">{selected.name}</p>
              </div>
              <div className="space-y-5">
                <div>
                  <p className="text-[13px] font-semibold text-slate-900 mb-2.5">Brand colour</p>
                  <div className="grid grid-cols-6 sm:grid-cols-9 gap-2.5">
                    {SWATCHES.map((c) => (
                      <button
                        key={c}
                        type="button"
                        aria-label={c}
                        onClick={() => pickColor(c)}
                        className={`pressable aspect-square rounded-full border border-slate-900/10 outline outline-2 outline-offset-2 ${
                          themeColor.toLowerCase() === c.toLowerCase() ? "outline-slate-900" : "outline-transparent"
                        }`}
                        style={{ background: c }}
                      />
                    ))}
                  </div>
                </div>
                <label className="soft-card rounded-[20px] p-3 flex items-center gap-3 cursor-pointer">
                  <input
                    type="color"
                    value={themeColor}
                    onChange={(e) => pickColor(e.target.value)}
                    className="w-11 h-11 rounded-full border-0 bg-transparent cursor-pointer p-0"
                  />
                  <span className="flex-1">
                    <span className="block text-[13px] font-semibold text-slate-900">Custom colour</span>
                    <span className="block text-[12px] text-slate-500 font-mono uppercase">{themeColor}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => pickColor(selected.colors.accent)}
                    className="text-[12px] font-semibold text-brand-700"
                  >
                    Reset
                  </button>
                </label>
              </div>
            </div>
          )}

          {step === "delivery" && (
            <div className="space-y-4 max-w-xl">
              <section className="soft-card rounded-[22px] p-4 space-y-3">
                <h3 className="flex items-center gap-2 text-[14px] font-semibold text-slate-900">
                  <Truck className="w-4 h-4 text-brand-600" /> Delivery fee (৳)
                </h3>
                <div className="grid grid-cols-2 gap-2.5">
                  <label className="block">
                    <span className="text-[12px] text-slate-500">Inside Dhaka</span>
                    <Input
                      inputMode="numeric"
                      value={inside}
                      onChange={(e) => setInside(e.target.value.replace(/\D/g, ""))}
                      className="mt-1"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[12px] text-slate-500">Outside Dhaka</span>
                    <Input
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
                  <p className="text-[12px] text-slate-500 mt-0.5">Let customers team up for a lower price</p>
                </div>
                <Switch checked={groupBuy} onCheckedChange={setGroupBuy} />
              </section>
            </div>
          )}

          {error && (
            <p className="mt-4 rounded-2xl bg-rose-500/10 border border-rose-600/15 px-4 py-3 text-[13px] text-rose-700">
              {error}
            </p>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 sm:px-7 py-4 hairline-t flex items-center gap-2.5 pb-safe">
          {isSetup && stepIndex > 0 && (
            <button
              type="button"
              onClick={() => setStep(STEPS[stepIndex - 1].id)}
              className="pressable w-12 h-12 rounded-full bg-slate-900/[0.06] flex items-center justify-center text-slate-700 shrink-0"
              aria-label="Back"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          )}
          <button
            type="button"
            disabled={saving}
            onClick={isSetup ? next : save}
            className="pressable flex-1 h-12 rounded-full royal-gradient text-white font-semibold text-[15px] flex items-center justify-between pl-6 pr-1.5 disabled:opacity-60"
          >
            {saving
              ? "Saving..."
              : !isSetup
              ? "Save changes"
              : stepIndex < STEPS.length - 1
              ? `Next: ${STEPS[stepIndex + 1].label}`
              : "Finish & open my shop"}
            <span className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center">
              {isSetup && stepIndex === STEPS.length - 1 ? <Check className="w-5 h-5" /> : <ArrowRight className="w-5 h-5" />}
            </span>
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
