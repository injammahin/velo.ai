"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  CheckCircle2,
  ExternalLink,
  FileText,
  ImageOff,
  ImagePlus,
  Mic,
  MicOff,
  RotateCcw,
  Sparkles,
  Trash2,
  Wand2,
  X,
} from "lucide-react";
import { CatalogItem, MiniAppConfig, ShopCategory } from "@/types/miniapp";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { prepareImage, PreparedImage } from "@/lib/importer/client";
import { ExtractResponse, ImportDraft, ImportSource, IMPORT_LIMITS } from "@/lib/importer/types";
import { uploadImage } from "@/lib/upload-image";
import { useVoiceInput } from "@/lib/use-voice-input";
import { getCategories } from "@/components/dashboard/CategoryManager";

type Stage = "add" | "reading" | "review" | "publishing" | "done";

const READING_STEPS = ["Looking at your photos…", "Reading names & prices…", "Sorting into categories…", "Almost done…"];

/**
 * AI product importer: photos / screenshots / pasted text / voice
 *   → AI extraction → review & edit → publish to the live shop.
 */
export default function ProductImporter({
  app,
  open,
  onOpenChange,
  onPublish,
}: {
  app: MiniAppConfig;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onPublish: (patch: { items: CatalogItem[]; categories: ShopCategory[] }, message: string) => Promise<boolean>;
}) {
  const [stage, setStage] = useState<Stage>("add");
  const [images, setImages] = useState<PreparedImage[]>([]);
  const [text, setText] = useState("");
  const [preparing, setPreparing] = useState(0);
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState("");
  const [drafts, setDrafts] = useState<ImportDraft[]>([]);
  const [suggested, setSuggested] = useState<string[]>([]);
  const [readingStep, setReadingStep] = useState(0);
  const [publishedCount, setPublishedCount] = useState(0);
  const fileRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);

  const voice = useVoiceInput((t) => setText((prev) => (prev ? `${prev}\n${t}` : t)));
  const existingCategories = useMemo(() => getCategories(app).map((c) => c.name), [app]);

  // Reset when the sheet is closed
  useEffect(() => {
    if (!open) {
      const t = setTimeout(() => {
        images.forEach((i) => URL.revokeObjectURL(i.previewUrl));
        setStage("add");
        setImages([]);
        setText("");
        setDrafts([]);
        setError("");
      }, 300);
      return () => clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Friendly progress text while the AI reads
  useEffect(() => {
    if (stage !== "reading") return;
    setReadingStep(0);
    const t = setInterval(() => setReadingStep((n) => Math.min(n + 1, READING_STEPS.length - 1)), 2600);
    return () => clearInterval(t);
  }, [stage]);

  /* ------------------------------ inputs ------------------------------ */

  const addFiles = useCallback(
    async (files: File[]) => {
      const photos = files.filter((f) => /^image\//.test(f.type));
      if (photos.length === 0) return;
      const room = IMPORT_LIMITS.maxImages - images.length;
      if (room <= 0) {
        setError(`You can add up to ${IMPORT_LIMITS.maxImages} photos at a time.`);
        return;
      }
      setError("");
      const batch = photos.slice(0, room);
      setPreparing((n) => n + batch.length);
      for (const f of batch) {
        try {
          const prepared = await prepareImage(f);
          setImages((prev) => [...prev, prepared]);
        } catch {
          setError(`Couldn't read “${f.name}”. Try a JPG or PNG.`);
        } finally {
          setPreparing((n) => n - 1);
        }
      }
      if (photos.length > room) setError(`Only the first ${IMPORT_LIMITS.maxImages} photos were added.`);
    },
    [images.length]
  );

  // Paste screenshots straight from the clipboard (Ctrl+V)
  useEffect(() => {
    if (!open || stage !== "add") return;
    const onPaste = (e: ClipboardEvent) => {
      const files = Array.from(e.clipboardData?.files || []);
      if (files.length) {
        e.preventDefault();
        addFiles(files);
      }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [open, stage, addFiles]);

  const removeImage = (id: string) =>
    setImages((prev) => {
      const img = prev.find((i) => i.id === id);
      if (img) URL.revokeObjectURL(img.previewUrl);
      return prev.filter((i) => i.id !== id);
    });

  /* ------------------------------ extract ----------------------------- */

  const readWithAI = async () => {
    if (images.length === 0 && !text.trim()) {
      setError("Add some photos or paste some text first.");
      return;
    }
    setError("");
    setStage("reading");
    const sources: ImportSource[] = [
      ...images.map((i) => ({ kind: "image" as const, id: i.id, mimeType: i.mimeType, data: i.base64, name: i.name })),
      ...(text.trim() ? [{ kind: "text" as const, id: "text-1", text: text.trim(), origin: "paste" as const }] : []),
    ];
    try {
      const res = await fetch("/api/import/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sources,
          shop: { title: app.title, category: app.category, existingCategories },
        }),
      });
      const data = (await res.json().catch(() => ({}))) as ExtractResponse & { error?: string };
      if (!res.ok) throw new Error(data.error || "The AI couldn't read these. Please try again.");
      if (!data.items?.length) {
        setStage("add");
        setError("We couldn't find any products. Try clearer photos, or add the names and prices as text.");
        return;
      }
      setSuggested(data.suggestedCategories || []);
      setDrafts(
        data.items.map((it, i) => ({
          ...it,
          key: `d-${i}-${Date.now()}`,
          include: true,
        }))
      );
      setStage("review");
    } catch (err) {
      setStage("add");
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    }
  };

  /* ------------------------------ review ------------------------------ */

  const update = (key: string, patch: Partial<ImportDraft>) =>
    setDrafts((prev) => prev.map((d) => (d.key === key ? { ...d, ...patch } : d)));

  const included = drafts.filter((d) => d.include);
  const problems = included.filter((d) => !d.name.trim() || !d.price || d.price <= 0);
  const categoryOptions = useMemo(
    () =>
      Array.from(
        new Set([...existingCategories, ...suggested, ...drafts.map((d) => d.category)].map((c) => c.trim()).filter(Boolean))
      ),
    [existingCategories, suggested, drafts]
  );

  const cycleImage = (d: ImportDraft) => {
    if (images.length === 0) return;
    const next = d.imageIndex + 1 >= images.length ? -1 : d.imageIndex + 1;
    update(d.key, { imageIndex: next });
  };

  /* ------------------------------ publish ----------------------------- */

  const publish = async () => {
    if (included.length === 0) return;
    if (problems.length) {
      setError(`${problems.length} product${problems.length > 1 ? "s need" : " needs"} a name and price.`);
      return;
    }
    setError("");
    setStage("publishing");
    try {
      // Upload only the photos actually used, in parallel.
      const usedIdx = Array.from(new Set(included.map((d) => d.imageIndex).filter((i) => i >= 0)));
      const urls = new Map<number, string>();
      await Promise.all(
        usedIdx.map(async (idx) => {
          urls.set(idx, await uploadImage(images[idx].file));
        })
      );

      const stamp = Date.now();
      const newItems: CatalogItem[] = included.map((d, i) => {
        const price = Math.round(Number(d.price));
        const gp = d.groupPrice && d.groupPrice < price ? Math.round(d.groupPrice) : Math.round(price * 0.9);
        const url = d.imageIndex >= 0 ? urls.get(d.imageIndex) : undefined;
        return {
          id: `item-${stamp}-${i}`,
          name: d.name.trim(),
          description: d.description.trim() || d.name.trim(),
          price,
          groupPrice: Math.max(1, gp),
          minGroupSize: 2,
          badge: d.badge.trim() || undefined,
          imageUrl: url,
          images: url ? [url] : undefined,
          inStock: true,
          collection: d.category.trim() || undefined,
        };
      });

      // Add any new categories (keep existing ones & their photos).
      const current = getCategories(app);
      const names = new Set(current.map((c) => c.name.toLowerCase()));
      const added = newItems
        .map((i) => i.collection)
        .filter((c): c is string => Boolean(c) && !names.has(c!.toLowerCase()) && (names.add(c!.toLowerCase()), true))
        .map((name) => ({ name, imageUrl: null }));

      const ok = await onPublish(
        { items: [...newItems, ...app.items], categories: [...current, ...added] },
        `${newItems.length} product${newItems.length > 1 ? "s" : ""} published!`
      );
      if (!ok) throw new Error("Couldn't save. Please try again.");
      setPublishedCount(newItems.length);
      setStage("done");
    } catch (err) {
      setStage("review");
      setError(err instanceof Error ? err.message : "Upload failed. Please try again.");
    }
  };

  /* -------------------------------- UI -------------------------------- */

  const busyAdd = preparing > 0;

  return (
    <Dialog open={open} onOpenChange={(o) => stage !== "publishing" && stage !== "reading" && onOpenChange(o)}>
      <DialogContent hideClose className="sm:max-w-4xl !p-0 overflow-hidden flex flex-col max-h-[94dvh] sm:max-h-[90vh]">
        {/* Header */}
        <div className="px-5 sm:px-7 pt-7 sm:pt-6 pb-4 hairline-b flex items-start justify-between gap-3">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 border border-brand-100 text-brand-700 text-[11px] font-semibold px-2.5 py-0.5">
              <Sparkles className="w-3 h-3" /> AI Importer
            </span>
            <DialogTitle className="mt-2 text-[20px] sm:text-[22px]">
              {stage === "add" && "Add products in seconds"}
              {stage === "reading" && "Reading your products…"}
              {stage === "review" && `Found ${drafts.length} product${drafts.length === 1 ? "" : "s"}`}
              {stage === "publishing" && "Publishing to your shop…"}
              {stage === "done" && "Your products are live!"}
            </DialogTitle>
            <p className="text-[13px] text-slate-500 mt-0.5">
              {stage === "add" && "Drop product photos, Facebook post screenshots or price lists — or just paste or say the details."}
              {stage === "reading" && "Velo AI is finding names, prices and categories."}
              {stage === "review" && "Check each product, fix anything highlighted, then publish."}
              {stage === "publishing" && "Uploading photos and saving products."}
              {stage === "done" && "Customers can order them right now."}
            </p>
          </div>
          {stage !== "reading" && stage !== "publishing" && (
            <button
              type="button"
              aria-label="Close"
              onClick={() => onOpenChange(false)}
              className="pressable shrink-0 w-9 h-9 rounded-full bg-slate-900/[0.06] flex items-center justify-center text-slate-600"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain px-5 sm:px-7 py-5">
          {stage === "add" && (
            <div className="space-y-4">
              {/* Drop zone */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOver(false);
                  addFiles(Array.from(e.dataTransfer.files));
                }}
                className={`rounded-[26px] border-2 border-dashed transition-colors ${
                  dragOver ? "border-brand-600 bg-brand-50" : "border-slate-900/[0.12] bg-white/50"
                }`}
              >
                {images.length === 0 && !busyAdd ? (
                  <div className="px-6 py-10 text-center">
                    <div className="mx-auto w-14 h-14 rounded-2xl royal-gradient text-white flex items-center justify-center">
                      <ImagePlus className="w-6 h-6" />
                    </div>
                    <p className="mt-4 text-[16px] font-semibold text-slate-900">Drop photos or screenshots here</p>
                    <p className="text-[13px] text-slate-500 mt-1">
                      Product photos · Facebook / Instagram posts · price lists · handwritten notes
                    </p>
                    <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => fileRef.current?.click()}
                        className="pressable h-11 px-5 rounded-full royal-gradient text-white text-[14px] font-semibold inline-flex items-center gap-2"
                      >
                        <ImagePlus className="w-4 h-4" /> Choose photos
                      </button>
                      <button
                        type="button"
                        onClick={() => cameraRef.current?.click()}
                        className="pressable sm:hidden h-11 px-5 rounded-full bg-white border border-slate-900/10 text-slate-800 text-[14px] font-semibold inline-flex items-center gap-2"
                      >
                        <Camera className="w-4 h-4" /> Take photo
                      </button>
                    </div>
                    <p className="hidden sm:block text-[12px] text-slate-400 mt-3">Tip: you can also paste a screenshot with Ctrl+V</p>
                  </div>
                ) : (
                  <div className="p-3 sm:p-4">
                    <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
                      {images.map((img, i) => (
                        <div key={img.id} className="relative aspect-square rounded-[18px] overflow-hidden bg-slate-900/[0.05] group">
                          <img src={img.previewUrl} alt="" className="w-full h-full object-cover" />
                          <span className="absolute left-1.5 top-1.5 min-w-[22px] h-[22px] px-1 rounded-full bg-black/45 text-white text-[11px] font-semibold flex items-center justify-center">
                            {i + 1}
                          </span>
                          <button
                            type="button"
                            aria-label="Remove photo"
                            onClick={() => removeImage(img.id)}
                            className="absolute right-1.5 top-1.5 w-7 h-7 rounded-full bg-white/90 text-slate-700 flex items-center justify-center"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                      {Array.from({ length: preparing }).map((_, i) => (
                        <div key={`p-${i}`} className="aspect-square rounded-[18px] bg-slate-900/[0.05] animate-pulse" />
                      ))}
                      {images.length + preparing < IMPORT_LIMITS.maxImages && (
                        <button
                          type="button"
                          onClick={() => fileRef.current?.click()}
                          className="pressable aspect-square rounded-[18px] border-2 border-dashed border-slate-900/[0.12] text-slate-500 hover:text-brand-700 hover:border-brand-600 flex flex-col items-center justify-center gap-1 text-[12px] font-medium"
                        >
                          <ImagePlus className="w-5 h-5" /> Add
                        </button>
                      )}
                    </div>
                    <p className="text-[12px] text-slate-400 mt-2.5">
                      {images.length}/{IMPORT_LIMITS.maxImages} photos · each one can contain one or many products
                    </p>
                  </div>
                )}
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    addFiles(Array.from(e.target.files || []));
                    e.target.value = "";
                  }}
                />
                <input
                  ref={cameraRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="hidden"
                  onChange={(e) => {
                    addFiles(Array.from(e.target.files || []));
                    e.target.value = "";
                  }}
                />
              </div>

              {/* Text + voice */}
              <div className="soft-card rounded-[24px] p-1.5">
                <div className="flex items-center gap-2 px-3 pt-2 text-[13px] font-semibold text-slate-900">
                  <FileText className="w-4 h-4 text-brand-600" /> Text or voice (optional)
                </div>
                <textarea
                  value={text}
                  onChange={(e) => setText(e.target.value.slice(0, IMPORT_LIMITS.maxTextChars))}
                  rows={4}
                  placeholder={"Paste a caption, price list or WhatsApp message…\ne.g. Red Katan Saree 2500tk, Kids Panjabi 950/-, Cotton Kurti ৳1200"}
                  className="w-full resize-none bg-transparent px-3 py-2 text-[16px] sm:text-[14px] text-slate-900 placeholder:text-slate-400 outline-none !border-0 !shadow-none"
                />
                <div className="flex items-center justify-between gap-2 px-2 pb-1.5">
                  <span className="text-[11px] text-slate-400">{text.length}/{IMPORT_LIMITS.maxTextChars}</span>
                  <button
                    type="button"
                    onClick={voice.toggle}
                    className={`pressable h-9 px-3.5 rounded-full text-[13px] font-semibold inline-flex items-center gap-2 ${
                      voice.status === "listening"
                        ? "royal-gradient text-white"
                        : "bg-slate-900/[0.05] text-slate-700 hover:bg-slate-900/10"
                    }`}
                  >
                    {voice.status === "transcribing" ? (
                      <span className="w-3.5 h-3.5 border-2 border-current/30 border-t-current rounded-full animate-spin" />
                    ) : voice.status === "listening" ? (
                      <MicOff className="w-4 h-4" />
                    ) : (
                      <Mic className="w-4 h-4" />
                    )}
                    {voice.status === "listening" ? "Tap to stop" : voice.status === "transcribing" ? "Writing…" : "Say it"}
                  </button>
                </div>
                {voice.error && <p className="px-3 pb-2 text-[12px] text-rose-600">{voice.error}</p>}
              </div>
            </div>
          )}

          {stage === "reading" && (
            <div className="py-6 flex flex-col items-center text-center">
              <div className="relative w-full max-w-md">
                <div className="grid grid-cols-4 gap-2 opacity-90">
                  {(images.length ? images.slice(0, 8) : Array.from({ length: 4 })).map((img, i) => (
                    <div key={i} className="relative aspect-square rounded-2xl overflow-hidden bg-brand-50">
                      {img && (img as PreparedImage).previewUrl ? (
                        <img src={(img as PreparedImage).previewUrl} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <FileText className="absolute inset-0 m-auto w-6 h-6 text-brand-600" />
                      )}
                    </div>
                  ))}
                </div>
                <div className="importer-scan" aria-hidden />
              </div>
              <div className="mt-7 flex items-center gap-2 text-[15px] font-semibold text-slate-900" aria-live="polite">
                <Wand2 className="w-4 h-4 text-brand-600" />
                {READING_STEPS[readingStep]}
              </div>
              <p className="text-[13px] text-slate-500 mt-1">This usually takes 5–20 seconds.</p>
            </div>
          )}

          {stage === "review" && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const all = drafts.every((d) => d.include);
                    setDrafts((prev) => prev.map((d) => ({ ...d, include: !all })));
                  }}
                  className="text-[13px] font-semibold text-brand-700"
                >
                  {drafts.every((d) => d.include) ? "Unselect all" : "Select all"}
                </button>
                {problems.length > 0 ? (
                  <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-amber-700 bg-amber-500/10 border border-amber-600/15 rounded-full px-3 py-1">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    {problems.length} need{problems.length === 1 ? "s" : ""} a price
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-brand-700 bg-brand-50 border border-brand-100 rounded-full px-3 py-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> All set
                  </span>
                )}
              </div>

              <datalist id="importer-categories">
                {categoryOptions.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                {drafts.map((d) => {
                  const missingPrice = d.include && (!d.price || d.price <= 0);
                  const lowConfidence = d.confidence < 0.6;
                  const img = d.imageIndex >= 0 ? images[d.imageIndex] : null;
                  return (
                    <div
                      key={d.key}
                      className={`soft-card rounded-[22px] p-3 flex gap-3 transition-opacity ${d.include ? "" : "opacity-45"} ${
                        missingPrice ? "ring-2 ring-amber-400/60" : ""
                      }`}
                    >
                      <div className="flex flex-col items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => cycleImage(d)}
                          title={images.length ? "Tap to choose another photo" : ""}
                          className="pressable relative w-[88px] h-[88px] sm:w-24 sm:h-24 rounded-[18px] overflow-hidden bg-slate-900/[0.05] flex items-center justify-center"
                        >
                          {img ? (
                            <img src={img.previewUrl} alt="" className="w-full h-full object-cover" />
                          ) : (
                            <ImageOff className="w-6 h-6 text-slate-400" />
                          )}
                          {images.length > 1 && (
                            <span className="absolute bottom-1 right-1 h-5 px-1.5 rounded-full bg-black/45 text-white text-[10px] font-semibold flex items-center">
                              {img ? `#${d.imageIndex + 1}` : "none"}
                            </span>
                          )}
                        </button>
                        <button
                          type="button"
                          role="checkbox"
                          aria-checked={d.include}
                          onClick={() => update(d.key, { include: !d.include })}
                          className={`pressable h-7 px-2.5 rounded-full text-[11px] font-semibold inline-flex items-center gap-1 ${
                            d.include ? "royal-gradient text-white" : "bg-slate-900/[0.06] text-slate-600"
                          }`}
                        >
                          {d.include ? <Check className="w-3 h-3" /> : <Trash2 className="w-3 h-3" />}
                          {d.include ? "Include" : "Skipped"}
                        </button>
                      </div>

                      <div className="flex-1 min-w-0 space-y-2">
                        <input
                          value={d.name}
                          onChange={(e) => update(d.key, { name: e.target.value })}
                          placeholder="Product name"
                          className="importer-field w-full h-10 rounded-xl px-3 text-[14px] font-semibold"
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <label className="relative block">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[13px] text-slate-400">৳</span>
                            <input
                              inputMode="numeric"
                              value={d.price ?? ""}
                              onChange={(e) => {
                                const v = e.target.value.replace(/[^\d]/g, "");
                                update(d.key, { price: v ? Number(v) : null });
                              }}
                              placeholder="Price"
                              className={`importer-field w-full h-10 rounded-xl pl-7 pr-2 text-[14px] font-semibold ${missingPrice ? "!border-amber-500" : ""}`}
                            />
                          </label>
                          <input
                            list="importer-categories"
                            value={d.category}
                            onChange={(e) => update(d.key, { category: e.target.value })}
                            placeholder="Category"
                            className="importer-field w-full h-10 rounded-xl px-3 text-[13px]"
                          />
                        </div>
                        <textarea
                          rows={2}
                          value={d.description}
                          onChange={(e) => update(d.key, { description: e.target.value })}
                          placeholder="Short description (optional)"
                          className="importer-field w-full resize-none rounded-xl px-3 py-2 text-[12px] leading-snug"
                        />
                        {(d.note || lowConfidence || missingPrice) && (
                          <p className="flex items-center gap-1.5 text-[11px] text-amber-700">
                            <AlertTriangle className="w-3 h-3 shrink-0" />
                            {missingPrice ? "Add the price" : d.note || "Please double-check this one"}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {stage === "publishing" && (
            <div className="py-14 flex flex-col items-center text-center">
              <span className="w-12 h-12 border-[3px] border-brand-600/20 border-t-brand-600 rounded-full animate-spin" />
              <p className="mt-5 text-[15px] font-semibold text-slate-900">Uploading photos & saving {included.length} products…</p>
            </div>
          )}

          {stage === "done" && (
            <div className="py-10 flex flex-col items-center text-center">
              <span className="w-16 h-16 rounded-full royal-gradient text-white flex items-center justify-center animate-rise-in">
                <Check className="w-8 h-8" />
              </span>
              <p className="mt-5 text-[20px] font-semibold text-slate-900">
                {publishedCount} product{publishedCount === 1 ? "" : "s"} added
              </p>
              <p className="text-[13px] text-slate-500 mt-1">They&apos;re already visible in your shop.</p>
              <div className="mt-6 flex flex-wrap justify-center gap-2.5">
                <a
                  href={`/${app.slug}`}
                  target="_blank"
                  rel="noreferrer"
                  className="pressable h-11 px-5 rounded-full royal-gradient text-white text-[14px] font-semibold inline-flex items-center gap-2"
                >
                  View in shop <ExternalLink className="w-4 h-4" />
                </a>
                <button
                  type="button"
                  onClick={() => {
                    images.forEach((i) => URL.revokeObjectURL(i.previewUrl));
                    setImages([]);
                    setText("");
                    setDrafts([]);
                    setStage("add");
                  }}
                  className="pressable h-11 px-5 rounded-full bg-brand-50 border border-brand-100 text-brand-700 text-[14px] font-semibold inline-flex items-center gap-2"
                >
                  <RotateCcw className="w-4 h-4" /> Import more
                </button>
              </div>
            </div>
          )}

          {error && (stage === "add" || stage === "review") && (
            <p role="alert" className="mt-4 rounded-2xl bg-rose-500/10 border border-rose-600/15 px-4 py-3 text-[13px] text-rose-700">
              {error}
            </p>
          )}
        </div>

        {/* Footer */}
        {(stage === "add" || stage === "review") && (
          <div className="px-5 sm:px-7 py-4 hairline-t flex items-center gap-2.5 pb-safe">
            {stage === "review" && (
              <button
                type="button"
                onClick={() => {
                  setStage("add");
                  setError("");
                }}
                className="pressable w-12 h-12 rounded-full bg-slate-900/[0.06] flex items-center justify-center text-slate-700 shrink-0"
                aria-label="Back"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
            )}
            <button
              type="button"
              disabled={
                stage === "add" ? busyAdd || (images.length === 0 && !text.trim()) : included.length === 0 || problems.length > 0
              }
              onClick={stage === "add" ? readWithAI : publish}
              className="pressable flex-1 h-12 rounded-full royal-gradient text-white font-semibold text-[15px] flex items-center justify-between pl-6 pr-1.5 disabled:opacity-45"
            >
              {stage === "add"
                ? busyAdd
                  ? "Preparing photos…"
                  : "Read with AI"
                : problems.length
                ? `Fix ${problems.length} price${problems.length === 1 ? "" : "s"} to publish`
                : `Publish ${included.length} product${included.length === 1 ? "" : "s"}`}
              <span className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center">
                {stage === "add" ? <Sparkles className="w-4 h-4" /> : <ArrowRight className="w-5 h-5" />}
              </span>
            </button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
