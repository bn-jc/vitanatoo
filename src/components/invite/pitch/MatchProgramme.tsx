"use client";
import React from "react";
import type { InviteColors, InviteFonts, ProgramItem } from "@/lib/invitations";
import { momentMapUrl } from "@/lib/first-moment";
import { Ball, WHITE, grass, onShirt, shirtColour } from "./football";

const DISC = 58;

/** The party on the tactics board: a player for each moment, passing from one
 * side to the other until the ball is in the goal. */
export default function MatchProgramme({ items, c, f }: { items: ProgramItem[]; c: InviteColors; f: InviteFonts }) {
  if (!items?.length) return null;
  const line = `4px solid ${WHITE}`;
  const heading = `'${f.heading}', sans-serif`;
  const endsRight = items.length % 2 === 0;
  return (
    <div style={{ width: "100%", maxWidth: 560, boxSizing: "border-box", padding: 14, borderRadius: 14, ...grass(56), color: WHITE }}>
      <div style={{ position: "relative", border: line, padding: "2.1rem 1rem 0", overflow: "hidden" }}>
        {/* Their half: the area at the top. */}
        <div aria-hidden="true" style={{ position: "absolute", top: -4, left: "50%", width: "46%", height: 30, transform: "translateX(-50%)", boxSizing: "border-box", border: line, opacity: 0.45 }} />
        <ol data-testid="match-programme" style={{ position: "relative", listStyle: "none", margin: "1.4rem 0 0", padding: 0 }}>
          {items.map((item, i) => {
            const right = i % 2 === 1;
            const last = i === items.length - 1;
            const href = momentMapUrl(item);
            return (
              <li key={item.id}>
                <div style={{ display: "flex", flexDirection: right ? "row-reverse" : "row", alignItems: "flex-start", gap: "0.9rem", textAlign: right ? "right" : "left" }}>
                  <span aria-hidden="true" style={{ flexShrink: 0, width: DISC, height: DISC, boxSizing: "border-box", borderRadius: "50%", border: line, background: shirtColour(c), color: onShirt(shirtColour(c)), display: "flex", alignItems: "center", justifyContent: "center", fontFamily: heading, fontSize: "2.1rem", fontWeight: 900, lineHeight: 1 }}>{i + 1}</span>
                  <div style={{ minWidth: 0, display: "flex", flexDirection: "column", alignItems: right ? "flex-end" : "flex-start" }}>
                    {item.time && <p style={{ margin: 0, fontFamily: heading, fontSize: "clamp(3rem, 14vw, 4.25rem)", fontWeight: 900, lineHeight: 0.92, fontVariantNumeric: "lining-nums tabular-nums" }}>{item.time}</p>}
                    <h3 style={{ margin: "0.3rem 0 0", fontSize: "1.3rem", fontWeight: 700, lineHeight: 1.25, overflowWrap: "anywhere" }}>{item.title}</h3>
                    {item.location && <p style={{ margin: "0.15rem 0 0", fontSize: "1.05rem", lineHeight: 1.45, overflowWrap: "anywhere" }}>{item.location}</p>}
                    {item.directions?.trim() && <p style={{ margin: "0.15rem 0 0", fontSize: "0.98rem", lineHeight: 1.45, overflowWrap: "anywhere" }}>{item.directions.trim()}</p>}
                    {href && <a href={href} target="_blank" rel="noopener noreferrer" className="own-map-link" style={{ color: WHITE }}>Ver no mapa</a>}
                  </div>
                </div>
                {/* The pass to the next player, or the shot. */}
                <Pass from={right ? "right" : "left"} to={last ? "goal" : right ? "left" : "right"} />
              </li>
            );
          })}
        </ol>
        <div aria-hidden="true" style={{ position: "relative", height: 74, margin: "0 auto", width: "62%", boxSizing: "border-box", border: line, borderBottom: "none", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ position: "absolute", bottom: 0, left: "50%", width: "56%", height: 34, transform: "translateX(-50%)", boxSizing: "border-box", border: line, borderBottom: "none" }} />
          <Ball style={{ position: "relative", width: 44, transform: `rotate(${endsRight ? -20 : 20}deg)` }} />
        </div>
      </div>
    </div>
  );
}

/** A dashed pass across the pitch. Its ends are the middles of the players, half a disc in from each side. */
function Pass({ from, to }: { from: "left" | "right"; to: "left" | "right" | "goal" }) {
  const inset = DISC / 2;
  const mirrored = from === "right";
  return (
    <div aria-hidden="true" style={{ height: 78, padding: `0 ${inset}px`, transform: mirrored ? "scaleX(-1)" : undefined }}>
      <svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none" fill="none" stroke={WHITE} strokeWidth="4" strokeLinecap="round" style={{ display: "block", overflow: "visible" }}>
        <path vectorEffect="non-scaling-stroke" strokeDasharray="1 11" d={to === "goal" ? "M0 12C2 62 30 74 50 96" : "M0 12C4 66 96 36 100 90"} />
      </svg>
    </div>
  );
}
