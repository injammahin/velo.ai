import { GoogleGenAI, Type } from "@google/genai";
import { LayoutMode, MiniAppConfig, ThemePreset } from "@/types/miniapp";

const VALID_THEMES: ThemePreset[] = [
  "minimal_warm",
  "street_food",
  "dark_tech",
  "festive_emerald",
];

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

function detectLocation(prompt: string): string {
  const enMatch = prompt.match(
    /(uttara|mirpur|dhanmondi|gulshan|banani|mohammadpur|sylhet|chattogram|dhaka|bashundhara)/i
  );
  if (enMatch) {
    return `${enMatch[1][0].toUpperCase()}${enMatch[1].slice(1)}, Bangladesh`;
  }
  const bnMap: Record<string, string> = {
    উত্তরা: "Uttara, Bangladesh",
    মিরপুর: "Mirpur, Bangladesh",
    ধানমন্ডি: "Dhanmondi, Bangladesh",
    গুলশান: "Gulshan, Bangladesh",
    বনানী: "Banani, Bangladesh",
    মোহাম্মদপুর: "Mohammadpur, Bangladesh",
    সিলেট: "Sylhet, Bangladesh",
    চট্টগ্রাম: "Chattogram, Bangladesh",
    বসুন্ধরা: "Bashundhara, Bangladesh",
    ঢাকা: "Dhaka, Bangladesh",
  };
  for (const [bn, en] of Object.entries(bnMap)) {
    if (prompt.includes(bn)) return en;
  }
  return "Dhaka, Bangladesh";
}

