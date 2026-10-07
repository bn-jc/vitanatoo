"use client";
import React from "react";
import { layoutSeats, seatsCaption } from "@/lib/seat-map";
import type { InviteColors, InviteFonts } from "@/lib/invitations";

interface SeatMapProps {
  tableName: string;
  capacity: number;
  /** Everyone seated at the table, this guest's party included. */
  seated: number;
  /** This guest's party size. */
  mine: number;
  c: InviteColors;
  f: InviteFonts;
}

/**
 * The guest's table from above (Invitation.showSeatMap): a chair per seat,
 * theirs filled in, other guests' outlined in a tint, free ones empty. Only
 * counts — never who else sits there.
 */
export default function SeatMap({ tableName, capacity, seated, mine, c, f }: SeatMapProps) {
  const seats = layoutSeats(capacity, seated, mine);
  // Chairs shrink as the table fills up, so they never touch.
  const chair = Math.max(5, Math.min(12, 70 / seats.length));
  return (
    <div data-testid="seat-map" style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "0.9rem" }}>
      <div style={{ position: "relative", width: 200, height: 200, maxWidth: "100%" }}>
        <svg viewBox="0 0 100 100" width="100%" height="100%" role="img" aria-label={`Mesa ${tableName}: ${seatsCaption(mine)}`}>
          <circle cx="50" cy="50" r="27" fill={`${c.primary}12`} stroke={`${c.primary}55`} strokeWidth="0.8" />
          {seats.map((s, i) => (
            <circle
              key={i}
              data-seat={s.kind}
              cx={s.x * 100}
              cy={s.y * 100}
              r={chair / 2}
              fill={s.kind === "mine" ? c.primary : s.kind === "taken" ? `${c.primary}30` : c.card}
              stroke={s.kind === "mine" ? c.primary : `${c.primary}70`}
              strokeWidth="0.8"
            />
          ))}
        </svg>
        <div style={{ position: "absolute", inset: "30%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", pointerEvents: "none" }}>
          <span style={{ fontSize: "0.55rem", fontWeight: 700, letterSpacing: "0.2em", color: c.muted }}>MESA</span>
          <span style={{ fontFamily: `'${f.heading}', serif`, fontWeight: 700, fontSize: "0.95rem", lineHeight: 1.1, color: c.text, overflowWrap: "anywhere" }}>{tableName}</span>
        </div>
      </div>
      <div style={{ fontWeight: 700, color: c.primary }}>{seatsCaption(mine)}</div>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "0.4rem 1rem", fontSize: "0.75rem", color: c.muted }}>
        <span style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem" }}><span style={{ width: 10, height: 10, borderRadius: "50%", background: c.primary }} />{mine === 1 ? "o seu lugar" : "os vossos lugares"}</span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem" }}><span style={{ width: 10, height: 10, borderRadius: "50%", background: `${c.primary}30`, border: `1px solid ${c.primary}70`, boxSizing: "border-box" }} />outros convidados</span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem" }}><span style={{ width: 10, height: 10, borderRadius: "50%", background: c.card, border: `1px solid ${c.primary}70`, boxSizing: "border-box" }} />livres</span>
      </div>
    </div>
  );
}
