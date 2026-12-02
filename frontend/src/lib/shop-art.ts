/**
 * Generated default artwork for shops that haven't uploaded their own images.
 * Everything is an SVG data URL built from the shop name + template colours,
 * so it always matches the chosen store design.
 */
import { getTemplate, luminance } from "@/lib/store-templates";

const svgUrl = (svg: string) => "data:image/svg+xml;utf8," + encodeURIComponent(svg);

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function shopInitials(title: string): string {
  const words = title.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "S";
  const letters = words.length === 1 ? words[0].slice(0, 2) : words[0][0] + words[1][0];
  return letters.toUpperCase();
}

function palette(templateId?: string | null, accent?: string | null) {
  const t = getTemplate(templateId);
  const a = accent && /^#[0-9a-f]{6}$/i.test(accent) ? accent : t.colors.accent;
  const ink = luminance(a) > 0.5 ? "#111111" : "#FFFFFF";
  const font =
    t.font === "serif"
      ? "Playfair Display, Georgia, serif"
      : t.font === "display"
      ? "Sora, Inter, sans-serif"
      : "Inter, system-ui, sans-serif";
  return { a, ink, font, dark: t.dark };
}

/** Square cover/banner art: brand colour, soft shapes, shop initials + name. */
export function makeShopCover(title: string, templateId?: string | null, accent?: string | null): string {
  const { a, ink, font } = palette(templateId, accent);
  const name = esc(title.length > 22 ? title.slice(0, 21) + "…" : title);
  return svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${a}"/>
      <stop offset="1" stop-color="${a}" stop-opacity="0.78"/>
    </linearGradient>
  </defs>
  <rect width="400" height="400" fill="url(#g)"/>
  <circle cx="330" cy="70" r="120" fill="${ink}" fill-opacity="0.08"/>
  <circle cx="60" cy="360" r="140" fill="${ink}" fill-opacity="0.07"/>
  <circle cx="200" cy="170" r="74" fill="none" stroke="${ink}" stroke-opacity="0.35" stroke-width="2"/>
  <text x="200" y="192" text-anchor="middle" font-family="${font}" font-size="62" font-weight="700" fill="${ink}">${esc(shopInitials(title))}</text>
  <text x="200" y="300" text-anchor="middle" font-family="${font}" font-size="26" font-weight="600" fill="${ink}" fill-opacity="0.92">${name}</text>
</svg>`);
}

/** Round logo: initials on the brand colour. */
export function makeShopLogo(title: string, templateId?: string | null, accent?: string | null): string {
  const { a, ink, font } = palette(templateId, accent);
  return svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <rect width="100" height="100" rx="50" fill="${a}"/>
  <text x="50" y="61" text-anchor="middle" font-family="${font}" font-size="34" font-weight="700" fill="${ink}">${esc(shopInitials(title))}</text>
</svg>`);
}

/** Category tile art: soft tint of the brand colour with the category initial. */
export function makeCategoryArt(name: string, templateId?: string | null, accent?: string | null): string {
  const { a, font, dark } = palette(templateId, accent);
  const letter = esc((name.trim()[0] || "•").toUpperCase());
  return svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <rect width="100" height="100" fill="${dark ? "#1E1E24" : "#FFFFFF"}"/>
  <rect width="100" height="100" fill="${a}" fill-opacity="${dark ? 0.35 : 0.14}"/>
  <circle cx="78" cy="22" r="26" fill="${a}" fill-opacity="0.18"/>
  <text x="50" y="64" text-anchor="middle" font-family="${font}" font-size="40" font-weight="700" fill="${a}">${letter}</text>
</svg>`);
}
