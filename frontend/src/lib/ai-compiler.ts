import { GoogleGenAI, Type } from "@google/genai";
import type { CatalogItem, LayoutMode, MiniAppConfig, ThemePreset } from "@/types/miniapp";

const VALID_THEMES: ThemePreset[] = [
  "minimal_warm",
  "street_food",
  "dark_tech",
  "festive_emerald",
];

const DEFAULT_ITEM_COUNT = 6;
const MAX_ITEMS = 24;

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

function slugify(text: string): string {
  const base = text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 28);
  const suffix = Math.floor(100 + Math.random() * 900);
  return `${base || "shop"}-${suffix}`;
}

function normalizePhoneNumbers(raw: string): {
  bkashNumber: string;
  whatsappNumber: string;
} {
  const digits = (raw || "").replace(/\D/g, "");
  if (!digits) {
    return { bkashNumber: "01700000000", whatsappNumber: "8801700000000" };
  }
  const local = digits.startsWith("880")
    ? `0${digits.slice(3)}`
    : digits.startsWith("88")
    ? digits.slice(2)
    : digits.startsWith("0")
    ? digits
    : `0${digits}`;
  const intl = local.startsWith("880") ? local : `88${local}`;
  return { bkashNumber: local, whatsappNumber: intl };
}

const BN_DIGITS: Record<string, string> = {
  "০": "0", "১": "1", "২": "2", "৩": "3", "৪": "4",
  "৫": "5", "৬": "6", "৭": "7", "৮": "8", "৯": "9",
};

const NUMBER_WORDS: Record<string, number> = {
  ek: 1, ekta: 1, one: 1, এক: 1, একটা: 1,
  dui: 2, duita: 2, two: 2, দুই: 2, দুইটা: 2,
  tin: 3, tinta: 3, three: 3, তিন: 3,
  char: 4, charta: 4, four: 4, চার: 4,
  pach: 5, pachta: 5, panch: 5, five: 5, পাঁচ: 5,
  choy: 6, six: 6, ছয়: 6,
  sat: 7, seven: 7, সাত: 7,
  at: 8, eight: 8, আট: 8,
  noy: 9, nine: 9, নয়: 9,
  dosh: 10, ten: 10, দশ: 10,
  baro: 12, twelve: 12, বারো: 12,
  bish: 20, twenty: 20, বিশ: 20,
};

/** "5 ta product", "৫টি পণ্য", "tin rokom", "10 items" → number */
function detectItemCount(prompt: string): number | null {
  const text = prompt.replace(/[০-৯]/g, (d) => BN_DIGITS[d]).toLowerCase();
  // The number must be followed by a product word ("4 ta product", "৫টি পণ্য",
  // "tin rokomer"), so phrases like "ekta boutique" are not read as a count.
  const unit =
    "\\s*(?:ta|ti|টা|টি)?\\s*(?:products?|items?|jinish|pcs?|rokomer|rokom|পণ্য|জিনিস|ধরনের|রকমের|রকম)";
  const digit = text.match(new RegExp(`(\\d{1,2})${unit}`));
  if (digit) return Math.min(MAX_ITEMS, Math.max(1, parseInt(digit[1], 10)));
  for (const [word, n] of Object.entries(NUMBER_WORDS)) {
    if (new RegExp(`(?:^|\\s)${word}${unit}`).test(text)) return n;
  }
  return null;
}

/** Area detection that tolerates common Banglish spellings/typos. */
const AREAS: { name: string; city: string; re: RegExp }[] = [
  { name: "Dhanmondi", city: "Dhaka", re: /dh?an+mo?n?d[iy]|ধানমন্ডি|ধানমণ্ডি/i },
  { name: "Uttara", city: "Dhaka", re: /utt?ara|উত্তরা/i },
  { name: "Mirpur", city: "Dhaka", re: /mirp[uo]r|মিরপুর/i },
  { name: "Gulshan", city: "Dhaka", re: /gulsh?an|গুলশান/i },
  { name: "Banani", city: "Dhaka", re: /banani|বনানী/i },
  { name: "Mohammadpur", city: "Dhaka", re: /moh?amm?add?pur|মোহাম্মদপুর/i },
  { name: "Bashundhara", city: "Dhaka", re: /bashundh?ara|বসুন্ধরা/i },
  { name: "Badda", city: "Dhaka", re: /badda|বাড্ডা/i },
  { name: "Motijheel", city: "Dhaka", re: /motijh?eel|মতিঝিল/i },
  { name: "Old Dhaka", city: "Dhaka", re: /old dhaka|puran dhaka|পুরান ঢাকা/i },
  { name: "Savar", city: "Dhaka", re: /savar|সাভার/i },
  { name: "Narayanganj", city: "Narayanganj", re: /narayan?ganj|নারায়ণগঞ্জ/i },
  { name: "Gazipur", city: "Gazipur", re: /gazipur|গাজীপুর/i },
  { name: "Chattogram", city: "Chattogram", re: /chatt?ogram|chittagong|চট্টগ্রাম/i },
  { name: "Sylhet", city: "Sylhet", re: /sylhet|সিলেট/i },
  { name: "Rajshahi", city: "Rajshahi", re: /rajshahi|রাজশাহী/i },
  { name: "Khulna", city: "Khulna", re: /khulna|খুলনা/i },
  { name: "Cumilla", city: "Cumilla", re: /c[uo]mill?a|কুমিল্লা/i },
];

