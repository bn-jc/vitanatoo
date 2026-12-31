"use client";
import React from "react";
import type { InviteColors } from "@/lib/invitations";
import { isHonoreeAge } from "@/lib/invitation-types";
import { deepForWhite, mixed } from "@/lib/contrast";

/** The candles layout's pieces (src/lib/layouts.ts "candles"): icing, number candles, the candle that stands on a card. */

/** The icing: the invitation's main colour, deep enough for white to read on it. */
export const iceColour = (c: Pick<InviteColors, "primary">) => deepForWhite(c.primary);
/** The cream between the icing: a pale tint of it. Both are the same in the dark, where the cake is still a cake. */
export const creamColour = (c: Pick<InviteColors, "primary">) => mixed(iceColour(c), "#FFFFFF", 0.16);
/** What reads on the cream. */
export const CRUMB = "#2B0812";

/** One lit candle, as a CSS image (26×64). */
export function candleImage(colour: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="26" height="64" viewBox="0 0 26 64"><path d="M13 27V20" stroke="#3A1A20" stroke-width="2.5"/><path d="M13 0C19 9 20 13 18 17A6 6 0 0 1 8 17C6 13 7 9 13 0Z" fill="#FFB52E"/><path d="M13 9C16 14 16 16 15 18A2.6 2.6 0 0 1 11 18C10 16 10 14 13 9Z" fill="#FFF3C4"/><path d="M6 64V30Q6 26 10 26H16Q20 26 20 30V64Z" fill="${colour}"/><path d="M6 42L20 33V39L6 48ZM6 56L20 47V53L6 62Z" fill="#FFFFFF" opacity=".75"/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

/** One repeat of icing dripping from an edge, as a CSS image to tile across (180×44). */
export function dripTile(colour: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="180" height="44" viewBox="0 0 180 44"><path fill="${colour}" d="M0 0H180V12C174 12 172 15 172 20V24A9 9 0 0 1 154 24V20C154 15 151 13 146 13S138 15 138 20V34A10 10 0 0 1 118 34V20C118 15 115 12 109 12S100 15 100 19A9 9 0 0 1 82 19C82 15 79 13 74 13S66 16 66 21V28A9.5 9.5 0 0 1 47 28V20C47 15 44 12 38 12S30 14 30 18A8 8 0 0 1 14 18C14 14 9 12 0 12Z"/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

/** Icing running down from the edge it sits under. */
export function Drip({ colour, className, style }: { colour: string; className?: string; style?: React.CSSProperties }) {
  return <div aria-hidden="true" className={className} style={{ height: 44, backgroundImage: dripTile(colour), backgroundRepeat: "repeat-x", backgroundPosition: "center top", pointerEvents: "none", ...style }} />;
}

/** A capulana's border, piped round the foot of a tier: teeth between two lines. */
export function ClothBand({ colour, inner }: { colour: string; inner: string }) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="30" viewBox="0 0 28 30"><path d="M0 1.5H28M0 28.5H28" stroke="${colour}" stroke-width="3"/><path d="M0 26L14 5L28 26Z" fill="${colour}"/><path d="M8 26L14 17L20 26Z" fill="${inner}"/></svg>`;
  return <div data-testid="cloth-band" aria-hidden="true" style={{ position: "absolute", left: 0, right: 0, bottom: 9, height: 30, backgroundImage: `url("data:image/svg+xml,${encodeURIComponent(svg)}")`, backgroundPosition: "center", pointerEvents: "none" }} />;
}

/** How wide a digit's candle is, and how far from its middle the wick stands (some digits peak off-centre). */
const digitWidth = (digit: string) => (digit === "1" ? 84 : 128);
const WICK: Record<string, number> = { "1": 4, "4": 10, "6": 4 };

function Flame({ x, blown, out, still, delay }: { x: number; blown: boolean; out: boolean; still: boolean; delay: number }) {
  return (
    <g transform={`translate(${x} 46)`}>
      <path d="M0 14V0" stroke="#3A1A20" strokeWidth="4" strokeLinecap="round" />
      {!out && <g className={blown ? "candle-flame candle-flame-out" : still ? undefined : "candle-flame"} style={{ animationDelay: `${delay}s` }}>
        <path d="M0-40C13-23 14-14 10-6A11 11 0 0 1-10-6C-14-14-11-25 0-40Z" fill="#FFB52E" />
        <path d="M0-22C6-13 6-9 4-5A5 5 0 0 1-4-5C-6-9-5-14 0-22Z" fill="#FFF3C4" />
      </g>}
      {out && <path d="M0-6C-9-15 9-22 0-33S-6-47 3-54" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" opacity="0.45" />}
      {blown && <path className="candle-smoke" style={{ animationDelay: `${0.35 + delay}s` }} d="M0-4C-12-16 12-24 0-38S-8-56 4-64" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />}
    </g>
  );
}

/**
 * The age as number candles, lit; three plain candles when it isn't known.
 * `fill` and `stripe` are the wax. Decorative: whoever draws it says the age in words.
 */
export function AgeCandles({ age, fill, stripe, blown = false, out = false, still = false, style }: {
  age?: number | null;
  fill: string;
  stripe: string;
  /** The flames go out and leave a wisp of smoke. */
  blown?: boolean;
  /** Already blown out: a last curl of smoke, no flames. */
  out?: boolean;
  /** The flames don't flicker. */
  still?: boolean;
  style?: React.CSSProperties;
}) {
  const digits = isHonoreeAge(age) ? [...String(age)] : null;
  const id = React.useId().replace(/:/g, "");
  const starts = digits?.map((_, i) => digits.slice(0, i).reduce((sum, d) => sum + digitWidth(d), 0));
  const width = digits ? digits.reduce((sum, d) => sum + digitWidth(d), 0) : 200;
  return (
    <svg data-testid="age-candles" aria-hidden="true" viewBox={`0 0 ${width} 216`} style={{ display: "block", overflow: "visible", ...style }}>
      <defs>
        <pattern id={id} width="26" height="26" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
          <rect width="26" height="26" fill={fill} />
          <rect width="9" height="26" fill={stripe} />
        </pattern>
      </defs>
      {digits ? digits.map((digit, i) => (
        <g key={i} transform={`translate(${starts![i]} 0)`}>
          <Flame x={digitWidth(digit) / 2 + (WICK[digit] ?? 0)} blown={blown} out={out} still={still} delay={i * 0.12} />
          <text x={digitWidth(digit) / 2} y="210" textAnchor="middle" fontFamily="'Outfit', sans-serif" fontWeight="900" fontSize="212" fill={`url(#${id})`} stroke={fill} strokeWidth="7" strokeLinejoin="round" paintOrder="stroke">{digit}</text>
        </g>
      )) : [[30, 84], [100, 58], [170, 96]].map(([x, top], i) => (
        <g key={i}>
          <g transform={`translate(0 ${top - 58})`}><Flame x={x} blown={blown} out={out} still={still} delay={i * 0.12} /></g>
          <rect x={x - 13} y={top} width="26" height={216 - top} rx="6" fill={`url(#${id})`} stroke={fill} strokeWidth="4" />
        </g>
      ))}
    </svg>
  );
}
