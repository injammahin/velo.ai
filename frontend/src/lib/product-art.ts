export type ArtPresetType =
  | "chocolate_cake"
  | "red_velvet"
  | "cupcakes"
  | "mango_jar"
  | "sharee"
  | "gadget";

export function makeProductIllustration(
  type: ArtPresetType,
  label: string
): string {
  const configs: Record<
    ArtPresetType,
    { bg1: string; bg2: string; icon: string }
  > = {
    chocolate_cake: {
      bg1: "#3E1F14",
      bg2: "#6F3724",
      icon: `<ellipse cx="160" cy="145" rx="75" ry="20" fill="#F8FAFC" opacity="0.9"/>
             <rect x="98" y="92" width="124" height="50" rx="10" fill="#4A2518"/>
             <path d="M98 102 Q115 118 130 104 Q145 120 160 104 Q175 120 190 104 Q205 118 222 102 L222 92 Q222 84 212 84 L108 84 Q98 84 98 92 Z" fill="#2A120A"/>
             <circle cx="142" cy="78" r="8" fill="#E11D48"/>
             <circle cx="160" cy="75" r="9" fill="#BE123C"/>
             <circle cx="178" cy="78" r="8" fill="#E11D48"/>`,
    },
    red_velvet: {
      bg1: "#881337",
      bg2: "#BE123C",
      icon: `<ellipse cx="160" cy="145" rx="75" ry="20" fill="#FFFFFF" opacity="0.92"/>
             <rect x="100" y="90" width="120" height="52" rx="10" fill="#9F1239"/>
             <rect x="100" y="110" width="120" height="10" fill="#FFFBEB"/>
             <path d="M100 94 C100 84 220 84 220 94 L220 100 L100 100 Z" fill="#FFFBEB"/>
             <path d="M160 66 C152 56 138 62 145 73 L160 85 L175 73 C182 62 168 56 160 66 Z" fill="#F43F5E"/>`,
    },
    cupcakes: {
      bg1: "#003B7A",
      bg2: "#0066CC",
      icon: `<polygon points="105,115 145,115 138,148 112,148" fill="#0052A5"/>
             <path d="M102 115 C102 92 148 92 148 115 Z" fill="#F472B6"/>
             <circle cx="125" cy="91" r="6" fill="#E11D48"/>
             <polygon points="175,115 215,115 208,148 182,148" fill="#0052A5"/>
             <path d="M172 115 C172 92 218 92 218 115 Z" fill="#FBBF24"/>
             <circle cx="195" cy="91" r="6" fill="#E11D48"/>`,
    },
    mango_jar: {
      bg1: "#B45309",
      bg2: "#F59E0B",
      icon: `<rect x="122" y="75" width="76" height="72" rx="14" fill="#FFFFFF" opacity="0.92"/>
             <rect x="126" y="112" width="68" height="30" rx="8" fill="#F59E0B"/>
             <rect x="126" y="95" width="68" height="16" fill="#FEF3C7"/>
             <rect x="118" y="66" width="84" height="12" rx="6" fill="#0052A5"/>`,
    },
    sharee: {
      bg1: "#065F46",
      bg2: "#059669",
      icon: `<path d="M115 65 L205 65 L220 148 L100 148 Z" fill="#047857" stroke="#FCD34D" stroke-width="4"/>
             <line x1="112" y1="135" x2="208" y2="135" stroke="#FBBF24" stroke-width="6"/>
             <circle cx="160" cy="102" r="16" fill="none" stroke="#FDE68A" stroke-width="3"/>`,
    },
    gadget: {
      bg1: "#0F172A",
      bg2: "#1E3A8A",
      icon: `<rect x="135" y="55" width="50" height="105" rx="12" fill="#334155"/>
             <rect x="126" y="76" width="68" height="64" rx="16" fill="#0F172A" stroke="#38BDF8" stroke-width="3"/>
             <text x="160" y="113" text-anchor="middle" fill="#38BDF8" font-family="Inter, sans-serif" font-weight="800" font-size="16">12:15</text>`,
    },
  };

  const safeLabel = (label || "Featured Product")
    .replace(/[<>&"']/g, "")
    .slice(0, 30);
  const c = configs[type] || configs.chocolate_cake;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="210" viewBox="0 0 320 210">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${c.bg1}"/>
        <stop offset="100%" stop-color="${c.bg2}"/>
      </linearGradient>
    </defs>
    <rect width="320" height="210" fill="url(#g)"/>
    <circle cx="275" cy="35" r="55" fill="#FFFFFF" opacity="0.06"/>
    <circle cx="40" cy="180" r="65" fill="#FFFFFF" opacity="0.06"/>
    ${c.icon}
    <rect x="16" y="168" width="288" height="26" rx="8" fill="#000000" opacity="0.34"/>
    <text x="160" y="185" text-anchor="middle" fill="#FFFFFF" font-family="Inter, sans-serif" font-weight="600" font-size="11">${safeLabel}</text>
  </svg>`;
  return "data:image/svg+xml;utf8," + encodeURIComponent(svg);
}

export const PHOTO_PRESETS = [
  {
    id: "chocolate_cake" as ArtPresetType,
    name: "Chocolate Fudge",
    url: makeProductIllustration("chocolate_cake", "Belgian Chocolate Cake"),
  },
  {
    id: "red_velvet" as ArtPresetType,
    name: "Red Velvet",
    url: makeProductIllustration("red_velvet", "Cream Cheese Red Velvet"),
  },
  {
    id: "cupcakes" as ArtPresetType,
    name: "Cupcake Box",
    url: makeProductIllustration("cupcakes", "Assorted Cupcakes (6 Pcs)"),
  },
  {
    id: "mango_jar" as ArtPresetType,
    name: "Dessert / Food",
    url: makeProductIllustration("mango_jar", "Special Feast / Dessert"),
  },
  {
    id: "sharee" as ArtPresetType,
    name: "Jamdani Sharee",
    url: makeProductIllustration("sharee", "Handloom Jamdani Sharee"),
  },
  {
    id: "gadget" as ArtPresetType,
    name: "Smart Watch",
    url: makeProductIllustration("gadget", "AMOLED Smart Watch"),
  },
];

export function getDefaultProductImage(
  category: string,
  title: string
): string {
  const lower = `${category} ${title}`.toLowerCase();
  if (/red velvet|velvet/.test(lower)) {
    return makeProductIllustration("red_velvet", title);
  }
  if (/cupcake|muffin|box/.test(lower)) {
    return makeProductIllustration("cupcakes", title);
  }
  if (/cake|chocolate|fudge|bakery|pastry/.test(lower)) {
    return makeProductIllustration("chocolate_cake", title);
  }
  if (/sharee|saree|panjabi|jamdani|fashion|boutique|dress/.test(lower)) {
    return makeProductIllustration("sharee", title);
  }
  if (/watch|gadget|tech|earbud|phone|coach|batch|course|physics/.test(lower)) {
    return makeProductIllustration("gadget", title);
  }
  return makeProductIllustration("mango_jar", title);
}

export function getProductGallery(
  item: {
    name: string;
    imageUrl?: string;
    images?: string[];
  },
  category: string
): string[] {
  const custom = [
    ...(item.imageUrl ? [item.imageUrl] : []),
    ...(Array.isArray(item.images) ? item.images : []),
  ].filter(Boolean);
  const uniqueCustom = Array.from(new Set(custom));
  if (uniqueCustom.length > 0) return uniqueCustom;

  const primary = getDefaultProductImage(category, item.name);
  const extras = PHOTO_PRESETS.slice(0, 3)
    .map((p) => p.url)
    .filter((u) => u !== primary);
  return [primary, ...extras].slice(0, 3);
}
