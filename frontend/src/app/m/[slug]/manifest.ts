import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { getAppBySlug } from "@/lib/storage";

export const dynamic = "force-dynamic";

export default async function manifest({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<MetadataRoute.Manifest> {
  const { slug } = await params;
  const app = getAppBySlug(slug);
  const reqHeaders = await headers();

  const forwardedProto = reqHeaders.get("x-forwarded-proto")?.split(",")[0]?.trim();
  const forwardedHost =
    reqHeaders.get("x-forwarded-host")?.split(",")[0]?.trim() ||
    reqHeaders.get("host")?.split(",")[0]?.trim();

  const origin = forwardedHost
    ? `${forwardedProto || "https"}://${forwardedHost}`
    : (process.env.NEXT_PUBLIC_BASE_URL || "").replace(/\/+$/, "");

  const startUrl = origin ? `${origin}/m/${slug}` : `/m/${slug}`;

  return {
    id: `/m/${slug}`,
    name: app?.title || "Velo Mini-App",
    short_name: (app?.title || "MiniApp").slice(0, 14),
    description: app?.tagline || "Instant Social Commerce Mini-App",
    start_url: startUrl,
    scope: `/m/${slug}`,
    display: "standalone",
    background_color: "#ffffff",
    theme_color: app?.primaryColor || "#e11d48",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
