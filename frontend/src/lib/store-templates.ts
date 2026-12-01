/**
 * Storefront templates. Each template = palette + typography + layout pieces.
 * The storefront reads the layout flags; colours are applied as CSS variables
 * (see `templateCssVars` and the `.store-theme` rules in globals.css).
 */

export type HeaderStyle = "location" | "brand" | "greeting";
export type HeroStyle = "promo" | "banner" | "editorial" | "none";
export type CategoryStyle = "tiles" | "circles" | "pills" | "none";
export type CardStyle = "soft" | "minimal" | "overlay" | "tall" | "list";
export type NavStyle = "fab" | "bar" | "pill";
export type FontStyle = "sans" | "serif" | "display";
export type ShapeStyle = "round" | "soft" | "sharp";

export interface StoreTemplate {
  id: string;
  name: string;
  description: string;
  /** Suggested business types, shown as a hint in the picker. */
  bestFor: string;
  dark: boolean;
  font: FontStyle;
  shape: ShapeStyle;
  colors: {
    bg: string; // page background (any CSS background)
    surface: string; // cards
    surfaceBorder: string;
    header: string; // sticky header background
    promo: string; // promo banner background
    sheet: string; // dialogs / bottom sheets
    input: string; // inputs & chips
    text: string;
    text2: string;
    muted: string;
    accent: string; // default brand colour (owner can override)
  };
  layout: {
    header: HeaderStyle;
    hero: HeroStyle;
    categories: CategoryStyle;
    card: CardStyle;
    nav: NavStyle;
    deals: boolean;
  };
}

type Palette = Omit<StoreTemplate["colors"], "accent">;

const light = (bg: string, tint: string, text = "#0F172A"): Palette => ({
  bg,
  surface: "rgba(255,255,255,0.86)",
  surfaceBorder: "rgba(255,255,255,0.95)",
  header: `color-mix(in srgb, ${tint} 80%, transparent)`,
  promo: `linear-gradient(120deg, ${tint} 0%, #ffffff 120%)`,
  sheet: "rgba(255,255,255,0.94)",
  input: "#ffffff",
  text,
  text2: "#334155",
  muted: "#64748B",
});

const dark = (bg: string, surface: string, text = "#F8FAFC"): Palette => ({
  bg,
  surface,
  surfaceBorder: "rgba(255,255,255,0.08)",
  header: `color-mix(in srgb, ${surface} 85%, transparent)`,
  promo: `linear-gradient(135deg, ${surface} 0%, rgba(255,255,255,0.06) 100%)`,
  sheet: "rgba(20,20,24,0.96)",
  input: "rgba(255,255,255,0.06)",
  text,
  text2: "#CBD5E1",
  muted: "#94A3B8",
});

