import { useId } from "react";

type Props = {
  size?: number;
  showText?: boolean;
  dark?: boolean;
  listening?: boolean;
  textClassName?: string;
};

const bars = [
  { x: 10, h: 12 },
  { x: 16.6, h: 18 },
  { x: 23.2, h: 24 },
  { x: 29.8, h: 18 },
  { x: 36.4, h: 12 },
];

export default function VeloLogo({
  size = 40,
  showText = true,
  dark = false,
  listening = false,
  textClassName = "text-xl",
}: Props) {
  // Unique gradient id so several logos on one page don't clash.
  const gid = `velo-g-${useId().replace(/:/g, "")}`;
  return (
    <span className="inline-flex items-center gap-2.5">
      <style>{`
        @keyframes velo-bar { 0%,100% { transform: scaleY(1) } 50% { transform: scaleY(0.45) } }
        .velo-bar { transform-origin: center 12px; transform-box: view-box; }
        .velo-listening .velo-bar { animation: velo-bar 0.9s ease-in-out infinite; }
      `}</style>
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        aria-label="Velo"
        className={`shrink-0 ${listening ? "velo-listening" : ""}`}
      >
        <defs>
          <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#2E6858" />
            <stop offset="1" stopColor="#235347" />
          </linearGradient>
        </defs>
        <rect width="48" height="48" rx="13" fill={`url(#${gid})`} />
        {bars.map((b, i) => (
          <rect
            key={i}
            className="velo-bar"
            x={b.x}
            y={12}
            width={4.4}
            height={b.h}
            rx={2.2}
            fill="#fff"
            style={{ animationDelay: `${i * 0.12}s` }}
          />
        ))}
        <circle cx="40" cy="38" r="2.4" fill="#FDE68A" />
      </svg>
      {showText && (
        <span
          className={`${textClassName} font-bold tracking-tight leading-none ${
            dark ? "text-white" : "text-slate-900"
          }`}
        >
          Vel<span className={dark ? "text-brand-200" : "text-brand-600"}>o</span>
        </span>
      )}
    </span>
  );
}
