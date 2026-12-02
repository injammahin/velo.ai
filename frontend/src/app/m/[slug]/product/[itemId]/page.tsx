import { notFound } from "next/navigation";
import { fetchAppDetailFromLaravel } from "@/lib/laravel-api";
import ProductDetailView from "@/components/ProductDetailView";
import type { Metadata } from "next";
import { productMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ slug: string; itemId: string }> }): Promise<Metadata> {
  const { slug, itemId } = await params;
  const { app } = await fetchAppDetailFromLaravel(slug);
  const item = app?.items.find((i) => i.id === itemId);
  return app && item ? productMetadata(app, item) : { title: "Product not found — Velo" };
}

export const dynamic = "force-dynamic";

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string; itemId: string }>;
}) {
  const { slug, itemId } = await params;
  const { app } = await fetchAppDetailFromLaravel(slug);

  if (!app) {
    notFound();
  }

  const item = app.items.find((i) => i.id === itemId);
  if (!item) {
    notFound();
  }

  const relatedItems = app.items.filter((i) => i.id !== itemId).slice(0, 4);

  return (
    <ProductDetailView app={app} item={item} relatedItems={relatedItems} />
  );
}
