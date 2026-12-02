/* eslint-disable @next/next/no-img-element */
import { ImageResponse } from "next/og";
import { NextRequest } from "next/server";
import fs from "fs/promises";
import path from "path";
import { fetchAppDetailFromLaravel, laravelFetch } from "@/lib/laravel-api";
import { getTemplate, luminance } from "@/lib/store-templates";
import { shopInitials } from "@/lib/shop-art";

export const runtime = "nodejs";

const W = 1200;
const H = 630;

type FontDef = { name: string; data: ArrayBuffer; weight: 500 | 600 | 700 | 800; style: "normal" };
let fontCache: FontDef[] | null = null;

async function loadFonts(): Promise<FontDef[]> {
  if (fontCache) return fontCache;
  const dir = path.join(process.cwd(), "public", "fonts", "og");
  const read = async (file: string) => {
    const buf = await fs.readFile(path.join(dir, file));
    return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer;
  };
  fontCache = [
    { name: "Inter", data: await read("inter-latin-500-normal.woff"), weight: 500, style: "normal" },
    { name: "Inter", data: await read("inter-latin-700-normal.woff"), weight: 700, style: "normal" },
    { name: "Inter", data: await read("inter-latin-800-normal.woff"), weight: 800, style: "normal" },
    // Bangla letters and the ৳ sign
    { name: "Hind", data: await read("hind-siliguri-bengali-600-normal.woff"), weight: 600, style: "normal" },
    { name: "Hind", data: await read("hind-siliguri-bengali-700-normal.woff"), weight: 700, style: "normal" },
  ];
  return fontCache;
}

/** Turn a product/cover image URL into something the renderer can draw (PNG/JPEG only). */
async function loadImage(url?: string | null): Promise<string | null> {
  if (!url) return null;
  try {
    let res: Response;
    if (url.startsWith("/api/uploads/")) {
      res = await laravelFetch(url);
    } else if (/^https?:\/\//.test(url)) {
      res = await fetch(url, { cache: "no-store" });
    } else {
      return null; // data:/svg placeholders → use the designed panel instead
    }
    if (!res.ok) return null;
    const type = (res.headers.get("content-type") || "").split(";")[0];
    if (!/^image\/(png|jpe?g|gif)$/.test(type)) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length > 4_000_000) return null;
    return `data:${type};base64,${buf.toString("base64")}`;
  } catch {
    return null;
  }
}

const money = (n: number) => `৳${Math.round(n).toLocaleString("en-IN")}`;

export async function GET(req: NextRequest) {
  const shopSlug = req.nextUrl.searchParams.get("shop") || "";
  const itemId = req.nextUrl.searchParams.get("item");
  const { app } = await fetchAppDetailFromLaravel(shopSlug);
  const fonts = await loadFonts();

  if (!app) {
    return new ImageResponse(
      (
        <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#DAF1DE", fontFamily: "Inter", fontSize: 64, fontWeight: 800, color: "#235347" }}>
          Velo
        </div>
      ),
      { width: W, height: H, fonts }
    );
  }

  const tpl = getTemplate(app.template);
  const accent = app.themeColor && /^#[0-9a-f]{6}$/i.test(app.themeColor) ? app.themeColor : tpl.colors.accent;
  const onAccent = luminance(accent) > 0.5 ? "#111111" : "#ffffff";
  const item = itemId ? app.items.find((i) => i.id === itemId) : undefined;

  const photo = await loadImage(item ? item.imageUrl : app.coverUrl);
  const logo = await loadImage(app.logoUrl);

  const title = item ? item.name : app.title;
  const subtitle = item
    ? item.description
    : app.tagline;
  const hasSquad = item ? item.groupPrice < item.price : false;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: `linear-gradient(135deg, ${accent} 0%, ${accent}dd 100%)`,
          padding: 36,
          fontFamily: "Inter, Hind",
        }}
      >
        <div style={{ flex: 1, display: "flex", background: "#ffffff", borderRadius: 40, padding: 28, gap: 36 }}>
          {/* Photo / brand panel */}
          <div
            style={{
              width: 486,
              height: 486,
              borderRadius: 30,
              overflow: "hidden",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: `${accent}22`,
              flexShrink: 0,
            }}
          >
            {photo ? (
              <img src={photo} alt="" width={486} height={486} style={{ width: 486, height: 486, objectFit: "cover" }} />
            ) : (
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
                <div
                  style={{
                    width: 190,
                    height: 190,
                    borderRadius: 999,
                    background: accent,
                    color: onAccent,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 76,
                    fontWeight: 800,
                  }}
                >
                  {shopInitials(app.title)}
                </div>
                <div style={{ fontSize: 30, fontWeight: 700, color: accent }}>{app.title}</div>
              </div>
            )}
          </div>

          {/* Text */}
          <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-between", paddingTop: 10, paddingBottom: 6 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              {logo ? (
                <img src={logo} alt="" width={58} height={58} style={{ width: 58, height: 58, borderRadius: 999, objectFit: "cover" }} />
              ) : (
                <div style={{ width: 58, height: 58, borderRadius: 999, background: accent, color: onAccent, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 24, fontWeight: 800 }}>
                  {shopInitials(app.title)}
                </div>
              )}
              <div style={{ display: "flex", flexDirection: "column" }}>
                <div style={{ fontSize: 26, fontWeight: 700, color: "#0F172A" }}>{app.title}</div>
                <div style={{ fontSize: 20, fontWeight: 500, color: "#64748B" }}>{app.location}</div>
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div style={{ fontSize: title.length > 34 ? 46 : 58, fontWeight: 800, color: "#0F172A", lineHeight: 1.08, letterSpacing: -1.5 }}>
                {title.length > 70 ? title.slice(0, 68) + "…" : title}
              </div>
              {subtitle && (
                <div style={{ fontSize: 24, fontWeight: 500, color: "#64748B", lineHeight: 1.35 }}>
                  {subtitle.length > 110 ? subtitle.slice(0, 108) + "…" : subtitle}
                </div>
              )}
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              {item ? (
                <>
                  <div style={{ display: "flex", alignItems: "center", whiteSpace: "nowrap", padding: "12px 26px", borderRadius: 999, background: "#F1F5F9", fontSize: 38, fontWeight: 800, color: "#0F172A" }}>
                    {money(item.price)}
                  </div>
                  {hasSquad && (
                    <div style={{ display: "flex", alignItems: "center", whiteSpace: "nowrap", padding: "14px 20px", borderRadius: 999, background: `${accent}1f`, fontSize: 22, fontWeight: 700, color: accent }}>
                      {`Squad ${money(item.groupPrice)}`}
                    </div>
                  )}
                </>
              ) : (
                <div style={{ display: "flex", alignItems: "center", whiteSpace: "nowrap", padding: "12px 22px", borderRadius: 999, background: "#F1F5F9", fontSize: 26, fontWeight: 700, color: "#0F172A" }}>
                  {`${app.items.length} products`}
                </div>
              )}
              <div style={{ display: "flex", alignItems: "center", whiteSpace: "nowrap", marginLeft: "auto", padding: "16px 26px", borderRadius: 999, background: accent, color: onAccent, fontSize: 24, fontWeight: 700 }}>
                {item ? "Order →" : "Shop now →"}
              </div>
            </div>
          </div>
        </div>
      </div>
    ),
    {
      width: W,
      height: H,
      fonts,
      headers: { "Cache-Control": "public, max-age=600, s-maxage=3600" },
    }
  );
}
