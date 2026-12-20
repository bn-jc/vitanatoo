"use client";
import React, { useId } from "react";

/**
 * The "balloons" special effect: a handful of glossy, latex-looking balloons
 * let go below the screen, each rising past the page on its curly string,
 * swaying as it goes. Drawn like real balloons rather than the flat ones of
 * the "balloons" decoration (FloatingBalloons.tsx): a lit body shaded with a
 * radial gradient, a bright highlight and a soft reflection, a tied knot.
 * Colours: the invitation's primary and secondary plus classic party colours.
 * Purely decorative: fixed over the page like petals and confetti, no
 * pointer events, hidden from screen readers, clipped to the screen, and not
 * shown at all to people who ask for reduced motion.
 */

const PARTY = ["#E63946", "#F4B942", "#4ECDC4", "#F28CB1"];

export interface RisingBalloon {
  id: number;
  /** Left edge, % of the screen width. */
  x: number;
  /** Width in px. */
  size: number;
  colour: string;
  delay: number;
  duration: number;
  /** Sideways sway, px. */
  sway: number;
  tilt: number;
}

export const BALLOON_COUNT = 10;

/** Pure (seeded), so it can be computed during render. */
export function makeBalloons(primary: string, secondary: string, random: () => number): RisingBalloon[] {
  const colours = [primary, secondary, ...PARTY];
  return Array.from({ length: BALLOON_COUNT }).map((_, i) => ({
    id: i,
    // Spread across the width in lanes, jittered, kept off the very edge.
    x: Math.min(88, (i / BALLOON_COUNT) * 92 + random() * 6),
    size: Math.round(38 + random() * 26),
    colour: colours[i % colours.length],
    // Staggered so a few are always on their way up.
    delay: i * 2.2 + random() * 2,
    duration: 16 + random() * 8,
    sway: Math.round(14 + random() * 22) * (random() < 0.5 ? -1 : 1),
    tilt: Math.round(4 + random() * 6),
  }));
}

function Balloon({ colour, width }: { colour: string; width: number }) {
  const id = useId().replace(/:/g, "");
  const body = `rb-body-${id}`;
  const shine = `rb-shine-${id}`;
  return (
    <svg width={width} height={width * 2.6} viewBox="0 0 60 156" style={{ display: "block", overflow: "visible" }}>
      <defs>
        <radialGradient id={body} cx="35%" cy="30%" r="75%">
          <stop offset="0%" stopColor="#fff" stopOpacity="0.55" />
          <stop offset="18%" stopColor={colour} stopOpacity="1" />
          <stop offset="78%" stopColor={colour} stopOpacity="1" />
          <stop offset="100%" stopColor="#000" stopOpacity="0.45" />
        </radialGradient>
        <radialGradient id={shine} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fff" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
      </defs>
      {/* String: hangs from the knot in a lazy curl. */}
      <path d="M30 76 C26 88 35 98 29 110 C24 121 34 130 29 142 C27 148 31 152 30 156" fill="none" stroke="#8a8a8a" strokeOpacity="0.7" strokeWidth="0.9" />
      {/* Knot. */}
      <path d="M26 77 Q30 71 34 77 Q30 75 26 77 Z" fill={colour} />
      <path d="M26 77 Q30 71 34 77 Q30 75 26 77 Z" fill="#000" fillOpacity="0.25" />
      {/* Body: rounder at the top, tapering to the knot, like a real balloon. */}
      <path d="M30 2 C47 2 58 16 58 32 C58 50 44 66 32 72 L28 72 C16 66 2 50 2 32 C2 16 13 2 30 2 Z" fill={`url(#${body})`} />
      {/* Soft reflected light on the far side, and the bright highlight. */}
      <ellipse cx="44" cy="44" rx="5" ry="10" fill="#fff" fillOpacity="0.12" transform="rotate(25 44 44)" />
      <ellipse cx="19" cy="18" rx="7" ry="11" fill={`url(#${shine})`} transform="rotate(-28 19 18)" />
      <ellipse cx="17" cy="15" rx="2" ry="3.2" fill="#fff" fillOpacity="0.9" transform="rotate(-28 17 15)" />
    </svg>
  );
}

export default function RisingBalloons({ balloons }: { balloons: RisingBalloon[] }) {
  return (
    <div aria-hidden="true" className="vitana-rising-balloons" style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 5, overflow: "hidden" }}>
      {balloons.map((b) => (
        <div
          key={b.id}
          className="vitana-rising-balloon"
          style={{
            position: "absolute",
            left: `${b.x}%`,
            top: "100%",
            opacity: 0,
            animation: `vitana-balloon-rise ${b.duration}s linear ${b.delay}s infinite`,
            ["--sway" as string]: `${b.sway}px`,
          }}
        >
          <div style={{ animation: `vitana-balloon-sway ${4 + (b.id % 3)}s ease-in-out infinite alternate`, transformOrigin: "50% 0", ["--tilt" as string]: `${b.tilt}deg` }}>
            <Balloon colour={b.colour} width={b.size} />
          </div>
        </div>
      ))}
      <style>{`
        @keyframes vitana-balloon-rise {
          0% { transform: translate3d(0, 0, 0); opacity: 0; }
          6% { opacity: 0.92; }
          85% { opacity: 0.92; }
          100% { transform: translate3d(var(--sway), calc(-100vh - 100%), 0); opacity: 0; }
        }
        @keyframes vitana-balloon-sway {
          from { transform: translateX(-6px) rotate(calc(var(--tilt) * -1)); }
          to { transform: translateX(6px) rotate(var(--tilt)); }
        }
        @media (prefers-reduced-motion: reduce) { .vitana-rising-balloons { display: none; } }
      `}</style>
    </div>
  );
}
