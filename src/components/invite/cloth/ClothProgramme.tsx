"use client";
import React from "react";
import type { InviteColors, InviteFonts, ProgramItem } from "@/lib/invitations";
import { momentMapUrl } from "@/lib/first-moment";
import { boldColour } from "../bold";
import { print } from "./prints";

/** The day as a pile of folded capulanas, a print for each moment. */
export default function ClothProgramme({ items, c, f }: { items: ProgramItem[]; c: InviteColors; f: InviteFonts }) {
  if (!items?.length) return null;
  const ground = boldColour(c);
  return (
    <ol data-testid="cloth-programme" style={{ listStyle: "none", width: "100%", maxWidth: 640, margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 6 }}>
      {items.map((item, i) => {
        const href = momentMapUrl(item);
        return (
          <li key={item.id} style={{ display: "flex", alignItems: "stretch", overflow: "hidden", minHeight: "10rem", borderRadius: "2.4rem 0.4rem 0.4rem 2.4rem", background: c.card, boxShadow: `inset 0 0 0 3px ${ground}` }}>
            {/* The fold. */}
            <span data-testid="print" aria-hidden="true" style={{ flexShrink: 0, width: "min(31vw, 180px)", ...print(i + 1, ground, 78), boxShadow: "inset 14px 0 14px -8px rgba(0,0,0,0.35), inset -5px 0 0 rgba(0,0,0,0.18)" }} />
            <div style={{ minWidth: 0, flex: 1, padding: "1.2rem 1rem 0.9rem 1.2rem", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "flex-start", textAlign: "left" }}>
              {item.time && <p style={{ margin: 0, fontFamily: `'${f.heading}', serif`, fontSize: "clamp(2.3rem, 10.6vw, 3.4rem)", lineHeight: 1, letterSpacing: "-0.02em", color: c.primary }}>{item.time}</p>}
              <h3 style={{ margin: "0.4rem 0 0", fontSize: "1.2rem", fontWeight: 700, lineHeight: 1.25, color: c.text, overflowWrap: "anywhere" }}>{item.title}</h3>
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
