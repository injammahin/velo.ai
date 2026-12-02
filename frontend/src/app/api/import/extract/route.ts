import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { GoogleGenAI, Type } from "@google/genai";
import { authOptions } from "@/lib/auth";
import { ExtractRequest, ExtractResponse, IMPORT_LIMITS } from "@/lib/importer/types";

export const runtime = "nodejs";
export const maxDuration = 60;

const TIMEOUT_MS = Number(process.env.IMPORT_AI_TIMEOUT_MS) || 40000;

const SYSTEM = `You are Velo's product importer for small online shops in Bangladesh.
The seller gives you photos and/or text: product photos, screenshots of Facebook/Instagram posts,
price lists, handwritten notes, WhatsApp messages, captions or a voice note transcript.
Mixed Bangla, Banglish and English is normal.

Find every distinct product being sold and return it.
Rules:
- One entry per product (not per photo). If several photos show the same product, use the clearest one.
- name: short, clean product name in the language the seller used (fix obvious typos). Max 60 chars.
- description: one helpful sentence (size, colour, fabric, weight, flavour…) from the input only. Never invent facts.
- price: the selling price in BDT as a number. Read "৳", "Tk", "taka", "/-", Bangla digits (১২০০) and "1.2k" correctly.
  If no price is visible or stated, return 0 — do NOT guess.
- If both a regular and an offer/discount price are shown: price = the REGULAR (higher) price,
  groupPrice = the OFFER (lower) price. Otherwise groupPrice = 0.
- category: a short shop section for the product (e.g. "Sarees", "Kids", "Cakes"). Reuse the shop's existing categories when they fit.
- badge: short label only if the input says so ("New", "Sale", "Limited", "Eid Special"…), else "".
- imageIndex: 0-based index of the photo that shows this product, or -1 if none.
- confidence: 0..1 — lower it when the price or name is unclear.
- note: short hint for the seller when something needs checking (e.g. "price not found", "size unclear"), else "".
Ignore things that are not products (shop logos, delivery notices, phone numbers, comments).`;

const SCHEMA = {
  type: Type.OBJECT,
  properties: {
    items: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          description: { type: Type.STRING },
          price: { type: Type.NUMBER },
          groupPrice: { type: Type.NUMBER },
          category: { type: Type.STRING },
          badge: { type: Type.STRING },
          imageIndex: { type: Type.INTEGER },
          confidence: { type: Type.NUMBER },
          note: { type: Type.STRING },
        },
        required: ["name", "price", "imageIndex", "confidence"],
      },
    },
    suggestedCategories: { type: Type.ARRAY, items: { type: Type.STRING } },
  },
  required: ["items"],
};

function models(): string[] {
  const env = (process.env.GEMINI_IMPORT_MODEL || "").split(",").map((m) => m.trim()).filter(Boolean);
  return env.length ? env : ["gemini-3.8-flash", "gemini-3.5-flash-lite"];
}

function withTimeout<T>(p: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const t = setTimeout(() => reject(new Error(`${label} timed out`)), ms);
    p.then(
      (v) => (clearTimeout(t), resolve(v)),
      (e) => (clearTimeout(t), reject(e))
    );
  });
}

