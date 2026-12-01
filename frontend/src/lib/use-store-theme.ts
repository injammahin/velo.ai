"use client";

import { useEffect } from "react";
import { getTemplate, templateCssVars } from "@/lib/store-templates";

/**
 * Applies a store template to <html> so the page, bottom sheets and dialogs
 * (rendered in portals) all pick up the same colours. Removed on unmount.
 */
export function useStoreTheme(templateId?: string | null, accent?: string | null) {
  useEffect(() => {
    const t = getTemplate(templateId);
    const root = document.documentElement;
    const vars = templateCssVars(t, accent);
    Object.entries(vars).forEach(([k, v]) => root.style.setProperty(k, v));
    root.classList.add("store-theme");
    root.classList.toggle("store-dark", t.dark);
    root.dataset.storeShape = t.shape;

    const meta = document.querySelector('meta[name="theme-color"]');
    const prevMeta = meta?.getAttribute("content");
    if (meta) meta.setAttribute("content", t.dark ? "#0E0F12" : "#FFFFFF");

    return () => {
      Object.keys(vars).forEach((k) => root.style.removeProperty(k));
      root.classList.remove("store-theme", "store-dark");
      delete root.dataset.storeShape;
      if (meta && prevMeta) meta.setAttribute("content", prevMeta);
    };
  }, [templateId, accent]);
}
