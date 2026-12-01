"use client";

import React, { useEffect, useState } from "react";

/**
 * Hero headline that types itself out like an AI reply.
 * Types the full sentence smoothly, holds it, then clears and types again.
 * Space for the full text is reserved so nothing below jumps while typing.
 */
export default function TypingHeadline({
  first = "Speak your shop",
  second = "into existence.",
  holdMs = 5000,
  className = "",
}: {
  first?: string;
  second?: string;
  holdMs?: number;
  className?: string;
}) {
  const full = `${first}\n${second}`;
  const [count, setCount] = useState(0); // characters of `full` currently shown
  const [done, setDone] = useState(false);

  useEffect(() => {
    // Reduced motion: show the whole sentence, no animation.
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      setCount(full.length);
      setDone(true);
      return;
    }

    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;
    const wait = (ms: number) =>
      new Promise<void>((r) => {
        timer = setTimeout(r, ms);
      });

    (async () => {
      while (!cancelled) {
        setDone(false);
        setCount(0);
        await wait(400);
        for (let i = 1; i <= full.length && !cancelled; i++) {
          setCount(i);
          const ch = full[i - 1];
          // smooth, steady rhythm with a short beat at spaces and the line break
          await wait(ch === "\n" ? 450 : ch === " " ? 170 : 115);
        }
        if (cancelled) break;
        setDone(true);
        await wait(holdMs);
      }
    })();

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [full, holdMs]);

  const shown1 = full.slice(0, Math.min(count, first.length));
  const shown2 = count > first.length + 1 ? second.slice(0, count - first.length - 1) : "";
  const onLine2 = count > first.length;
  const caret = <span className={`typing-caret ${done ? "" : "is-typing"}`} aria-hidden />;

  return (
    <h1 className={className} aria-label={`${first} ${second}`}>
      <span className="grid" aria-hidden>
        {/* invisible full text reserves the final size */}
        <span className="col-start-1 row-start-1 invisible">
          {first}
          <br />
          {second}
        </span>
        <span className="col-start-1 row-start-1">
          {shown1}
          {!onLine2 && caret}
          <br />
          <span className="text-brand-600">
            {shown2}
            {onLine2 && caret}
          </span>
        </span>
      </span>
    </h1>
  );
}