function detectLocation(prompt: string): { area: string; location: string } {
  for (const a of AREAS) {
    if (a.re.test(prompt)) {
      return {
        area: a.name,
        location: a.name === a.city ? `${a.city}, Bangladesh` : `${a.name}, ${a.city}`,
      };
    }
  }
  if (/dhaka|ঢাকা/i.test(prompt)) return { area: "Dhaka", location: "Dhaka, Bangladesh" };
  return { area: "Dhaka", location: "Dhaka, Bangladesh" };
}

/** "amar shop er nam X", "dokaner nam X", "named X", "X name e" → X */
function detectShopName(prompt: string): string | null {
  const patterns = [
    /(?:shop|dokan|dokaner|page|brand|store)(?:\s*er)?\s*(?:name|naam|nam)\b\s*(?:holo|hocche|is|:)?\s*["“']?([^,.\n"”']{2,40})/i,
    /(?:দোকানের|শপের|পেজের|ব্র্যান্ডের)\s*নাম\s*(?:হলো|হচ্ছে)?\s*["“']?([^,।.\n"”']{2,40})/,
    /(?:named|called)\s+["“']?([^,.\n"”']{2,40})/i,
  ];
  for (const re of patterns) {
    const m = prompt.match(re);
    if (m) {
      const name = m[1].trim().replace(/\s+(ar|and|e|te|ekta)$/i, "");
      if (name.length >= 2) return name.replace(/\b\w/g, (c) => c.toUpperCase());
    }
  }
  return null;
}

/** Product groups such as boys / girls / men / women / kids. */
function detectCollections(prompt: string): string[] {
  const lower = prompt.toLowerCase();
  const found: string[] = [];
  const add = (c: string) => !found.includes(c) && found.push(c);
  if (/\b(c?h?ele|chele|cele|boys?|baby boy)\b|ছেলে/.test(lower)) add("Boys");
  if (/\b(meye|maye|girls?|baby girl)\b|মেয়ে|মেয়ে/.test(lower)) add("Girls");
  if (/\b(men|mens|purush|gents)\b|পুরুষ/.test(lower)) add("Men");
  if (/\b(women|womens|mohila|ladies)\b|মহিলা|নারী/.test(lower)) add("Women");
  if (/\b(kids?|baccha|bachha|shishu|children)\b|শিশু|বাচ্চা/.test(lower) && found.length === 0) add("Kids");
  return found;
}

/* ------------------------------------------------------------------ */
/* Offline fallback (used when the AI is unavailable)                  */
/* ------------------------------------------------------------------ */

const FASHION_TEMPLATES: Record<string, [string, string, number][]> = {
  Boys: [
    ["Boys Cotton Panjabi", "Soft cotton panjabi for Eid & parties, sizes 2–14 yrs", 950],
    ["Boys Casual T-Shirt", "Breathable printed tee for everyday wear", 450],
    ["Boys Denim Jeans", "Stretchable slim-fit denim, all sizes", 850],
    ["Boys Party Shirt", "Smart full-sleeve shirt for occasions", 750],
    ["Boys Shorts Set", "Comfy shorts + tee combo for summer", 650],
    ["Boys Winter Hoodie", "Warm fleece hoodie with front pocket", 1100],
  ],
  Girls: [
    ["Girls Party Frock", "Flowy party frock with net layer, sizes 2–12 yrs", 1250],
    ["Girls Cotton Kurti Set", "Kurti with matching pajama, breathable cotton", 950],
    ["Girls Casual Top & Pant", "Everyday two-piece set in soft fabric", 750],
    ["Girls Lehenga Set", "Festive lehenga-choli with dupatta", 1850],
    ["Girls Summer Dress", "Light printed dress for daily wear", 690],
    ["Girls Denim Jacket", "Light denim jacket for cool evenings", 1150],
  ],
  Men: [
    ["Men's Cotton Panjabi", "Premium combed cotton, M–XXL", 1650],
    ["Men's Casual Shirt", "Slim-fit full sleeve shirt", 1150],
    ["Men's Polo T-Shirt", "Pique cotton polo", 650],
  ],
  Women: [
    ["Women's Three-Piece", "Lawn cotton three-piece with dupatta", 1850],
    ["Handloom Jamdani Saree", "Lightweight festive weave with blouse piece", 2800],
    ["Women's Kurti", "Printed everyday kurti", 950],
  ],
  Kids: [
    ["Kids Cotton Set", "Soft cotton tee + pant set", 650],
    ["Kids Party Wear", "Occasion outfit for little ones", 1150],
    ["Kids Night Suit", "Comfy printed night suit", 550],
  ],
  General: [
    ["Premium Cotton Panjabi", "Breathable 100% combed cotton, M–XL", 1650],
    ["Handloom Jamdani Saree", "Lightweight festive weave with blouse piece", 2800],
    ["Lawn Three-Piece", "Printed lawn cotton with dupatta", 1850],
  ],
};

function buildItems(
  collections: string[],
  templates: Record<string, [string, string, number][]>,
  count: number,
  explicitCount = false
): CatalogItem[] {
  const groups = collections.length ? collections : ["General"];
  const items: CatalogItem[] = [];
  const used = new Set<string>();
  for (let i = 0; i < count; i++) {
    const group = groups[i % groups.length];
    const pool = templates[group] || templates.General;
    const round = Math.floor(i / groups.length);
    const [baseName, description, basePrice] = pool[round % pool.length];
    const repeat = Math.floor(round / pool.length);
    // Never create two products with the same name.
    if (repeat > 0 && !explicitCount) break;
    const name = repeat > 0 ? `${baseName} · Style ${repeat + 1}` : baseName;
    if (used.has(name)) continue;
    used.add(name);
    const price = basePrice + repeat * 100;
    const groupPrice = Math.round((price * 0.85) / 10) * 10;
    items.push({
      id: `item-${Date.now()}-${i}`,
      name,
      description,
      price,
      groupPrice,
      minGroupSize: 2,
      badge: i === 0 ? "Bestseller" : i === 1 ? "New" : undefined,
      collection: group === "General" ? undefined : group,
    });
  }
  return items;
}

function compileLocally(prompt: string, rawBkash: string): MiniAppConfig {
  const safePrompt = (prompt || "Local Storefront").trim() || "Local Storefront";
  const lower = safePrompt.toLowerCase();
  const { bkashNumber, whatsappNumber } = normalizePhoneNumbers(rawBkash);
  const { area, location } = detectLocation(safePrompt);
  const statedName = detectShopName(safePrompt);
  const collections = detectCollections(safePrompt);
  const askedCount = detectItemCount(safePrompt);
  const count = askedCount ?? DEFAULT_ITEM_COUNT;

  const isFood =
    /cake|biryani|kacchi|tehari|food|khabar|pizza|burger|bakery|kitchen|pitha|mishti/.test(lower) ||
    /কেক|বিরিয়ানি|কাচ্চি|তেহারি|খাবার|পিঠা|মিষ্টি/.test(safePrompt);
  const isTutor =
    /tutor|coaching|batch|course|porai|exam|tuition/.test(lower) ||
    /কোচিং|ব্যাচ|পড়াই|টিউশন|কোর্স/.test(safePrompt);
  const isFashion =
    /panjabi|saree|sharee|dress|jama|clothing|cloth|fashion|boutique|bootique|butik|hijab|kurti|frock|pora?k/.test(lower) ||
    /পাঞ্জাবি|শাড়ি|জামা|পোশাক|বুটিক|কাপড়/.test(safePrompt);

  const base = {
    id: `app-${Date.now()}`,
    location,
    bkashNumber,
    whatsappNumber,
    createdAt: new Date().toISOString(),
    collections,
  };

  if (isFashion) {
    const audience =
      collections.length === 2 && collections.includes("Boys") && collections.includes("Girls")
        ? "Kids"
        : collections[0] || "";
    const title = statedName || `${area} ${audience ? `${audience} ` : ""}Boutique`.replace(/\s+/g, " ");
    return {
      ...base,
      slug: slugify(title),
      title,
      tagline: collections.length
        ? `${collections.join(" & ")} fashion from ${area} — order on bKash or COD`
        : `Handpicked fashion from ${area} — order on bKash or COD`,
      category: collections.length ? `${collections.join(" & ")} Clothing` : "Fashion & Clothing",
      themePreset: "minimal_warm",
      primaryColor: "#235347",
      layoutMode: "grid",
      deliveryNote: `Inside Dhaka 24–48h delivery · Nationwide via Steadfast`,
      items: buildItems(collections, FASHION_TEMPLATES, count, askedCount !== null),
    };
  }

  if (isTutor) {
    const title = statedName || `${area} Smart Coaching`;
    const pool: [string, string, number][] = [
      ["Monthly Intensive Batch", "12 live classes with notes & weekly exam", 2000],
      ["Crash Revision Bundle", "Full syllabus recap with solved papers", 1200],
      ["1-on-1 Doubt Session", "Personal 60-minute session", 600],
    ];
    return {
      ...base,
      slug: slugify(title),
      title,
      tagline: "Live batches, model tests & instant bKash seat booking",
      category: "Education & Coaching",
      themePreset: "festive_emerald",
      primaryColor: "#235347",
      layoutMode: "list",
      deliveryNote: "Class link & PDF notes on WhatsApp after payment",
      items: buildItems([], { General: pool }, Math.min(count, 6), askedCount !== null),
    };
  }

  const pool: [string, string, number][] = isFood
    ? [
        ["Signature Celebration Cake", "Freshly baked on order, 1 pound", 850],
        ["Family Feast Combo", "Serves 4–5, perfect for gatherings", 1450],
        ["Mini Treat Box", "Assorted bite-size treats", 450],
      ]
    : [
        ["Featured Product", "Our most popular item", 850],
        ["Value Combo Bundle", "Best value pack", 1450],
        ["Trial Pack", "Try it first at a small price", 450],
      ];
  const title = statedName || (isFood ? `${area} Home Kitchen` : `${area} Store`);
  return {
    ...base,
    slug: slugify(title),
    title,
    tagline: safePrompt.slice(0, 80),
    category: isFood ? "Food & Bakery" : "Local Commerce",
    themePreset: isFood ? "minimal_warm" : "street_food",
    primaryColor: "#235347",
    layoutMode: "grid",
    deliveryNote: `Fast delivery around ${area} · Steadfast nationwide`,
    items: buildItems(collections, { General: pool }, count, askedCount !== null),
  };
}

/* ------------------------------------------------------------------ */
/* Gemini                                                              */
/* ------------------------------------------------------------------ */

const SYSTEM_PROMPT = `You are Velo's shop builder for small businesses in Bangladesh.
A merchant describes their business in one message — Bangla script, Banglish (Bangla in English letters, often misspelled) or English.
Understand it fully and design their online shop.

Read carefully:
- Banglish spelling is loose: "dhanmodi"/"danmondi" = Dhanmondi, "cele"/"chele"/ছেলে = BOYS, "meye"/মেয়ে = GIRLS (children's wear, NOT men/women — use Men/Women only for "purush/mohila/men/women/gents/ladies"), "bootique"/"butik" = boutique, "choto" = small, "calai" = run, "bikri/sell kori" = I sell.
- SHOP NAME: if the merchant states a name, use it exactly. Otherwise invent a short, warm, brandable name (2–3 words) that fits what they sell and where — never generic like "Express Storefront" or "Signature Boutique".
- LOCATION: the area and city they mention, correctly spelled, as "Area, City" (e.g. "Dhanmondi, Dhaka"). If none, "Dhaka, Bangladesh".
- CATEGORY: a short label for what the shop sells (e.g. "Boys & Girls Clothing").
- COLLECTIONS: the product groups the merchant mentions or clearly implies (e.g. boys & girls → ["Boys","Girls"]; men & women → ["Men","Women"]). Use [] if there is only one kind of product.
- ITEMS: if the merchant says how many products they sell, create EXACTLY that many (max ${MAX_ITEMS}). Otherwise create ${DEFAULT_ITEM_COUNT}.
  Each item: realistic product name for a Bangladeshi shop, a short description (max 12 words), a realistic BDT price, groupPrice 10–20% lower, minGroupSize 2–3, an optional short badge ("Bestseller", "New", "Eid Special"…), and "collection" set to one of COLLECTIONS (spread items evenly across them; empty string if no collections).
  Only include products that match what the merchant sells.
- TAGLINE: one short, catchy line (max 70 characters). Write it in English, unless the merchant wrote in Bangla script — then write it in Bangla.
- DELIVERY NOTE: short, realistic for their area (e.g. "Inside Dhaka 24–48h · Nationwide via Steadfast").
- LAYOUT: "grid" for physical products, "list" for services/courses.`;

const RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING },
    tagline: { type: Type.STRING },
    category: { type: Type.STRING },
    location: { type: Type.STRING },
    collections: { type: Type.ARRAY, items: { type: Type.STRING } },
    themePreset: { type: Type.STRING, enum: VALID_THEMES },
    primaryColor: { type: Type.STRING },
    layoutMode: { type: Type.STRING, enum: ["grid", "list"] },
    deliveryNote: { type: Type.STRING },
    items: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          description: { type: Type.STRING },
          price: { type: Type.NUMBER },
          groupPrice: { type: Type.NUMBER },
          minGroupSize: { type: Type.NUMBER },
          badge: { type: Type.STRING },
          collection: { type: Type.STRING },
        },
        required: ["name", "description", "price", "groupPrice", "minGroupSize"],
      },
    },
  },
  required: [
    "title",
    "tagline",
    "category",
    "location",
    "collections",
    "layoutMode",
    "deliveryNote",
    "items",
  ],
};

