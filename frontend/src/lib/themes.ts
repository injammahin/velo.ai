import { ThemePreset } from "@/types/miniapp";

export interface ThemeStyle {
  id: ThemePreset;
  name: string;
  bg: string;
  card: string;
  text: string;
  muted: string;
  border: string;
  badgeBg: string;
  badgeText: string;
}

export const THEME_PRESETS: Record<ThemePreset, ThemeStyle> = {
  minimal_warm: {
    id: "minimal_warm",
    name: "Ocean Clean",
    bg: "bg-slate-50",
    card: "bg-white",
    text: "text-slate-900",
    muted: "text-slate-500",
    border: "border-slate-200",
    badgeBg: "bg-sky-50",
    badgeText: "text-sky-700",
  },
  street_food: {
    id: "street_food",
    name: "Fast Food & Hot Deals",
    bg: "bg-amber-50/70",
    card: "bg-white",
    text: "text-zinc-900",
    muted: "text-zinc-600",
    border: "border-amber-200",
    badgeBg: "bg-amber-100",
    badgeText: "text-amber-900",
  },
  dark_tech: {
    id: "dark_tech",
    name: "Dark Midnight",
    bg: "bg-slate-950",
    card: "bg-slate-900",
    text: "text-slate-50",
    muted: "text-slate-400",
    border: "border-slate-800",
    badgeBg: "bg-indigo-950",
    badgeText: "text-indigo-300",
  },
  festive_emerald: {
    id: "festive_emerald",
    name: "Festive Emerald",
    bg: "bg-emerald-50/60",
    card: "bg-white",
    text: "text-emerald-950",
    muted: "text-emerald-700/80",
    border: "border-emerald-200",
    badgeBg: "bg-emerald-100",
    badgeText: "text-emerald-800",
  },
};
