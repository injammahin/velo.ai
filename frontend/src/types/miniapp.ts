export type ThemePreset =
  | "minimal_warm"
  | "street_food"
  | "dark_tech"
  | "festive_emerald";

export type LayoutMode = "grid" | "list";

export interface CatalogItem {
  id: string;
  name: string;
  description: string;
  price: number;
  groupPrice: number;
  minGroupSize: number;
  badge?: string;
  imageUrl?: string;
  images?: string[];
  inStock?: boolean;
  /** Product group, e.g. "Boys" or "Girls" */
  collection?: string;
}

export interface MiniAppConfig {
  id: string;
  slug: string;
  ownerEmail?: string;
  ownerName?: string;
  title: string;
  tagline: string;
  category: string;
  location: string;
  bkashNumber: string;
  whatsappNumber: string;
  themePreset: ThemePreset;
  primaryColor: string;
  layoutMode: LayoutMode;
  deliveryNote: string;
  items: CatalogItem[];
  createdAt: string;
  themeColor?: string;
  accentColor?: string;
  deliveryFeeInsideDhaka?: number;
  deliveryFeeOutsideDhaka?: number;
  groupBuyEnabled?: boolean;
  setupCompleted?: boolean;
  /** Product groups detected from the prompt, e.g. ["Boys", "Girls"] */
  collections?: string[];
  /** Storefront template id (see lib/store-templates.ts) */
  template?: string;
  /** Categories with optional image (names mirror `collections`) */
  categories?: ShopCategory[];
  /** Owner-uploaded shop logo / cover image */
  logoUrl?: string | null;
  coverUrl?: string | null;
}

export interface ShopCategory {
  name: string;
  imageUrl?: string | null;
}

export interface TeamBuySession {
  id: string;
  slug: string;
  itemId: string;
  itemName: string;
  regularPrice: number;
  groupPrice: number;
  targetSize: number;
  members: { name: string; phone: string; joinedAt: string }[];
  status: "open" | "unlocked";
  expiresAt: string;
}

export interface OrderRecord {
  id: string;
  orderCode: string;
  slug: string;
  appTitle: string;
  buyerName: string;
  buyerPhone: string;
  deliveryAddress: string;
  items: { itemId: string; name: string; qty: number; unitPrice: number }[];
  totalAmount: number;
  paymentMethod: "bkash" | "cod";
  bkashTrxId?: string;
  paymentStatus: "pending_verification" | "paid" | "cod";
  courierTrackingId?: string;
  orderStatus: "new" | "confirmed" | "dispatched" | "delivered";
  teamBuyId?: string;
  createdAt: string;
}