function geminiModels(): string[] {
  const fromEnv = (process.env.GEMINI_MODEL || "")
    .split(",")
    .map((m) => m.trim())
    .filter(Boolean);
  // Raced in parallel; the first valid answer wins.
  return fromEnv.length
    ? fromEnv
    : ["gemini-3.5-flash-lite", "gemini-3.8-flash"];
}

/**
 * Speed budget: we promise a live shop in ~10s, so the AI step gets at most
 * ~7s; saving + opening the shop takes the rest. Past that, the offline
 * compiler answers instantly.
 */
const TOTAL_BUDGET_MS = Number(process.env.GEMINI_TOTAL_TIMEOUT_MS) || 7000;

function withTimeout<T>(p: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const t = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
    p.then(
      (v) => {
        clearTimeout(t);
        resolve(v);
      },
      (e) => {
        clearTimeout(t);
        reject(e);
      }
    );
  });
}

/** Asks all models at once and returns the first valid JSON answer. */
async function askGemini(apiKey: string, userContent: string): Promise<string> {
  const ai = new GoogleGenAI({ apiKey });
  const started = Date.now();
  const attempts = geminiModels().map((model) =>
    withTimeout(
      ai.models.generateContent({
        model,
        contents: userContent,
        config: {
          systemInstruction: SYSTEM_PROMPT,
          responseMimeType: "application/json",
          responseSchema: RESPONSE_SCHEMA,
          temperature: 0.5,
          maxOutputTokens: 2500,
        },
      }),
      TOTAL_BUDGET_MS,
      model
    ).then((res) => {
      const text = (res.text || "").replace(/^```(?:json)?\s*/i, "").replace(/```$/i, "").trim();
      const parsed = JSON.parse(text); // throws → this model "loses" the race
      if (!Array.isArray(parsed?.items) || parsed.items.length === 0) throw new Error("empty items");
      console.info(`Gemini ${model} won in ${Date.now() - started}ms`);
      return text;
    })
  );
  try {
    return await Promise.any(attempts);
  } catch (err) {
    const reasons = err instanceof AggregateError ? err.errors : [err];
    console.warn(
      "All Gemini models failed:",
      reasons.map((e) => String((e as Error)?.message || e).slice(0, 100)).join(" | ")
    );
    throw reasons[0];
  }
}

