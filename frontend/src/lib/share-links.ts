/**
 * Short, readable share links.
 *   Shop:      /{shop-slug}                    e.g. /rina-boutique-482
 *   Product:   /{shop-slug}/{product-slug}     e.g. /rina-boutique-482/red-katan-saree
 *   Checkout:  /{shop-slug}/{product-slug}?buy=1   (opens straight into checkout)
 *
 * Product slugs are derived from the product name (unique within the shop).
 * Old /m/... links and item ids keep working.
 */
import type { CatalogItem } from "@/types/miniapp";

export function slugifyName(name: string): string {
  const s = name
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9ঀ-৿]+/g, "-") // keep Bangla letters
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/g, "");
  return s || "item";
}

/** id → unique slug for every product in a shop (stable by list order). */
export function productSlugMap(items: CatalogItem[]): Map<string, string> {
  const used = new Map<string, number>();
  const out = new Map<string, string>();
  for (const it of items) {
    const base = slugifyName(it.name);
    const n = (used.get(base) || 0) + 1;
    used.set(base, n);
    out.set(it.id, n === 1 ? base : `${base}-${n}`);
  }
  return out;
}

export function productSlug(items: CatalogItem[], item: CatalogItem): string {
  return productSlugMap(items).get(item.id) || slugifyName(item.name);
}

/** Find a product by its short slug (or, for old links, by its id). */
export function findItemBySlug(items: CatalogItem[], slug: string): CatalogItem | undefined {
  const decoded = decodeURIComponent(slug).toLowerCase();
  const map = productSlugMap(items);
  for (const it of items) {
    if (map.get(it.id) === decoded) return it;
  }
  return items.find((i) => i.id === slug);
}

export function shopPath(shopSlug: string) {
  return `/${shopSlug}`;
}

export function productPath(shopSlug: string, items: CatalogItem[], item: CatalogItem, opts?: { checkout?: boolean }) {
  return `/${shopSlug}/${productSlug(items, item)}${opts?.checkout ? "?buy=1" : ""}`;
}
