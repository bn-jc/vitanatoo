"use client";
import React from "react";
import type { InviteColors, InviteFonts, ProgramItem } from "@/lib/invitations";
import { momentMapUrl } from "@/lib/first-moment";
import { Outfit, boxColour, satin } from "./doll";

/** The party as a wardrobe: an outfit on the rail for each moment. */
export default function WardrobeProgramme({ items, c, f }: { items: ProgramItem[]; c: InviteColors; f: InviteFonts }) {
  if (!items?.length) return null;
  const box = boxColour(c);
  return (
    <ol data-testid="wardrobe-programme" style={{ listStyle: "none", width: "100%", maxWidth: 640, boxSizing: "border-box", margin: 0, padding: 0, overflow: "hidden", background: c.card, border: `9px solid ${box}`, borderRadius: "1.75rem 1.75rem 0.75rem 0.75rem" }}>
      {items.map((item, i) => {
        const right = i % 2 === 1;
        const href = momentMapUrl(item);
        return (
          <li key={item.id} style={{ position: "relative", borderTop: i ? `9px solid ${box}` : undefined, padding: "1.15rem 1.1rem 1.4rem", display: "flex", flexDirection: right ? "row-reverse" : "row", alignItems: "flex-start", gap: "1rem", textAlign: right ? "right" : "left" }}>
            <span aria-hidden="true" style={{ position: "absolute", left: 0, right: 0, top: "1.15rem", height: 7, background: "linear-gradient(180deg, #AEBACB, #7F8DA3)" }} />
            <Outfit index={i} colour={box} satin={satin(c)} style={{ position: "relative", flexShrink: 0, width: "min(31vw, 150px)" }} />
            <div style={{ minWidth: 0, flex: 1, paddingTop: "2rem", display: "flex", flexDirection: "column", alignItems: right ? "flex-end" : "flex-start" }}>
              {item.time && <p style={{ margin: 0, fontFamily: `'${f.heading}', serif`, fontSize: "clamp(2.5rem, 12vw, 3.75rem)", lineHeight: 1, color: c.primary, fontVariantNumeric: "lining-nums" }}>{item.time}</p>}
              <h3 style={{ margin: "0.35rem 0 0", fontSize: "1.25rem", fontWeight: 700, lineHeight: 1.25, color: c.text, overflowWrap: "anywhere" }}>{item.title}</h3>
              {item.location && <p style={{ margin: "0.15rem 0 0", fontSize: "1.05rem", lineHeight: 1.45, color: c.muted, overflowWrap: "anywhere" }}>{item.location}</p>}
              {item.directions?.trim() && <p style={{ margin: "0.15rem 0 0", fontSize: "0.98rem", lineHeight: 1.45, color: c.muted, overflowWrap: "anywhere" }}>{item.directions.trim()}</p>}
              {href && <a href={href} target="_blank" rel="noopener noreferrer" className="own-map-link" style={{ color: c.primary }}>Ver no mapa</a>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
