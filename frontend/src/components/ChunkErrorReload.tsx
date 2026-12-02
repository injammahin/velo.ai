"use client";

import { useEffect } from "react";

/**
 * After a new deploy, a browser holding the old page can request JS chunks
 * that no longer exist ("ChunkLoadError"). Reload once to get the new build.
 * A session flag prevents reload loops if something else is broken.
 */
export default function ChunkErrorReload() {
  useEffect(() => {
    const KEY = "velo-chunk-reload";
    const isChunkError = (msg: string) =>
      /ChunkLoadError|Loading chunk [\w-]+ failed|Failed to fetch dynamically imported module/i.test(msg);

    const recover = (msg: string) => {
      if (!isChunkError(msg)) return;
      if (sessionStorage.getItem(KEY)) return; // already tried once
      sessionStorage.setItem(KEY, "1");
      window.location.reload();
    };

    const onError = (e: ErrorEvent) => recover(`${e.message} ${e.error?.name || ""}`);
    const onRejection = (e: PromiseRejectionEvent) =>
      recover(`${(e.reason as Error)?.message || e.reason} ${(e.reason as Error)?.name || ""}`);

    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);
    // Page loaded fine → allow a future recovery again.
    const t = setTimeout(() => sessionStorage.removeItem(KEY), 10000);

    return () => {
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
      clearTimeout(t);
    };
  }, []);

  return null;
}
