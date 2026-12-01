"use client";

import React, { useEffect, useState } from "react";

/**
 * Hero headline that types itself out like an AI reply:
 * line 1 types once, then line 2 cycles through endings (type → pause → erase).
 * Space is reserved for the full text so nothing below jumps while typing.
 */
export default function TypingHeadline({
  first = "Speak your shop",
  endings = ["into existence.", "in Bangla.", "in 15 seconds.", "with one sentence."],
  className = "",
}: {
  first?: string;
  endings?: string[];
  className?: string;
}) {
  const [line1, setLine1] = useState("");
  const [line2, setLine2] = useState("");
  const [onLine2, setOnLine2] = useState(false);

  useEffect(() => {
    // Respect reduced-motion: show the final text immediately.
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      setLine1(first);
      setLine2(endings[0]);
      setOnLine2(true);
      return;
    }

    let cancelled = false;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const wait = (ms: number) =>
      new Promise<void>((r) => {
        timers.push(setTimeout(r, ms));
      });

    (async () => {
      await wait(350);
      for (let i = 1; i <= first.length && !cancelled; i++) {
        setLine1(first.slice(0, i));
        await wait(55 + Math.random() * 45);
      }
      setOnLine2(true);
      let idx = 0;
      while (!cancelled) {
        const word = endings[idx % endings.length];
        for (let i = 1; i <= word.length && !cancelled; i++) {
          setLine2(word.slice(0, i));
          await wait(60 + Math.random() * 50);
        }
        await wait(2400);
        for (let i = word.length - 1; i >= 0 && !cancelled; i--) {
          setLine2(word.slice(0, i));
          await wait(28);
        }
        await wait(300);
        idx++;
      }
    })();

    return () => {
      cancelled = true;
      timers.forEach(clearTimeout);
    };
  }, [first, endings]);

  const longest = endings.reduce((a, b) => (b.length > a.length ? b : a), "");
  const caret = <span className="typing-caret" aria-hidden />;

  return (
    <h1 className={className} aria-label={`${first} ${endings[0]}`}>
      {/* invisible full text reserves the final size */}
      <span className="grid" aria-hidden>
        <span className="col-start-1 row-start-1 invisible">
          {first}
          <br />
          {longest}
        </span>
        <span className="col-start-1 row-start-1">
          {line1}
          {!onLine2 && caret}
          <br />
          <span className="text-brand-600">
            {line2}
            {onLine2 && caret}
          </span>
        </span>
      </span>
    </h1>
  );
}