export const STORE_TEMPLATES: StoreTemplate[] = [
  {
    id: "fresh-mint",
    name: "Fresh Mint",
    description: "Soft mint & peach, friendly tiles",
    bestFor: "Grocery · Bakery · Everyday",
    dark: false,
    font: "sans",
    shape: "round",
    colors: {
      ...light(
        "radial-gradient(40rem 30rem at 0% 0%, rgba(218,241,222,.9), transparent 65%), radial-gradient(40rem 32rem at 100% 100%, rgba(253,222,200,.55), transparent 65%), linear-gradient(165deg,#daf1de,#f3f7f0 50%,#fbf2ea)",
        "#DAF1DE"
      ),
      accent: "#235347",
    },
    layout: { header: "location", hero: "promo", categories: "tiles", card: "soft", nav: "fab", deals: true },
  },
  {
    id: "midnight-gold",
    name: "Midnight Gold",
    description: "Black & gold luxury, elegant serif",
    bestFor: "Jewellery · Perfume · Premium",
    dark: true,
    font: "serif",
    shape: "soft",
    colors: { ...dark("#0E0F12", "#17181D"), accent: "#D4A857" },
    layout: { header: "brand", hero: "editorial", categories: "pills", card: "overlay", nav: "pill", deals: false },
  },
  {
    id: "blush-boutique",
    name: "Blush Boutique",
    description: "Rose blush, tall fashion cards",
    bestFor: "Fashion · Boutique · Beauty",
    dark: false,
    font: "serif",
    shape: "round",
    colors: { ...light("linear-gradient(170deg,#F8E4E6,#F3D7DC 60%,#EBD3DB)", "#F4D9DE", "#4A1526"), text2: "#6B2D3F", muted: "#8E5C6B", accent: "#9B2C4B" },
    layout: { header: "brand", hero: "editorial", categories: "circles", card: "tall", nav: "pill", deals: false },
  },
  {
    id: "ocean-breeze",
    name: "Ocean Breeze",
    description: "Cool aqua, airy & calm",
    bestFor: "Electronics · Pharmacy · Services",
    dark: false,
    font: "sans",
    shape: "round",
    colors: { ...light("linear-gradient(170deg,#E0F2FE,#F0F9FF 55%,#ECFEFF)", "#CFEFFC"), accent: "#0E7490" },
    layout: { header: "location", hero: "promo", categories: "circles", card: "soft", nav: "fab", deals: true },
  },
  {
    id: "sunset-feast",
    name: "Sunset Feast",
    description: "Bold orange banner, appetising",
    bestFor: "Restaurant · Fast food · Café",
    dark: false,
    font: "display",
    shape: "round",
    colors: { ...light("linear-gradient(170deg,#FFF3E6,#FFF8F1 60%,#FFFFFF)", "#FFE4CC"), accent: "#EA580C" },
    layout: { header: "greeting", hero: "banner", categories: "circles", card: "soft", nav: "fab", deals: true },
  },
  {
    id: "mono-minimal",
    name: "Mono Minimal",
    description: "Black & white, gallery-clean",
    bestFor: "Skincare · Lifestyle · Design",
    dark: false,
    font: "sans",
    shape: "soft",
    colors: { ...light("#F1F1F1", "#E7E7E7", "#111111"), surface: "#FFFFFF", surfaceBorder: "#FFFFFF", accent: "#111111" },
    layout: { header: "brand", hero: "editorial", categories: "pills", card: "minimal", nav: "bar", deals: false },
  },
  {
    id: "forest-market",
    name: "Forest Market",
    description: "Fresh green banner & chips",
    bestFor: "Organic · Grocery · Food",
    dark: false,
    font: "sans",
    shape: "round",
    colors: { ...light("#F6F8F5", "#E3F1E5"), surface: "#FFFFFF", surfaceBorder: "#EEF2EE", accent: "#1B7F3B" },
    layout: { header: "greeting", hero: "banner", categories: "pills", card: "soft", nav: "fab", deals: true },
  },
  {
    id: "warm-ember",
    name: "Warm Ember",
    description: "Dark glass with glowing amber",
    bestFor: "Food · Night menu · Gaming",
    dark: true,
    font: "display",
    shape: "round",
    colors: {
      ...dark("radial-gradient(40rem 28rem at 50% -10%, rgba(234,88,12,.35), transparent 60%), linear-gradient(180deg,#1C110B,#120B07)", "rgba(255,255,255,0.06)"),
      header: "rgba(28,17,11,0.75)",
      accent: "#F59E0B",
    },
    layout: { header: "greeting", hero: "banner", categories: "circles", card: "overlay", nav: "pill", deals: true },
  },
  {
    id: "lavender-dream",
    name: "Lavender Dream",
    description: "Soft violet, gentle & modern",
    bestFor: "Gifts · Kids · Cosmetics",
    dark: false,
    font: "sans",
    shape: "round",
    colors: { ...light("linear-gradient(170deg,#EDE9FE,#F5F3FF 55%,#FDF4FF)", "#E4DCFD"), accent: "#7C3AED" },
    layout: { header: "location", hero: "promo", categories: "tiles", card: "soft", nav: "bar", deals: true },
  },
  {
    id: "royal-navy",
    name: "Royal Navy",
    description: "Trustworthy navy, clean list",
    bestFor: "Coaching · Services · B2B",
    dark: false,
    font: "serif",
    shape: "soft",
    colors: { ...light("#F4F6FB", "#E1E7F5", "#0B1B3F"), surface: "#FFFFFF", surfaceBorder: "#E8ECF5", accent: "#1E3A8A" },
    layout: { header: "brand", hero: "editorial", categories: "pills", card: "list", nav: "bar", deals: false },
  },
  {
    id: "peach-luxe",
    name: "Peach Luxe",
    description: "Champagne & peach, refined",
    bestFor: "Bridal · Jewellery · Salon",
    dark: false,
    font: "serif",
    shape: "round",
    colors: { ...light("linear-gradient(165deg,#FCEFE7,#FBF6F2 55%,#F7ECE4)", "#F7DFD0", "#3B2418"), text2: "#5C3D2E", muted: "#8C6B5C", accent: "#B07A5B" },
    layout: { header: "brand", hero: "editorial", categories: "tiles", card: "tall", nav: "pill", deals: false },
  },
  {
    id: "neon-night",
    name: "Neon Night",
    description: "Dark with electric cyan",
    bestFor: "Gadgets · Tech · Streetwear",
    dark: true,
    font: "display",
    shape: "soft",
    colors: { ...dark("radial-gradient(36rem 24rem at 100% 0%, rgba(34,211,238,.18), transparent 60%), #0A0B12", "#141623"), accent: "#22D3EE" },
    layout: { header: "brand", hero: "banner", categories: "pills", card: "overlay", nav: "pill", deals: true },
  },
  {
    id: "sakura",
    name: "Sakura",
    description: "Cherry pink, clean product grid",
    bestFor: "Beauty · Fashion · Gifts",
    dark: false,
    font: "sans",
    shape: "round",
    colors: { ...light("linear-gradient(170deg,#FFE4EA,#FFF5F7 55%,#FFFFFF)", "#FFDDE5"), accent: "#E11D48" },
    layout: { header: "location", hero: "promo", categories: "circles", card: "minimal", nav: "fab", deals: true },
  },
  {
    id: "desert-sand",
    name: "Desert Sand",
    description: "Warm beige & terracotta",
    bestFor: "Handicraft · Home decor · Café",
    dark: false,
    font: "display",
    shape: "round",
    colors: { ...light("linear-gradient(170deg,#F3E9DD,#F7F1EA 60%,#FBF8F4)", "#EBDCCB", "#3A2A1F"), text2: "#5A4535", muted: "#8A7362", accent: "#D9734E" },
    layout: { header: "location", hero: "promo", categories: "tiles", card: "soft", nav: "bar", deals: true },
  },
  {
    id: "charcoal-pro",
    name: "Charcoal Pro",
    description: "Graphite dark, ultra minimal",
    bestFor: "Menswear · Tech · Premium",
    dark: true,
    font: "sans",
    shape: "sharp",
    colors: { ...dark("#141416", "#1E1E22"), accent: "#F4F4F5" },
    layout: { header: "brand", hero: "editorial", categories: "pills", card: "minimal", nav: "pill", deals: false },
  },
  {
    id: "citrus-pop",
    name: "Citrus Pop",
    description: "Sunny yellow, playful & loud",
    bestFor: "Snacks · Juice · Kids",
    dark: false,
    font: "display",
    shape: "round",
    colors: { ...light("linear-gradient(170deg,#FEF9C3,#FFFBEB 55%,#FFFFFF)", "#FDF0A6", "#1C1917"), accent: "#EAB308" },
    layout: { header: "greeting", hero: "banner", categories: "circles", card: "soft", nav: "fab", deals: true },
  },
  {
    id: "teal-classic",
    name: "Teal Classic",
    description: "Classic teal with a tidy list",
    bestFor: "Pharmacy · Grocery · Services",
    dark: false,
    font: "sans",
    shape: "soft",
    colors: { ...light("linear-gradient(170deg,#E6F6F7,#F4FBFB 60%,#FFFFFF)", "#D3EFF1"), accent: "#0E8C99" },
    layout: { header: "location", hero: "promo", categories: "tiles", card: "list", nav: "bar", deals: true },
  },
  {
    id: "berry-market",
    name: "Berry Market",
    description: "Crisp white with berry red",
    bestFor: "Marketplace · Shoes · Bags",
    dark: false,
    font: "sans",
    shape: "soft",
    colors: { ...light("#FAFAFA", "#FDE2E7"), surface: "#FFFFFF", surfaceBorder: "#F1F1F3", accent: "#E11D48" },
    layout: { header: "location", hero: "banner", categories: "tiles", card: "soft", nav: "bar", deals: true },
  },
  {
    id: "olive-organic",
    name: "Olive Organic",
    description: "Earthy olive, natural serif",
    bestFor: "Organic · Honey · Tea",
    dark: false,
    font: "serif",
    shape: "round",
    colors: { ...light("linear-gradient(170deg,#EEEBDD,#F5F3EA 60%,#FAF9F4)", "#E3DFC8", "#2B2F1A"), text2: "#474C30", muted: "#767A5E", accent: "#5B6B2F" },
    layout: { header: "brand", hero: "editorial", categories: "circles", card: "tall", nav: "fab", deals: false },
  },
  {
    id: "cocoa-cafe",
    name: "Cocoa Café",
    description: "Coffee browns, cosy menu list",
    bestFor: "Café · Bakery · Sweets",
    dark: false,
    font: "serif",
    shape: "round",
    colors: { ...light("linear-gradient(170deg,#F3E8DC,#F8F2EB 60%,#FDFBF8)", "#EAD9C6", "#2E1D12"), text2: "#4E3626", muted: "#7E6553", accent: "#6B4226" },
    layout: { header: "greeting", hero: "promo", categories: "pills", card: "list", nav: "bar", deals: true },
  },
];

