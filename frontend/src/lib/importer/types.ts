/**
 * AI product importer — shared types.
 *
 * Pipeline:  ImportSource[]  →  extract (server, AI)  →  ImportDraft[] (review)  →  publish
 *
 * Every input is normalised into an ImportSource, so new channels (e.g. a
 * Facebook post = images + caption) plug in without changing the rest.
 */

export type ImportSource =
  | { kind: "image"; id: string; mimeType: string; data: string /* base64, no prefix */; name?: string }
  | { kind: "text"; id: string; text: string; origin?: "paste" | "voice" | "facebook" };

/** One product the AI found, as edited by the seller in the review list. */
export interface ImportDraft {
  key: string;
  include: boolean;
  name: string;
  description: string;
  price: number | null; // null = AI couldn't find a price → seller must fill it
  groupPrice: number | null;
  category: string;
  badge: string;
  /** index into the uploaded image list (-1 = no photo) */
  imageIndex: number;
  /** 0..1 — how sure the AI is; low values are highlighted for review */
  confidence: number;
  note?: string;
}

export interface ExtractRequest {
  sources: ImportSource[];
  shop: { title: string; category: string; existingCategories: string[] };
}

export interface ExtractResponse {
  items: Omit<ImportDraft, "key" | "include">[];
  suggestedCategories: string[];
  model?: string;
  ms?: number;
}

export const IMPORT_LIMITS = {
  maxImages: 10,
  maxImageBytes: 1_600_000, // after client-side resize
  maxTextChars: 6000,
  maxItems: 40,
};
