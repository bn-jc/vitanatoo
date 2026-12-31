import React from "react";
import type { InviteColors } from "@/lib/invitations";
import { boxColour } from "./toybox/doll";
import { BRICK, SAFFRON } from "./cloth/prints";
import { iceColour } from "./candles/cake";
import { INK, burstPoints, spotColour } from "./panels/manga";

/** The black patches round a football's edge, clear of its middle. */
const PATCHES = [0, 1, 2, 3, 4].map((i) => {
  const at = (turn: number, r: number) => { const a = ((i * 72 - 90 + turn) * Math.PI) / 180; return `${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`; };
  return `M${at(-19, 20)}A20 20 0 0 1 ${at(19, 20)}L${at(13, 15.5)}L${at(0, 13)}L${at(-13, 15.5)}Z`;
}).join("");

/** Icing with a wavy edge. */
const DOLLOP = Array.from({ length: 12 }, (_, i) => [Math.cos((i * Math.PI) / 6) * 14.5, Math.sin((i * Math.PI) / 6) * 14.5]);

/** What goes behind the day on the calendar, from the layout's own world, and what the day is written in on it (`heavy`: in a face with a bold of its own). */
export function dayMark(layout: string | null | undefined, c: InviteColors): { ink: string; heavy?: boolean; mark: React.ReactNode } | null {
  switch (layout) {
    case "thread": // A missanga, on its thread.
      return { ink: c.onFill ?? "#FFFFFF", heavy: true, mark: <><path d="M-25 0H25" stroke={c.primary} strokeWidth="2.5" /><ellipse rx="17" ry="18.5" fill={c.primary} /><ellipse cx="-7.5" cy="-9.5" rx="3" ry="4.4" fill="#FFFFFF" opacity="0.5" transform="rotate(28 -7.5 -9.5)" /></> };
    case "candles": // A little cake, seen from above, with its candle lit.
      return { ink: "#FFFFFF", heavy: true, mark: <><g fill={iceColour(c)}><circle r="15.5" />{DOLLOP.map(([x, y], i) => <circle key={i} cx={x.toFixed(1)} cy={y.toFixed(1)} r="4.6" />)}</g><path d="M0-32C4.5-26 5-23 3.4-20A4 4 0 0 1-3.4-20C-5-23-4.5-26 0-32Z" fill="#FFB52E" /></> };
    case "panels": // Shouted.
      return { ink: INK, mark: <g transform="scale(0.56) translate(-50 -50)"><polygon points={burstPoints} fill={spotColour(c)} stroke={INK} strokeWidth="3.4" strokeLinejoin="round" /></g> };
    case "pitch": // The ball.
      return { ink: "#14161F", heavy: true, mark: <><circle r="22.5" fill="#FFFFFF" /><path d={PATCHES} fill="#14161F" /><circle r="20" fill="none" stroke="#14161F" strokeWidth="1.8" /></> };
    case "trail": // A paw print.
      return { ink: "#2B1D12", mark: <g fill="#FFC94A"><ellipse cx="0" cy="3" rx="17" ry="14.5" /><circle cx="-17" cy="-12" r="5.6" /><circle cx="-6.4" cy="-18" r="6" /><circle cx="6.4" cy="-18" r="6" /><circle cx="17" cy="-12" r="5.6" /></g> };
    case "cloth": // A patch.
      return { ink: "#1B1A2E", mark: <g transform="rotate(45)"><rect x="-16" y="-16" width="32" height="32" fill={BRICK} /><rect x="-13" y="-13" width="26" height="26" fill={SAFFRON} /></g> };
    case "vinyl": // A gold record.
      return { ink: "#14110C", mark: <><circle r="20" fill="#E2B13C" stroke="#A97A17" strokeWidth="2" /><circle r="16.5" fill="none" stroke="#B98A25" strokeWidth="1.4" /><circle r="13.6" fill="none" stroke="#B98A25" strokeWidth="1.4" /><circle r="11.4" fill="#F6DD90" /></> };
    case "toybox":
      return { ink: "#FFFFFF", mark: <path d="M0 21C-28 4-26-19-10-19C-4-19 0-14 0-11C0-14 4-19 10-19C26-19 28 4 0 21Z" fill={boxColour(c)} /> };
    default:
      return null;
  }
}
