import React from "react";
import type { InviteColors } from "@/lib/invitations";
import { boxColour } from "./toybox/doll";
import { BRICK, SAFFRON } from "./cloth/prints";

/** What goes behind the day on the calendar, from the layout's own world, and what the day is written in on it. */
export function dayMark(layout: string | null | undefined, c: InviteColors): { ink: string; mark: React.ReactNode } | null {
  switch (layout) {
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