const clampMoney = (v: unknown) => {
  const n = Math.round(Number(v) || 0);
  return n > 0 && n < 10_000_000 ? n : 0;
};

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Please sign in to import products." }, { status: 401 });
  }
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json({ error: "AI import is not configured on this server." }, { status: 503 });
  }

  let body: ExtractRequest;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const sources = Array.isArray(body.sources) ? body.sources : [];
  const images = sources.filter((s) => s.kind === "image").slice(0, IMPORT_LIMITS.maxImages);
  const texts = sources.filter((s) => s.kind === "text");
  const text = texts
    .map((t) => (t.kind === "text" ? t.text : ""))
    .join("\n\n")
    .slice(0, IMPORT_LIMITS.maxTextChars)
    .trim();

  if (images.length === 0 && !text) {
    return NextResponse.json({ error: "Add some photos or text first." }, { status: 400 });
  }
  for (const img of images) {
    if (img.kind !== "image" || !/^image\/(jpeg|png|webp)$/.test(img.mimeType)) {
      return NextResponse.json({ error: "Only JPG, PNG or WebP photos are supported." }, { status: 400 });
    }
    if (img.data.length * 0.75 > IMPORT_LIMITS.maxImageBytes) {
      return NextResponse.json({ error: "One of the photos is too large." }, { status: 413 });
    }
  }

  const shop = body.shop || { title: "", category: "", existingCategories: [] };
  const parts: { text?: string; inlineData?: { mimeType: string; data: string } }[] = [];
  images.forEach((img, i) => {
    if (img.kind !== "image") return;
    parts.push({ text: `Photo #${i}` });
    parts.push({ inlineData: { mimeType: img.mimeType, data: img.data } });
  });
  parts.push({
    text: [
      `Shop: ${shop.title || "unknown"} (${shop.category || "general"})`,
      shop.existingCategories?.length ? `Existing categories: ${shop.existingCategories.join(", ")}` : "",
      `Number of photos: ${images.length}`,
      text ? `Seller's text:\n"""${text}"""` : "No text — use the photos only.",
    ]
      .filter(Boolean)
      .join("\n"),
  });

  const ai = new GoogleGenAI({ apiKey });
  const started = Date.now();

  try {
    const { raw, model } = await Promise.any(
      models().map((model) =>
        withTimeout(
          ai.models.generateContent({
            model,
            contents: [{ role: "user", parts }],
            config: {
              systemInstruction: SYSTEM,
              responseMimeType: "application/json",
              responseSchema: SCHEMA,
              temperature: 0.2,
            },
          }),
          TIMEOUT_MS,
          model
        ).then((res) => {
          const raw = JSON.parse((res.text || "").trim());
          if (!Array.isArray(raw?.items)) throw new Error("bad shape");
          return { raw, model };
        })
      )
    );

    const items: ExtractResponse["items"] = (raw.items as Record<string, unknown>[])
      .slice(0, IMPORT_LIMITS.maxItems)
      .map((it) => {
        let price = clampMoney(it.price);
        let group = clampMoney(it.groupPrice);
        // The regular price is always the higher one — fix swapped answers.
        if (price && group && group > price) [price, group] = [group, price];
        const idx = Number.isInteger(it.imageIndex) ? Number(it.imageIndex) : -1;
        return {
          name: String(it.name || "").trim().slice(0, 80),
          description: String(it.description || "").trim().slice(0, 240),
          price: price || null,
          groupPrice: group && price && group < price ? group : null,
          category: String(it.category || "").trim().slice(0, 40),
          badge: String(it.badge || "").trim().slice(0, 24),
          imageIndex: idx >= 0 && idx < images.length ? idx : -1,
          confidence: Math.max(0, Math.min(1, Number(it.confidence) || 0.5)),
          note: String(it.note || "").trim().slice(0, 80) || undefined,
        };
      })
      .filter((it) => it.name.length > 0);

    const suggestedCategories: string[] = Array.isArray(raw.suggestedCategories)
      ? (raw.suggestedCategories as unknown[]).map((c) => String(c).trim()).filter(Boolean).slice(0, 12)
      : [];

    const res: ExtractResponse = { items, suggestedCategories, model, ms: Date.now() - started };
    console.info(`[import] ${items.length} items from ${images.length} photos + ${text.length} chars via ${model} in ${res.ms}ms`);
    return NextResponse.json(res);
  } catch (err) {
    const reasons = err instanceof AggregateError ? err.errors : [err];
    console.warn("[import] AI failed:", reasons.map((e) => String((e as Error)?.message || e).slice(0, 120)).join(" | "));
    return NextResponse.json(
      { error: "The AI couldn't read these right now. Please try again in a moment." },
      { status: 502 }
    );
  }
}
