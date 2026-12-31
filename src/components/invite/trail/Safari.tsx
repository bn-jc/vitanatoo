import React from "react";
import type { InviteColors } from "@/lib/invitations";
import { boldColour, WHITE } from "../bold";
import { ACACIA, ANIMALS, EMBONDEIRO, GIRAFFE } from "./animals";

/** What the trail layout ("Safari") is drawn with: the savanna at sunset, its animals, and wood. */

export const EARTH = "#2B1D12";
export const SUN = "#FFC94A";
export const WOOD = "#7A4A22";

/** One of the animals' faces, a different one for each index in turn. */
export function Animal({ index, style }: { index: number; style?: React.CSSProperties }) {
  return <svg data-testid="animal" aria-hidden="true" viewBox="-146 -146 292 292" style={{ display: "block", ...style }} dangerouslySetInnerHTML={{ __html: ANIMALS[index % ANIMALS.length] }} />;
}

/** The savanna at sunset, 400 by 440 and always as tall as its box, its sky in
 * the invitation's colour: a wide screen sees further, not closer. The sun is at 200,190. */
export function Savanna({ c, style }: { c: InviteColors; style?: React.CSSProperties }) {
  const sky = boldColour(c);
  // Sunlight over a warm sky; over a blue or green one yellow would turn it to mud.
  const warm = parseInt(sky.slice(1, 3), 16) > parseInt(sky.slice(5, 7), 16) + 30 && parseInt(sky.slice(1, 3), 16) > parseInt(sky.slice(3, 5), 16);
  return (
    <div aria-hidden="true" style={{ position: "relative", width: "100%", height: "100%", overflow: "hidden", background: sky, ...style }}>
      <svg viewBox="0 0 400 440" style={{ position: "absolute", left: "50%", bottom: 0, height: "100%", aspectRatio: "400 / 440", transform: "translateX(-50%)", overflow: "visible" }}>
        {[300, 240, 180].map((r) => <circle key={r} cx="200" cy="190" r={r} fill={warm ? SUN : WHITE} opacity={warm ? 0.17 : 0.1} />)}
        <path d="M-2000 330Q-300 290 60 326T600 316T2400 330V441H-2000Z" fill={EARTH} opacity="0.35" />
        <g fill={EARTH} color={EARTH}>
          {([[-84, 374, 0.86, EMBONDEIRO], [-330, 376, 1.2, ACACIA], [492, 372, 0.8, ACACIA], [742, 374, 1.05, EMBONDEIRO]] as const).map(([x, y, s, tree]) => <g key={x} transform={`translate(${x} ${y}) scale(${s})`} dangerouslySetInnerHTML={{ __html: tree }} />)}
          <path d="M-2000 372Q-200 350 160 368T2400 360V441H-2000Z" />
        </g>
      </svg>
    </div>
  );
}

/** A giraffe standing in front of the sun, looking in. */
export const Giraffe = ({ style }: { style?: React.CSSProperties }) => (
  <svg aria-hidden="true" viewBox="-150 -320 230 320" fill={EARTH} color={EARTH} style={{ display: "block", ...style }}><g transform="scale(-1 1)" dangerouslySetInnerHTML={{ __html: GIRAFFE }} /></svg>
);

/** A wooden arrow of the signpost. */
export function Plank({ children, left = false, style }: { children: React.ReactNode; left?: boolean; style?: React.CSSProperties }) {
  const point = left ? "polygon(1.4rem 0, 100% 0, 100% 100%, 1.4rem 100%, 0 50%)" : "polygon(0 0, calc(100% - 1.4rem) 0, 100% 50%, calc(100% - 1.4rem) 100%, 0 100%)";
  return (
    <p style={{ margin: 0, position: "relative", boxSizing: "border-box", padding: left ? "0.6rem 1.1rem 0.65rem 2.1rem" : "0.6rem 2.1rem 0.65rem 1.1rem", background: `linear-gradient(180deg, rgba(255,255,255,0.14) 0 4px, transparent 4px 62%, rgba(0,0,0,0.16) 62% calc(62% + 2px), transparent 0), ${WOOD}`, clipPath: point, color: WHITE, fontWeight: 800, fontSize: "1.15rem", lineHeight: 1.25, textAlign: "center", ...style }}>
      {children}
    </p>
  );
}

/** The tracks each animal leaves, in the animals' own order. */
const PAW = <><ellipse cy="5" rx="8" ry="6.5" /><circle cx="-9" cy="-4" r="3.4" /><circle cx="-3.2" cy="-8" r="3.6" /><circle cx="3.2" cy="-8" r="3.6" /><circle cx="9" cy="-4" r="3.4" /></>;
const HOOVES = <path d="M-1.4 9Q-11 9-8.6-2Q-6-11-1.4-11ZM1.4 9Q11 9 8.6-2Q6-11 1.4-11Z" />;
const ROUND = <><ellipse cy="2" rx="11" ry="10.5" /><circle cx="-7.5" cy="-10.5" r="2.6" /><circle cx="0" cy="-12.5" r="2.6" /><circle cx="7.5" cy="-10.5" r="2.6" /></>;
const HOOF = <path d="M-3 9Q-10 4-9-3Q-7-11 0-11Q7-11 9-3Q10 4 3 9Q4 0 0-1Q-4 0-3 9Z" />;
const TRACKS = [HOOVES, ROUND, PAW, HOOF];

/** The last animal's tracks, on the way to the next stop. */
export function Tracks({ index, flip, colour }: { index: number; flip: boolean; colour: string }) {
  return (
    <svg data-testid="tracks" aria-hidden="true" viewBox="0 0 240 66" style={{ display: "block", width: "56%", margin: "0 auto", transform: flip ? "scaleX(-1)" : undefined }} fill={colour}>
      {[[34, 16, 118], [88, 42, 108], [146, 24, 72], [204, 48, 118]].map(([x, y, r]) => <g key={x} transform={`translate(${x} ${y}) rotate(${r}) scale(1.15)`}>{TRACKS[index % TRACKS.length]}</g>)}
    </svg>
  );
}
