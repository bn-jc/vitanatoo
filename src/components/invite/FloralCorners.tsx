"use client";
import React, { useId } from "react";

/**
 * Watercolour-style bouquets in the corners of the invitation, after the
 * printed invites with ivory flowers and sage leaves in each corner (the
 * "flowers" decoration, see Template.styles.decoration). Petals and leaves
 * keep their natural colours on any palette; the dry accent leaves and the
 * flower hearts take the invitation's own `primary`, so it still matches a
 * couple's custom colours. Purely decorative: no pointer events, hidden
 * from screen readers, and never wider than the box it's drawn in.
 */

interface FloralCornersProps {
  primary: string;
  theme: "light" | "dark";
  /** Which corners get a bouquet — the splash shows all four, the invite
   * page puts the top pair at its top and the bottom pair at its end. */
  corners?: Corner[];
  /** Stacking within the positioned box it fills; -1 keeps it under the
   * page's text (the box must be `isolation: isolate`). */
  zIndex?: number;
  /** Width/height of each bouquet (CSS length). */
  size?: string;
}

type Corner = "top-left" | "top-right" | "bottom-left" | "bottom-right";

const ALL: Corner[] = ["top-left", "top-right", "bottom-left", "bottom-right"];

// One five-petal flower, drawn at the origin. Rounded petals with a soft
// notch, like the watercolour blossoms on printed invites.
const PETAL = "M0 0C-8-5-13-17-7-26C-4-30 0-28 0-25C0-28 4-30 7-26C13-17 8-5 0 0Z";
const LEAF = "M0 0C9-9 29-11 46 0C29 11 9 9 0 0Z";

function Flower({ x, y, r, rot, ids }: { x: number; y: number; r: number; rot: number; ids: Ids }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${r})`}>
      {[0, 72, 144, 216, 288].map((a) => (
        <path key={a} d={PETAL} transform={`rotate(${a})`} fill={`url(#${ids.petal})`} stroke="#E2C99B" strokeOpacity=".55" strokeWidth=".6" />
      ))}
      <circle r="5.5" fill={`url(#${ids.heart})`} />
      {[0, 60, 120, 180, 240, 300].map((a) => (
        <circle key={a} r=".9" cx={Math.cos((a * Math.PI) / 180) * 7.5} cy={Math.sin((a * Math.PI) / 180) * 7.5} fill="#8A6A3B" fillOpacity=".7" />
      ))}
    </g>
  );
}

function Leaf({ x, y, rot, s = 1, fill, vein }: { x: number; y: number; rot: number; s?: number; fill: string; vein: string }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
      <path d={LEAF} fill={fill} />
      <path d="M2 0C16 -1 30 -1 43 0" stroke={vein} strokeWidth=".8" fill="none" strokeOpacity=".6" />
    </g>
  );
}

interface Ids { petal: string; heart: string; sage: string; dry: string }

/** The top-left bouquet, in a 220×220 box; the other corners mirror it. */
function Bouquet({ ids }: { ids: Ids }) {
  const sage = `url(#${ids.sage})`;
  const dry = `url(#${ids.dry})`;
  return (
    <g>
      {/* Faint background foliage, like the washed-out leaves behind the bouquet. */}
      <g opacity=".35">
        <Leaf x={70} y={8} rot={-10} s={1.6} fill={sage} vein="#5E7350" />
        <Leaf x={10} y={110} rot={95} s={1.5} fill={sage} vein="#5E7350" />
        <Flower x={150} y={22} r={0.55} rot={20} ids={ids} />
      </g>
      <Leaf x={34} y={40} rot={-28} s={1.5} fill={sage} vein="#5E7350" />
      <Leaf x={40} y={34} rot={70} s={1.55} fill={sage} vein="#5E7350" />
      <Leaf x={58} y={54} rot={22} s={1.25} fill={dry} vein="#5A3A1E" />
      <Leaf x={20} y={66} rot={112} s={1.1} fill={dry} vein="#5A3A1E" />
      <Leaf x={92} y={24} rot={-6} s={1.05} fill={sage} vein="#5E7350" />
      <Leaf x={14} y={96} rot={84} s={0.95} fill={sage} vein="#5E7350" />
      <Leaf x={100} y={38} rot={34} s={0.8} fill={dry} vein="#5A3A1E" />
      <Flower x={30} y={30} r={1.45} rot={8} ids={ids} />
      <Flower x={92} y={18} r={0.95} rot={40} ids={ids} />
      <Flower x={20} y={92} r={0.9} rot={-15} ids={ids} />
      {/* Buds */}
      <circle cx={126} cy={20} r={4.5} fill={`url(#${ids.petal})`} />
      <circle cx={16} cy={128} r={4} fill={`url(#${ids.petal})`} />
      <path d="M118 22C121 20 124 20 126 20" stroke="#7E9472" strokeWidth="1.2" fill="none" />
      <path d="M18 120C17 123 16 126 16 128" stroke="#7E9472" strokeWidth="1.2" fill="none" />
    </g>
  );
}

export default function FloralCorners({ primary, theme, corners = ALL, zIndex = 0, size = "min(46vw, 240px)" }: FloralCornersProps) {
  const base = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const ids: Ids = { petal: `${base}p`, heart: `${base}h`, sage: `${base}s`, dry: `${base}d` };

  return (
    <div aria-hidden="true" style={{ position: "absolute", inset: 0, overflow: "hidden", pointerEvents: "none", zIndex }}>
      <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true" focusable="false">
        <defs>
          <radialGradient id={ids.petal} cx="50%" cy="85%" r="80%">
            <stop offset="0" stopColor="#E9CF9C" />
            <stop offset=".45" stopColor="#F5E6C6" />
            <stop offset="1" stopColor="#FFF9EC" />
          </radialGradient>
          <radialGradient id={ids.heart}>
            <stop offset="0" stopColor={primary} />
            <stop offset="1" stopColor="#C9A56A" />
          </radialGradient>
          <linearGradient id={ids.sage} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#7E9472" />
            <stop offset="1" stopColor="#B5C4A6" />
          </linearGradient>
          <linearGradient id={ids.dry} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor={primary} />
            <stop offset="1" stopColor="#D8B98A" />
          </linearGradient>
        </defs>
      </svg>
      {corners.map((corner) => {
        const [v, h] = corner.split("-") as ["top" | "bottom", "left" | "right"];
        const flip = `scale(${h === "right" ? -1 : 1}, ${v === "bottom" ? -1 : 1})`;
        return (
          <svg
            key={corner}
            data-decoration="flowers"
            viewBox="0 0 220 220"
            focusable="false"
            style={{
              position: "absolute",
              [v]: 0,
              [h]: 0,
              width: size,
              height: size,
              pointerEvents: "none",
              opacity: theme === "dark" ? 0.55 : 0.9,
              transform: flip,
              overflow: "hidden",
            }}
          >
            <Bouquet ids={ids} />
          </svg>
        );
      })}
    </div>
  );
}