function compileLocally(prompt: string, rawBkash: string): MiniAppConfig {
  const safePrompt = (prompt || "Local Storefront").trim() || "Local Storefront";
  const lower = safePrompt.toLowerCase();
  const { bkashNumber, whatsappNumber } = normalizePhoneNumbers(rawBkash);

  const isFood =
    /cake|biryani|kacchi|tehari|food|khabar|pizza|burger|bakery|kitchen|কেক|বিরিয়ানি|কাচ্চি|তেহারি|খাবার|পিঠা|মিষ্টি/.test(
      lower
    ) || /কেক|বিরিয়ানি|কাচ্চি|তেহারি|খাবার|পিঠা|মিষ্টি/.test(safePrompt);

  const isTutor =
    /tutor|coaching|batch|course|porai|exam|math|english|কোচিং|ব্যাচ|পড়াই|টিউশন|কোর্স/.test(
      lower
    ) || /কোচিং|ব্যাচ|পড়াই|টিউশন|কোর্স/.test(safePrompt);

  const isFashion =
    /panjabi|saree|dress|clothing|fashion|boutique|hijab|পাঞ্জাবি|শাড়ি|জামা|পোশাক|বুটিক/.test(
      lower
    ) || /পাঞ্জাবি|শাড়ি|জামা|পোশাক|বুটিক/.test(safePrompt);

  const location = detectLocation(safePrompt);
  const area = location.split(",")[0];

  if (isTutor) {
    const title = `${area} Smart Coaching & Batch`;
    return {
      id: `app-${Date.now()}`,
      slug: slugify(title),
      title,
      tagline:
        "Interactive live batches, weekly model tests & instant bKash seat booking",
      category: "Education & Coaching",
      location,
      bkashNumber,
      whatsappNumber,
      themePreset: "festive_emerald",
      primaryColor: "#059669",
      layoutMode: "list",
      deliveryNote:
        "Instant WhatsApp class link & PDF lecture sheet after bKash confirmation",
      createdAt: new Date().toISOString(),
      items: [
        {
          id: "course-1",
          name: "Monthly Intensive Batch (12 Live Classes)",
          description:
            "Includes printed notes, weekly exam & 1-on-1 doubt solving",
          price: 2000,
          groupPrice: 1500,
          minGroupSize: 3,
          badge: "Squad Discount",
        },
        {
          id: "course-2",
          name: "Crash Revision & Model Test Bundle",
          description: "Complete syllabus recap with 10 solved exam papers",
          price: 1200,
          groupPrice: 900,
          minGroupSize: 2,
          badge: "Popular",
        },
      ],
    };
  }

  if (isFashion) {
    const title = `${area} Signature Boutique`;
    return {
      id: `app-${Date.now()}`,
      slug: slugify(title),
      title,
      tagline:
        "Curated Bangladeshi craftsmanship — direct order via bKash or COD",
      category: "Fashion & Lifestyle",
      location,
      bkashNumber,
      whatsappNumber,
      themePreset: "minimal_warm",
      primaryColor: "#7c3aed",
      layoutMode: "grid",
      deliveryNote:
        "Inside Dhaka 24h delivery (৳70) | Nationwide Steadfast Courier (৳120)",
      createdAt: new Date().toISOString(),
      items: [
        {
          id: "fash-1",
          name: "Premium Cotton Embroidered Panjabi",
          description:
            "Breathable 100% combed cotton, all sizes (M, L, XL) available",
          price: 1650,
          groupPrice: 1350,
          minGroupSize: 2,
          badge: "Team Offer",
        },
        {
          id: "fash-2",
          name: "Handloom Jamdani Motif Saree",
          description: "Lightweight festive weave with matching blouse piece",
          price: 2800,
          groupPrice: 2350,
          minGroupSize: 2,
          badge: "Limited Edition",
        },
      ],
    };
  }

  const title = isFood
    ? `${area} Homemade Kitchen & Bakery`
    : `${area} Express Storefront`;

  return {
    id: `app-${Date.now()}`,
    slug: slugify(title),
    title,
    tagline: safePrompt.slice(0, 95),
    category: isFood ? "Food & Bakery" : "Local Commerce",
    location,
    bkashNumber,
    whatsappNumber,
    themePreset: isFood ? "minimal_warm" : "street_food",
    primaryColor: "#028192",
    layoutMode: "grid",
    deliveryNote: `Fast local delivery around ${area} & Steadfast nationwide`,
    createdAt: new Date().toISOString(),
    items: [
      {
        id: "item-1",
        name: isFood
          ? "Signature Custom Cake / Special Box"
          : "Featured Starter Package",
        description:
          "Prepared fresh on order with quality guarantee & instant confirmation",
        price: 850,
        groupPrice: 680,
        minGroupSize: 3,
        badge: "20% Team Buy",
      },
      {
        id: "item-2",
        name: isFood ? "Family Feast Combo Pack" : "Value Combo Bundle",
        description:
          "Best value bundle for friends, office teams & family gatherings",
        price: 1450,
        groupPrice: 1150,
        minGroupSize: 3,
        badge: "Bestseller",
      },
      {
        id: "item-3",
        name: isFood ? "Mini Treat / Trial Pack" : "Express Trial Pack",
        description: "Quick single-serve option with fast dispatch",
        price: 450,
        groupPrice: 360,
        minGroupSize: 2,
      },
    ],
  };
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

  try {
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `You are Velo Mini-App Compiler. Convert this merchant's business description (which may be in Bengali, Banglish, or English) into a structured JSON storefront configuration tailored for Bangladesh (prices in BDT).
Merchant prompt: "${safePrompt.replace(/"/g, '\\"')}"
Merchant bKash number: "${bkashNumber || "01700000000"}"`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            tagline: { type: Type.STRING },
            category: { type: Type.STRING },
            location: { type: Type.STRING },
            themePreset: {
              type: Type.STRING,
              enum: [
                "minimal_warm",
                "street_food",
                "dark_tech",
                "festive_emerald",
              ],
            },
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
                },
                required: [
                  "name",
                  "description",
                  "price",
                  "groupPrice",
                  "minGroupSize",
                ],
              },
            },
          },
          required: [
            "title",
            "tagline",
            "category",
            "location",
            "themePreset",
            "primaryColor",
            "layoutMode",
            "deliveryNote",
            "items",
          ],
        },
      },
    });

    const rawText = (response.text || "{}")
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/```$/i, "")
      .trim();
    const parsed = JSON.parse(rawText);

    if (
      !parsed ||
      typeof parsed !== "object" ||
      !Array.isArray(parsed.items) ||
      parsed.items.length === 0
    ) {
      return compileLocally(safePrompt, bkashNumber);
    }

    const phones = normalizePhoneNumbers(bkashNumber);
    const title = String(parsed.title || "Velo Shop").trim() || "Velo Shop";
    const themePreset: ThemePreset = VALID_THEMES.includes(parsed.themePreset)
      ? parsed.themePreset
      : "minimal_warm";
    const layoutMode: LayoutMode =
      parsed.layoutMode === "list" ? "list" : "grid";
    const primaryColor = /^#[0-9a-fA-F]{6}$/.test(String(parsed.primaryColor || ""))
      ? String(parsed.primaryColor)
      : "#028192";

    return {
      id: `app-${Date.now()}`,
      slug: slugify(title),
      title,
      tagline:
        String(parsed.tagline || safePrompt.slice(0, 95)).trim() ||
        "Instant Social Commerce Mini-App",
      category: String(parsed.category || "Local Commerce").trim(),
      location: String(parsed.location || "Dhaka, Bangladesh").trim(),
      bkashNumber: phones.bkashNumber,
      whatsappNumber: phones.whatsappNumber,
      themePreset,
      primaryColor,
      layoutMode,
      deliveryNote:
        String(
          parsed.deliveryNote || "Fast local delivery & Steadfast nationwide"
        ).trim(),
      createdAt: new Date().toISOString(),
      items: parsed.items.slice(0, 10).map(
        (
          item: {
            name?: unknown;
            description?: unknown;
            price?: unknown;
            groupPrice?: unknown;
            minGroupSize?: unknown;
            badge?: unknown;
          },
          i: number
        ) => {
          const price = Math.max(1, Math.round(Number(item.price) || 500));
          const rawGroup = Math.max(
            1,
            Math.round(Number(item.groupPrice) || Math.round(price * 0.8))
          );
          return {
            id: `item-${Date.now()}-${i}`,
            name: String(item.name || `Item ${i + 1}`).trim(),
            description: String(
              item.description || "Available for solo or squad order"
            ).trim(),
            price,
            groupPrice: Math.min(price, rawGroup),
            minGroupSize: Math.max(2, Math.round(Number(item.minGroupSize) || 3)),
            badge: item.badge ? String(item.badge).trim() : "Team Deal",
          };
        }
      ),
    };
  } catch (err) {
    console.error("Gemini API fallback triggered:", err);
    return compileLocally(safePrompt, bkashNumber);
  }
}