export async function compilePromptToMiniApp(
  prompt: string,
  bkashNumber: string
): Promise<MiniAppConfig> {
  const safePrompt = String(prompt || "").trim();
  const apiKey = process.env.GEMINI_API_KEY?.trim();

  if (!apiKey || apiKey === "your_gemini_api_key_here") {
    return compileLocally(safePrompt, bkashNumber);
  }

  // Rule-based reading of the prompt, passed to the AI as hints.
  const hints = {
    collections: detectCollections(safePrompt),
    count: detectItemCount(safePrompt),
    location: detectLocation(safePrompt).location,
  };

  try {
    const rawText = (
      await askGemini(
        apiKey,
        [
          `Merchant message: """${safePrompt}"""`,
          `Merchant bKash number: ${bkashNumber || "not given"}`,
          hints.collections.length
            ? `Detected product groups (use these as COLLECTIONS): ${hints.collections.join(", ")}`
            : "",
          hints.count ? `The merchant asked for exactly ${hints.count} products.` : "",
          `Detected location: ${hints.location}`,
        ]
          .filter(Boolean)
          .join("\n")
      )
    )
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/```$/i, "")
      .trim();
    const parsed = JSON.parse(rawText);

    if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.items) || parsed.items.length === 0) {
      return compileLocally(safePrompt, bkashNumber);
    }

    const phones = normalizePhoneNumbers(bkashNumber);
    // Accuracy guard: what the merchant said explicitly beats the model's guess.
    const statedName = detectShopName(safePrompt);
    const title = statedName || String(parsed.title || "Velo Shop").trim() || "Velo Shop";
    const detectedArea = AREAS.find((x) => x.re.test(safePrompt));
    const modelLocation = String(parsed.location || "").trim();
    const location =
      detectedArea && !modelLocation.toLowerCase().includes(detectedArea.name.toLowerCase())
        ? hints.location
        : modelLocation || hints.location;
    const themePreset: ThemePreset = VALID_THEMES.includes(parsed.themePreset)
      ? parsed.themePreset
      : "minimal_warm";
    const layoutMode: LayoutMode = parsed.layoutMode === "list" ? "list" : "grid";
    const primaryColor = /^#[0-9a-fA-F]{6}$/.test(String(parsed.primaryColor || ""))
      ? String(parsed.primaryColor)
      : "#235347";
    const modelCollections: string[] = Array.isArray(parsed.collections)
      ? (Array.from(
          new Set(
            parsed.collections
              .map((c: unknown) => String(c || "").trim())
              .filter((c: string) => c.length > 0 && c.length <= 40)
          )
        ).slice(0, 8) as string[])
      : [];
    // Prefer groups detected in the prompt (e.g. "cele/meye" → Boys/Girls);
    // map the model's own group names onto them by position.
    const collections = hints.collections.length ? hints.collections : modelCollections;
    const remap = (c: string): string | undefined => {
      if (collections.includes(c)) return c;
      const idx = modelCollections.indexOf(c);
      return idx >= 0 && idx < collections.length ? collections[idx] : undefined;
    };

    // Respect an explicit product count even if the model drifts.
    const wanted = detectItemCount(safePrompt);
    const rawItems = parsed.items.slice(0, wanted ?? MAX_ITEMS);

    return {
      id: `app-${Date.now()}`,
      slug: slugify(title),
      title,
      tagline:
        String(parsed.tagline || safePrompt.slice(0, 80)).trim() ||
        "Order online with bKash or cash on delivery",
      category: String(parsed.category || "Local Commerce").trim(),
      location,
      bkashNumber: phones.bkashNumber,
      whatsappNumber: phones.whatsappNumber,
      themePreset,
      primaryColor,
      layoutMode,
      deliveryNote: String(parsed.deliveryNote || "Fast local delivery & Steadfast nationwide").trim(),
      createdAt: new Date().toISOString(),
      collections,
      items: rawItems.map(
        (
          item: {
            name?: unknown;
            description?: unknown;
            price?: unknown;
            groupPrice?: unknown;
            minGroupSize?: unknown;
            badge?: unknown;
            collection?: unknown;
          },
          i: number
        ) => {
          const price = Math.max(1, Math.round(Number(item.price) || 500));
          const rawGroup = Math.max(1, Math.round(Number(item.groupPrice) || price * 0.85));
          const collection = String(item.collection || "").trim();
          return {
            id: `item-${Date.now()}-${i}`,
            name: String(item.name || `Item ${i + 1}`).trim(),
            description: String(item.description || "Available for solo or squad order").trim(),
            price,
            groupPrice: Math.min(price, rawGroup),
            minGroupSize: Math.max(2, Math.round(Number(item.minGroupSize) || 2)),
            badge: item.badge ? String(item.badge).trim() || undefined : undefined,
            collection: collection ? remap(collection) : undefined,
          };
        }
      ),
    };
  } catch (err) {
    console.error("Gemini unavailable, using offline compiler:", err);
    return compileLocally(safePrompt, bkashNumber);
  }
}
