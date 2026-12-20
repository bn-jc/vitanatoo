"use client";
import React from "react";

/**
 * Balloons drifting up and down at the sides of a birthday invitation (the
 * "balloons" decoration, see Template.styles.decoration), after the
 * hand-made ayla.vitana.rsvp: soft, half-transparent balloons in the
 * invitation's own primary and secondary colours plus a party teal, each on
 * its string, bobbing slowly. Purely decorative: no pointer events, hidden
 * from screen readers, kept to the edges and inside the box it fills (so
 * nothing bleeds past the screen), and still for people who ask for reduced
 * motion.
 */

interface FloatingBalloonsProps {
  primary: string;
  secondary: string;
  /** Stacking within the positioned box it fills; -1 keeps it under the page's text (the box must be `isolation: isolate`). */
  zIndex?: number;
  /** Fewer, smaller balloons for small boxes (the template gallery's previews). */
  compact?: boolean;
}

const TEAL = "#4ECDC4";

// Where each balloon floats: side, height down the box, size, colour slot, timing.
const BALLOONS = [
  { side: "left", x: "6%", y: "10%", w: 46, colour: 1, delay: 0, duration: 7 },
  { side: "right", x: "8%", y: "20%", w: 38, colour: 2, delay: 1.2, duration: 8 },
  { side: "left", x: "3%", y: "44%", w: 28, colour: 2, delay: 2.4, duration: 6.5 },
  { side: "right", x: "5%", y: "58%", w: 34, colour: 0, delay: 0.6, duration: 7.5 },
  { side: "left", x: "10%", y: "76%", w: 36, colour: 0, delay: 1.8, duration: 8.5 },
  { side: "right", x: "12%", y: "84%", w: 30, colour: 1, delay: 3, duration: 7 },
] as const;

function Balloon({ colour, width }: { colour: string; width: number }) {
  const h = Math.round(width * 1.25);
  return (
    <svg width={width} height={h + width * 1.6} viewBox={`0 0 40 ${50 + 64}`} style={{ display: "block", overflow: "visible" }}>
      <path d="M20 50 C18 64 24 78 19 92 C15 104 22 110 20 114" fill="none" stroke={colour} strokeOpacity="0.45" strokeWidth="1.2" />
      <path d="M17 50 L23 50 L20 46 Z" fill={colour} />
      <ellipse cx="20" cy="24" rx="19" ry="24" fill={colour} />
      <ellipse cx="13" cy="15" rx="4" ry="7" fill="#fff" fillOpacity="0.28" transform="rotate(-20 13 15)" />
    </svg>
  );
}

export default function FloatingBalloons({ primary, secondary, zIndex, compact = false }: FloatingBalloonsProps) {
  const colours = [primary, secondary, TEAL];
  const balloons = compact ? BALLOONS.filter((_, i) => i % 2 === 0) : BALLOONS;
  return (
    <div aria-hidden="true" style={{ position: "absolute", inset: 0, overflow: "hidden", pointerEvents: "none", zIndex }}>
      <style dangerouslySetInnerHTML={{ __html: "@keyframes vitana-balloon-bob{0%,100%{transform:translateY(0) rotate(-3deg)}50%{transform:translateY(-14px) rotate(3deg)}}@media (prefers-reduced-motion: reduce){.vitana-balloon{animation:none!important}}" }} />
      {balloons.map((b, i) => (
        <div
          key={i}
          className="vitana-balloon"
          style={{
            position: "absolute",
            top: b.y,
            [b.side]: b.x,
            opacity: 0.55,
            animation: `vitana-balloon-bob ${b.duration}s ease-in-out ${b.delay}s infinite`,
            transformOrigin: "50% 100%",
          }}
        >
          <Balloon colour={colours[b.colour]} width={compact ? Math.round(b.w * 0.45) : b.w} />
        </div>
      ))}
    </div>
  );
}
