"use client";
import React, { useId } from "react";

/**
 * A wax seal pressed with the couple's initials, inside a crescent of leaves
 * and ivory flowers — the centrepiece of the "seal" cover (Splash). The wax
 * takes the invitation's `primary` colour, so it follows any palette; the
 * leaves keep their natural greens. Decorative: the initials are repeated in
 * the names below it, so it's hidden from screen readers.
 */

const PETAL = "M0 0C-8-5-13-17-7-26C-4-30 0-28 0-25C0-28 4-30 7-26C13-17 8-5 0 0Z";
const LEAF = "M0 0C9-9 29-11 46 0C29 11 9 9 0 0Z";

// Leaves along the left side of a circle (r 92 around 110,110), each turned
// along the curve and alternately tipped in and out.
const WREATH: { x: number; y: number; rot: number; tone: number }[] = [
  { x: 141, y: 196, rot: 125, tone: 0 }, { x: 120, y: 201, rot: 209, tone: 1 }, { x: 97, y: 201, rot: 153, tone: 2 },
  { x: 76, y: 195, rot: 237, tone: 0 }, { x: 56, y: 184, rot: 181, tone: 1 }, { x: 40, y: 169, rot: 265, tone: 2 },
  { x: 27, y: 150, rot: 209, tone: 0 }, { x: 20, y: 129, rot: 293, tone: 1 }, { x: 18, y: 107, rot: 237, tone: 2 },
  { x: 22, y: 85, rot: 321, tone: 0 }, { x: 30, y: 64, rot: 265, tone: 1 }, { x: 44, y: 46, rot: 349, tone: 2 },
  { x: 61, y: 32, rot: 293, tone: 0 }, { x: 82, y: 23, rot: 377, tone: 1 }, { x: 104, y: 18, rot: 321, tone: 2 },
  { x: 126, y: 19, rot: 405, tone: 0 },
];
const FLOWERS = [{ x: 64, y: 190, rot: 120, s: 0.78 }, { x: 18, y: 110, rot: 180, s: 1 }, { x: 71, y: 27, rot: 245, s: 0.78 }];
// Bumps around the edge, where the wax spread when pressed.
// Each sits mostly inside the disc, so the rim just looks uneven.
const DRIPS = [[110, 58, 8], [146, 72, 7], [162, 108, 8], [150, 146, 6], [114, 162, 9], [74, 150, 7], [58, 112, 8], [72, 74, 6], [128, 60, 5], [60, 92, 5]];

export default function WaxSeal({ initials, primary, size = 240, fontFamily = "'Great Vibes', cursive" }: { initials: string[]; primary: string; size?: number | string; fontFamily?: string }) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const tones = ["#8FA27F", "#5E7350", primary];
  const side = typeof size === "number" ? `${size}px` : size;
  return (
    <div aria-hidden="true" data-testid="wax-seal" style={{ position: "relative", width: side, height: side, aspectRatio: "1 / 1", ["--seal-size" as string]: side } as React.CSSProperties}>
      <svg viewBox="0 0 220 220" width="100%" height="100%" style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        <defs>
          <radialGradient id={`${id}p`} cx="50%" cy="85%" r="80%">
            <stop offset="0" stopColor="#E9CF9C" /><stop offset=".45" stopColor="#F5E6C6" /><stop offset="1" stopColor="#FFF9EC" />
          </radialGradient>
          <radialGradient id={`${id}h`} cx="38%" cy="32%" r="70%">
            <stop offset="0" stopColor="#ffffff" stopOpacity=".35" /><stop offset=".6" stopColor="#ffffff" stopOpacity="0" />
            <stop offset="1" stopColor="#000000" stopOpacity=".28" />
          </radialGradient>
        </defs>
        {WREATH.map((l, i) => <path key={i} d={LEAF} fill={tones[l.tone]} transform={`translate(${l.x} ${l.y}) rotate(${l.rot}) scale(.78)`} />)}
        {FLOWERS.map((fl, i) => (
          <g key={i} transform={`translate(${fl.x} ${fl.y}) rotate(${fl.rot}) scale(${fl.s})`}>
            {[0, 72, 144, 216, 288].map((a) => <path key={a} d={PETAL} transform={`rotate(${a})`} fill={`url(#${id}p)`} />)}
            <circle r="5" fill={primary} />
          </g>
        ))}
        <g fill={primary}>
          <circle cx="110" cy="110" r="56" />
          {DRIPS.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} />)}
        </g>
        <g fill={`url(#${id}h)`}>
          <circle cx="110" cy="110" r="56" />
          {DRIPS.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} />)}
        </g>
        <circle cx="110" cy="110" r="44" fill="none" stroke="#ffffff" strokeOpacity=".45" strokeWidth="1.5" strokeDasharray="2 3" />
      </svg>
      <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontFamily, fontSize: "calc(var(--seal-size, 240px) * 0.15)", lineHeight: 1, color: "#FFF6EE", textShadow: "0 1px 1px rgba(0,0,0,.25)" }}>
        <span style={{ fontSize: "1em" }}>{initials[0]}</span>
        {initials.length > 1 && <><span style={{ fontSize: "0.5em", margin: "0.3em 0.08em 0" }}>&amp;</span><span style={{ fontSize: "1em" }}>{initials[1]}</span></>}
      </div>
    </div>
  );
}
