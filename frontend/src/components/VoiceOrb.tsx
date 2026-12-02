"use client";

import React, { useEffect, useRef } from "react";
import { Mic, MicOff } from "lucide-react";

/** Wave components that bend the outline: [harmonic, amplitude, speed] */
const WAVES: [number, number, number][] = [
  [2, 0.032, 0.42],
  [3, 0.02, -0.55],
  [4, 0.01, 0.7],
];
const POINTS = 28;

/** Thin coloured outlines that float around the drop (each with its own phase/speed). */
const RINGS = [
  { color: "#6EE7B7", scale: 1.06, speed: 0.8, offset: 0.6, width: 1.3, opacity: 0.85 },
  { color: "#7DD3FC", scale: 1.09, speed: -0.7, offset: 2.1, width: 1.2, opacity: 0.8 },
  { color: "#F9A8D4", scale: 1.04, speed: 0.95, offset: 3.4, width: 1.2, opacity: 0.75 },
  { color: "#FDBA8C", scale: 1.1, speed: -0.85, offset: 4.8, width: 1.1, opacity: 0.7 },
  { color: "#FFFFFF", scale: 1.07, speed: 0.6, offset: 5.9, width: 1.4, opacity: 0.9 },
];

/** Smooth closed path through points (Catmull-Rom → cubic Bézier). */
function blobPath(pts: [number, number][]): string {
  const n = pts.length;
  let d = `M${pts[0][0].toFixed(2)},${pts[0][1].toFixed(2)}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += `C${c1x.toFixed(2)},${c1y.toFixed(2)} ${c2x.toFixed(2)},${c2y.toFixed(2)} ${p2[0].toFixed(2)},${p2[1].toFixed(2)}`;
  }
  return d + "Z";
}

function shape(size: number, t: number, energy: number, offset: number, scale = 1): string {
  const c = size / 2;
  const R = c * 0.8 * scale; // headroom so voice-driven bulges stay inside the box
  const pts: [number, number][] = [];
  for (let i = 0; i < POINTS; i++) {
    const a = (i / POINTS) * Math.PI * 2;
    let k = 1;
    for (const [h, amp, sp] of WAVES) {
      k += Math.sin(h * a + t * sp * (1 + energy * 0.45) + offset * h) * amp * (1 + energy * 1.3);
    }
    pts.push([c + Math.cos(a) * R * k, c + Math.sin(a) * R * k]);
  }
  return blobPath(pts);
}

/**
 * Liquid "water drop" voice orb with an organic, jiggling outline.
 * While listening it reacts to the live microphone level.
 */
export default function VoiceOrb({
  listening,
  busy,
  levelRef,
  onClick,
}: {
  listening: boolean;
  busy: boolean;
  levelRef: React.MutableRefObject<number>;
  onClick: () => void;
}) {
  const rootRef = useRef<HTMLButtonElement>(null);
  const bodyRef = useRef<HTMLSpanElement>(null);
  const edgeRef = useRef<SVGPathElement>(null);
  const ringRefs = useRef<(SVGPathElement | null)[]>([]);
  const svgRef = useRef<SVGSVGElement>(null);
  const activeRef = useRef(listening || busy);
  activeRef.current = listening || busy;
  const busyRef = useRef(busy);
  busyRef.current = busy;

  useEffect(() => {
    const root = rootRef.current;
    const body = bodyRef.current;
    const edge = edgeRef.current;
    const svg = svgRef.current;
    if (!root || !body || !edge || !svg) return;

    let size = root.clientWidth;
    const ro = new ResizeObserver(() => {
      size = root.clientWidth;
      svg.setAttribute("viewBox", `0 0 ${size} ${size}`);
    });
    ro.observe(root);
    svg.setAttribute("viewBox", `0 0 ${size} ${size}`);

    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let energy = 0; // smoothed 0..1
    let t = 0;
    let last = performance.now();

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      const target = activeRef.current
        ? Math.max(levelRef.current, busyRef.current ? 0.22 + Math.sin(now / 700) * 0.08 : 0.08)
        : 0;
      energy += (target - energy) * (target > energy ? 0.09 : 0.035);
      t += dt * (reduced ? 0 : 1);

      const d = shape(size, t, reduced ? 0 : energy, 0);
      body.style.clipPath = `path('${d}')`;
      body.style.setProperty("-webkit-clip-path", `path('${d}')`);
      edge.setAttribute("d", d);
      RINGS.forEach((ring, i) => {
        ringRefs.current[i]?.setAttribute(
          "d",
          shape(size, t * ring.speed + ring.offset, reduced ? 0 : energy * 1.1, ring.offset, ring.scale)
        );
      });

      const breathe = activeRef.current ? 1 + energy * 0.06 : 1 + Math.sin(t * 0.9) * 0.012;
      root.style.setProperty("--orb-scale", breathe.toFixed(3));
      root.style.setProperty("--lvl", energy.toFixed(3));

      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [levelRef]);

  return (
    <button
      ref={rootRef}
      type="button"
      onClick={onClick}
      aria-label={listening ? "Stop listening" : busy ? "Transcribing" : "Tap to speak"}
      aria-busy={busy}
      className={`water-orb ${listening ? "is-listening" : ""} ${busy ? "is-busy" : ""}`}
    >
      <span className="water-orb__ripple" aria-hidden />
      <span className="water-orb__ripple water-orb__ripple--2" aria-hidden />
      <span className="water-orb__ripple water-orb__ripple--3" aria-hidden />

      <span className="water-orb__inner" aria-hidden>
        {/* liquid body, clipped to the living blob outline */}
        <span ref={bodyRef} className="water-orb__drop">
          <span className="water-orb__caustics" />
          <span className="water-orb__rim" />
          <span className="water-orb__shine" />
          <span className="water-orb__shine water-orb__shine--small" />
        </span>
        {/* glossy edge + a second drifting outline for depth */}
        <svg ref={svgRef} className="water-orb__svg">
          <defs>
            <linearGradient id="orb-edge" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
              <stop offset="50%" stopColor="#B9DFC1" stopOpacity="0.6" />
              <stop offset="100%" stopColor="#7DD3FC" stopOpacity="0.8" />
            </linearGradient>
          </defs>
          {RINGS.map((ring, i) => (
            <path
              key={i}
              ref={(el) => {
                ringRefs.current[i] = el;
              }}
              fill="none"
              stroke={ring.color}
              strokeOpacity={ring.opacity}
              strokeWidth={ring.width}
            />
          ))}
          <path ref={edgeRef} fill="none" stroke="url(#orb-edge)" strokeWidth="1.6" />
        </svg>
      </span>

      <span className="water-orb__mic">
        {busy ? (
          <span className="w-4 h-4 border-2 border-current/30 border-t-current rounded-full animate-spin" />
        ) : listening ? (
          <MicOff className="w-5 h-5" />
        ) : (
          <Mic className="w-5 h-5" />
        )}
      </span>
    </button>
  );
}
