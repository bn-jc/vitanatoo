import React from "react";
import type { InviteColors } from "@/lib/invitations";
import { boldColour, WHITE } from "../bold";
import { ACACIA, ANIMALS, GIRAFFE } from "./animals";

/** What the trail layout ("Safari") is drawn with: the savanna at sunset, its animals, and wood. */

export const EARTH = "#2B1D12";
export const SUN = "#FFC94A";
export const WOOD = "#7A4A22";

/** One of the animals' faces, a different one for each index in turn. */
export function Animal({ index, style }: { index: number; style?: React.CSSProperties }) {
  return <svg data-testid="animal" aria-hidden="true" viewBox="-146 -146 292 292" style={{ display: "block", ...style }} dangerouslySetInnerHTML={{ __html: ANIMALS[index % ANIMALS.length] }} />;
}

/** The savanna at sunset, 400 by 440, its sky in the invitation's colour. The sun is at 200,190. */
export function Savanna({ c, style }: { c: InviteColors; style?: React.CSSProperties }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 400 440" preserveAspectRatio="xMidYMax slice" style={{ display: "block", width: "100%", height: "100%", ...style }}>
      <rect x="-800" width="2000" height="440" fill={boldColour(c)} />
      {[300, 240, 180].map((r) => <circle key={r} cx="200" cy="190" r={r} fill={SUN} opacity="0.17" />)}
      <path d="M-800 330Q-300 290 60 326T600 316T1200 330V440H-800Z" fill={EARTH} opacity="0.35" />
      <g fill={EARTH} color={EARTH}>
        <g transform="translate(52 372) scale(0.92)" dangerouslySetInnerHTML={{ __html: ACACIA }} />
        <g transform="translate(-330 376) scale(1.2)" dangerouslySetInnerHTML={{ __html: ACACIA }} />
        <g transform="translate(690 372) scale(1.1)" dangerouslySetInnerHTML={{ __html: ACACIA }} />
        <path d="M-800 372Q-200 350 160 368T1200 360V440H-800Z" />
      </g>
    </svg>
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

/** Three paw prints on the way to the next stop. */
export function Paws({ flip, colour }: { flip: boolean; colour: string }) {
  const paw = <><ellipse cy="5" rx="8" ry="6.5" /><circle cx="-9" cy="-4" r="3.4" /><circle cx="-3.2" cy="-8" r="3.6" /><circle cx="3.2" cy="-8" r="3.6" /><circle cx="9" cy="-4" r="3.4" /></>;
  return (
    <svg aria-hidden="true" viewBox="0 0 240 66" style={{ display: "block", width: "56%", margin: "0 auto", transform: flip ? "scaleX(-1)" : undefined }} fill={colour}>
      {[[34, 14, 118], [88, 40, 108], [146, 22, 72], [204, 48, 118]].map(([x, y, r]) => <g key={x} transform={`translate(${x} ${y}) rotate(${r})`}>{paw}</g>)}
    </svg>
  );
}
