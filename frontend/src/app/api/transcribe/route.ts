import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";

export const runtime = "nodejs";

const MAX_BYTES = 4 * 1024 * 1024; // ~20s of compressed audio is far below this
const TIMEOUT_MS = 12000;

const INSTRUCTION = `Transcribe this voice note exactly as spoken. The speaker is a small business owner in Bangladesh describing their shop.
They may speak Bangla, Banglish (Bangla words in English) or English, or mix them.
- Write Bangla speech in Bangla script, English words in English.
- Do not translate, summarise or add anything.
- Return only the transcript text. If there is no speech, return an empty string.`;

function models(): string[] {
  const fromEnv = (process.env.GEMINI_TRANSCRIBE_MODEL || "").split(",").map((m) => m.trim()).filter(Boolean);
  return fromEnv.length ? fromEnv : ["gemini-3.5-flash-lite", "gemini-3.8-flash"];
}

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const t = setTimeout(() => reject(new Error(`timed out after ${ms}ms`)), ms);
    p.then(
      (v) => (clearTimeout(t), resolve(v)),
      (e) => (clearTimeout(t), reject(e))
    );
  });
}

export async function POST(req: NextRequest) {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json({ error: "Voice input is not configured yet. Please type below." }, { status: 503 });
  }

  let file: File | null = null;
  try {
    const form = await req.formData();
    const f = form.get("audio");
    file = f instanceof File ? f : null;
  } catch {
    file = null;
  }
  if (!file || file.size === 0) {
    return NextResponse.json({ error: "No audio received. Please try again." }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: "Recording is too long. Please keep it under 20 seconds." }, { status: 413 });
  }

  // Normalise the MIME type Gemini expects (Safari records audio/mp4).
  const raw = (file.type || "").split(";")[0].toLowerCase();
  const mimeType =
    raw.includes("mp4") || raw.includes("m4a") || raw.includes("aac")
      ? "audio/mp4"
      : raw.includes("ogg")
      ? "audio/ogg"
      : raw.includes("wav")
      ? "audio/wav"
      : "audio/webm";

  const data = Buffer.from(await file.arrayBuffer()).toString("base64");
  const ai = new GoogleGenAI({ apiKey });

  try {
    const text = await Promise.any(
      models().map((model) =>
        withTimeout(
          ai.models.generateContent({
            model,
            contents: [{ role: "user", parts: [{ inlineData: { mimeType, data } }, { text: INSTRUCTION }] }],
            config: { temperature: 0 },
          }),
          TIMEOUT_MS
        ).then((res) => {
          const t = (res.text || "").trim().replace(/^["“]|["”]$/g, "");
          if (!t) throw new Error("empty transcript");
          return t;
        })
      )
    );
    return NextResponse.json({ text });
  } catch (err) {
    const reasons = err instanceof AggregateError ? err.errors : [err];
    console.warn("[transcribe] failed:", reasons.map((e) => String((e as Error)?.message || e).slice(0, 120)).join(" | "));
    return NextResponse.json(
      { error: "Couldn't understand the recording. Please speak clearly and try again, or type below." },
      { status: 422 }
    );
  }
}