export const DEFAULT_TEMPLATE_ID = "fresh-mint";

export function getTemplate(id?: string | null): StoreTemplate {
  return STORE_TEMPLATES.find((t) => t.id === id) || STORE_TEMPLATES[0];
}

/* ---------------- colour helpers ---------------- */

function hexToRgb(hex: string): [number, number, number] | null {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function luminance(hex: string): number {
  const rgb = hexToRgb(hex);
  if (!rgb) return 0.3;
  const [r, g, b] = rgb.map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

const FONT_VAR: Record<FontStyle, string> = {
  sans: "var(--font-sans), var(--font-bangla), system-ui, sans-serif",
  serif: "var(--font-serif), Georgia, var(--font-bangla), serif",
  display: "var(--font-display), var(--font-sans), var(--font-bangla), sans-serif",
};

/** CSS custom properties for a template + (optional) owner accent override. */
export function templateCssVars(t: StoreTemplate, accentOverride?: string | null): Record<string, string> {
  const accent = accentOverride && hexToRgb(accentOverride) ? accentOverride : t.colors.accent;
  const lum = luminance(accent);
  const onAccent = lum > 0.5 ? "#111111" : "#FFFFFF";
  // Accent used for text/icons must stay readable on the page background.
  const accentText = t.dark
    ? lum < 0.08
      ? `color-mix(in srgb, ${accent} 45%, white)`
      : accent
    : lum > 0.45
    ? `color-mix(in srgb, ${accent} 55%, black)`
    : accent;
  return {
    "--t-bg": t.colors.bg,
    "--t-surface": t.colors.surface,
    "--t-surface-border": t.colors.surfaceBorder,
    "--t-header": t.colors.header,
    "--t-promo": t.colors.promo,
    "--t-sheet": t.colors.sheet,
    "--t-input": t.colors.input,
    "--t-text": t.colors.text,
    "--t-text-2": t.colors.text2,
    "--t-muted": t.colors.muted,
    "--t-accent": accent,
    "--t-on-accent": onAccent,
    "--t-accent-text": accentText,
    "--t-accent-soft": `color-mix(in srgb, ${accent} ${t.dark ? 22 : 12}%, transparent)`,
    "--t-heading-font": FONT_VAR[t.font],
    "--t-radius": t.shape === "sharp" ? "10px" : t.shape === "soft" ? "16px" : "22px",
  };
}
