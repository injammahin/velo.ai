import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { fetchAppDetailFromLaravel } from "@/lib/laravel-api";
import { productMetadata } from "@/lib/seo";
import { findItemBySlug } from "@/lib/share-links";
import ProductDetailView from "@/components/ProductDetailView";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ slug: string; product: string }>; searchParams: Promise<{ buy?: string }> };

/** Short product link: /{shop-slug}/{product-slug}   (?buy=1 opens checkout directly) */
export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug, product } = await params;
  const { app } = await fetchAppDetailFromLaravel(slug);
  const item = app ? findItemBySlug(app.items, product) : undefined;
  return app && item ? productMetadata(app, item) : { title: "Product not found — Velo" };
}

export default async function ShortProductPage({ params, searchParams }: Params) {
  const { slug, product } = await params;
  const { buy } = await searchParams;
  const { app } = await fetchAppDetailFromLaravel(slug);
  if (!app) notFound();
  const item = findItemBySlug(app.items, product);
  if (!item) notFound();
  const relatedItems = app.items.filter((i) => i.id !== item.id).slice(0, 4);
  return <ProductDetailView app={app} item={item} relatedItems={relatedItems} autoCheckout={buy === "1"} />;
}
