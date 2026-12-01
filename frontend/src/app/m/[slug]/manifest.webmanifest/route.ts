import { NextRequest, NextResponse } from "next/server";
import { getAppBySlug } from "@/lib/storage";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const app = getAppBySlug(slug);

  const forwardedProto = req.headers
    .get("x-forwarded-proto")
    ?.split(",")[0]
    ?.trim();
  const forwardedHost =
    req.headers.get("x-forwarded-host")?.split(",")[0]?.trim() ||
    req.headers.get("host")?.split(",")[0]?.trim();

  const origin = forwardedHost
    ? `${forwardedProto || "https"}://${forwardedHost}`
    : (process.env.NEXT_PUBLIC_BASE_URL || "").replace(/\/+$/, "");

  const startUrl = origin ? `${origin}/m/${slug}` : `/m/${slug}`;

  const manifest = {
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

  return NextResponse.json(manifest, {
    headers: {
      "Content-Type": "application/manifest+json; charset=utf-8",
    },
  });
}
