import type { Metadata } from "next";
import { fetchAppDetailFromLaravel } from "@/lib/laravel-api";
import { shopMetadata } from "@/lib/seo";
import MiniAppPage from "../m/[slug]/page";

export const dynamic = "force-dynamic";

/** Short shop link: /{shop-slug}  (same page as /m/{shop-slug}) */
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const { app } = await fetchAppDetailFromLaravel(slug);
  return app ? shopMetadata(app) : { title: "Shop not found — Velo" };
}

export default MiniAppPage;
