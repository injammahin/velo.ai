import type { Metadata } from "next";
import { headers } from "next/headers";
import type { CatalogItem, MiniAppConfig } from "@/types/miniapp";
import { productPath, shopPath } from "@/lib/share-links";

/** Public base URL of the site (env override, else from the request). */
export async function getSiteUrl(): Promise<string> {
  const env = process.env.NEXT_PUBLIC_SITE_URL || process.env.NEXTAUTH_URL;
  if (env && !/localhost|127\.0\.0\.1/.test(env)) return env.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") || h.get("host") || "localhost:3001";
  const proto = h.get("x-forwarded-proto") || (/localhost|127\.0\.0\.1/.test(host) ? "http" : "https");
  return `${proto}://${host}`;
}

const money = (n: number) => `৳${Math.round(n).toLocaleString("en-IN")}`;

export async function shopMetadata(app: MiniAppConfig): Promise<Metadata> {
  const base = await getSiteUrl();
  const url = `${base}${shopPath(app.slug)}`;
  const image = `${base}/api/og?shop=${encodeURIComponent(app.slug)}`;
  const description = `${app.tagline} · ${app.items.length} products · Order with bKash or Cash on Delivery${
    app.location ? ` · ${app.location}` : ""
  }`;
  return {
    title: `${app.title} — Shop online`,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      url,
      siteName: app.title,
      title: app.title,
      description,
      images: [{ url: image, width: 1200, height: 630, alt: app.title }],
    },
    twitter: { card: "summary_large_image", title: app.title, description, images: [image] },
  };
}

export async function productMetadata(app: MiniAppConfig, item: CatalogItem): Promise<Metadata> {
  const base = await getSiteUrl();
  const url = `${base}${productPath(app.slug, app.items, item)}`;
  const image = `${base}/api/og?shop=${encodeURIComponent(app.slug)}&item=${encodeURIComponent(item.id)}`;
  const title = `${item.name} — ${money(item.price)} | ${app.title}`;
  const description = [
    item.description,
    item.groupPrice < item.price ? `Squad price ${money(item.groupPrice)}.` : "",
    "Order with bKash or Cash on Delivery.",
  ]
    .filter(Boolean)
    .join(" ");
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      url,
      siteName: app.title,
      title,
      description,
      images: [{ url: image, width: 1200, height: 630, alt: item.name }],
    },
    twitter: { card: "summary_large_image", title, description, images: [image] },
    other: {
      "product:price:amount": String(item.price),
      "product:price:currency": "BDT",
    },
  };
}
