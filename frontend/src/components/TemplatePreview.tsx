"use client";

import React from "react";
import { StoreTemplate, luminance } from "@/lib/store-templates";

/**
 * A tiny, schematic phone screen that shows a template's real palette,
 * typography and layout pieces — used in the template picker.
 */
export default function TemplatePreview({
  t,
  accent,
  title = "My Shop",
}: {
  t: StoreTemplate;
  accent?: string;
  title?: string;
}) {
  const a = accent || t.colors.accent;
  const onA = luminance(a) > 0.5 ? "#111" : "#fff";
  const c = t.colors;
  const r = t.shape === "sharp" ? 4 : t.shape === "soft" ? 7 : 10;
  const font =
    t.font === "serif"
      ? "var(--font-serif), Georgia, serif"
      : t.font === "display"
      ? "var(--font-display), sans-serif"
      : "var(--font-sans), sans-serif";
  const line = (w: string, h = 4, color = c.muted, o = 0.45) => (
    <div style={{ width: w, height: h, borderRadius: 4, background: color, opacity: o }} />
  );
  const img = (style: React.CSSProperties = {}) => (
    <div
      style={{
        background: `linear-gradient(135deg, color-mix(in srgb, ${a} 28%, ${t.dark ? "#222" : "#fff"}), color-mix(in srgb, ${a} 10%, ${t.dark ? "#111" : "#eee"}))`,
        borderRadius: r - 2,
        ...style,
      }}
    />
  );

  const card = (i: number) => {
    if (t.layout.card === "overlay") {
      return (
        <div key={i} style={{ position: "relative", aspectRatio: "4/5", borderRadius: r, overflow: "hidden" }}>
          {img({ position: "absolute", inset: 0, borderRadius: 0 })}
          <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to top, rgba(0,0,0,.7), transparent 60%)" }} />
          <div style={{ position: "absolute", left: 5, bottom: 5, right: 5, display: "grid", gap: 3 }}>
            {line("70%", 3, "#fff", 0.9)}
            {line("40%", 4, "#fff", 0.9)}
          </div>
        </div>
      );
    }
    if (t.layout.card === "list") {
      return (
        <div key={i} style={{ display: "flex", gap: 5, alignItems: "center", background: c.surface, border: `1px solid ${c.surfaceBorder}`, borderRadius: r, padding: 4, gridColumn: "span 2" }}>
          {img({ width: 22, height: 22, flexShrink: 0 })}
          <div style={{ flex: 1, display: "grid", gap: 3 }}>
            {line("70%", 3, c.text, 0.7)}
            {line("35%", 3)}
          </div>
          <div style={{ width: 10, height: 10, borderRadius: 99, background: a }} />
        </div>
      );
    }
    const tall = t.layout.card === "tall";
    const boxed = t.layout.card === "soft";
    return (
      <div key={i} style={boxed ? { background: c.surface, border: `1px solid ${c.surfaceBorder}`, borderRadius: r, padding: 3 } : {}}>
        {img({ aspectRatio: tall ? "3/4" : "1/1", width: "100%" })}
        <div style={{ display: "grid", gap: 3, marginTop: 4, padding: boxed ? "0 1px 1px" : 0 }}>
          {line("80%", 3, c.text, 0.7)}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            {line("35%", 4, c.text, 0.85)}
            <div style={{ width: 9, height: 9, borderRadius: 99, background: a }} />
          </div>
        </div>
      </div>
    );
  };

  return (
    <div
      style={{
        background: c.bg,
        fontFamily: font,
        color: c.text,
        borderRadius: 18,
        overflow: "hidden",
        aspectRatio: "9/16",
        position: "relative",
        display: "flex",
        flexDirection: "column",
      }}
    >
      {/* header */}
      <div style={{ background: c.header, padding: "8px 8px 6px", display: "flex", alignItems: "center", justifyContent: t.layout.header === "brand" ? "center" : "space-between", gap: 4 }}>
        {t.layout.header === "brand" ? (
          <span style={{ fontSize: 9, fontWeight: 700, letterSpacing: "-0.01em" }}>{title}</span>
        ) : (
          <>
            <div style={{ display: "grid", gap: 2 }}>
              {line("26px", 2)}
              <span style={{ fontSize: 8, fontWeight: 700, whiteSpace: "nowrap" }}>{title}</span>
            </div>
            <div style={{ width: 12, height: 12, borderRadius: 99, background: c.surface, border: `1px solid ${c.surfaceBorder}` }} />
          </>
        )}
      </div>

      <div style={{ padding: "4px 7px", display: "grid", gap: 6, flex: 1, alignContent: "start" }}>
        {t.layout.hero === "editorial" && (
          <div style={{ display: "grid", gap: 3, padding: "2px 0" }}>
            <span style={{ fontSize: 10, fontWeight: 600, lineHeight: 1.1 }}>New season, made for you</span>
            {line("45%", 3, a, 0.9)}
          </div>
        )}
        {/* search */}
        <div style={{ height: 11, borderRadius: 99, background: c.surface, border: `1px solid ${c.surfaceBorder}` }} />
        {t.layout.hero === "promo" && (
          <div style={{ background: c.promo, borderRadius: r, padding: 6, display: "flex", gap: 4, border: `1px solid ${c.surfaceBorder}` }}>
            <div style={{ flex: 1, display: "grid", gap: 3 }}>
              {line("90%", 3, c.text, 0.7)}
              {line("60%", 3, c.text, 0.5)}
              <div style={{ width: 22, height: 7, borderRadius: 99, background: a, marginTop: 2 }} />
            </div>
            {img({ width: 26, height: 26 })}
          </div>
        )}
        {t.layout.hero === "banner" && (
          <div style={{ background: a, borderRadius: r + 2, padding: 7, display: "flex", alignItems: "center", gap: 4, minHeight: 44 }}>
            <div style={{ flex: 1, display: "grid", gap: 3 }}>
              <span style={{ fontSize: 9, fontWeight: 800, color: onA, lineHeight: 1, textTransform: "uppercase" }}>Big deals</span>
              <div style={{ width: 24, height: 7, borderRadius: 99, background: "#fff" }} />
            </div>
            <div style={{ width: 26, height: 26, borderRadius: 99, background: "rgba(255,255,255,.3)" }} />
          </div>
        )}

        {/* categories */}
        {t.layout.categories === "tiles" && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 4 }}>
            {[0, 1, 2, 3].map((i) => (
              <div key={i} style={{ aspectRatio: "1", borderRadius: r - 2, background: c.surface, border: `1px solid ${c.surfaceBorder}`, padding: 3 }}>
                {img({ width: "100%", height: "100%" })}
              </div>
            ))}
          </div>
        )}
        {t.layout.categories === "circles" && (
          <div style={{ display: "flex", gap: 5 }}>
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} style={{ width: 17, height: 17, borderRadius: 99, flexShrink: 0, background: i === 0 ? a : c.surface, border: `1px solid ${c.surfaceBorder}` }} />
            ))}
          </div>
        )}
        {t.layout.categories === "pills" && (
          <div style={{ display: "flex", gap: 4 }}>
            {[22, 26, 20].map((w, i) => (
              <div key={i} style={{ width: w, height: 9, borderRadius: 99, background: i === 0 ? a : c.surface, border: `1px solid ${c.surfaceBorder}` }} />
            ))}
          </div>
        )}

        {/* products */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 5 }}>{[0, 1, 2, 3].map(card)}</div>
      </div>

      {/* nav */}
      <div style={{ padding: "0 7px 7px" }}>
        {t.layout.nav === "pill" ? (
          <div style={{ margin: "0 auto", width: "62%", height: 14, borderRadius: 99, background: c.surface, border: `1px solid ${c.surfaceBorder}`, display: "flex", alignItems: "center", justifyContent: "space-around", padding: "0 3px" }}>
            <div style={{ width: 9, height: 9, borderRadius: 99, background: a }} />
            {[0, 1, 2].map((i) => (
              <div key={i} style={{ width: 5, height: 5, borderRadius: 99, background: c.muted, opacity: 0.5 }} />
            ))}
          </div>
        ) : (
          <div style={{ height: 16, borderRadius: t.layout.nav === "fab" ? 10 : 7, background: c.surface, border: `1px solid ${c.surfaceBorder}`, display: "flex", alignItems: "center", justifyContent: "space-around", position: "relative" }}>
            {[0, 1, 2, 3, 4].map((i) =>
              t.layout.nav === "fab" && i === 2 ? (
                <div key={i} style={{ width: 13, height: 13, borderRadius: 99, background: a, marginTop: -9 }} />
              ) : (
                <div key={i} style={{ width: 5, height: 5, borderRadius: 99, background: i === 0 ? a : c.muted, opacity: i === 0 ? 1 : 0.5 }} />
              )
            )}
          </div>
        )}
      </div>
    </div>
  );
}
