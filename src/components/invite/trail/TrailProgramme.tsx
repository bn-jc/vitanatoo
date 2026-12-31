"use client";
import React from "react";
import type { InviteColors, InviteFonts, ProgramItem } from "@/lib/invitations";
import { momentMapUrl } from "@/lib/first-moment";
import { Animal, SUN, Tracks } from "./Safari";

/** Behind each animal, in their own order: none is lost on a ground of its own colour. */
const GROUNDS = ["#BFE0DA", SUN, "#D5E3A6", SUN];

/** The party as a trail: an animal waits at each stop, and its tracks lead to the next. */
export default function TrailProgramme({ items, c, f }: { items: ProgramItem[]; c: InviteColors; f: InviteFonts }) {
  if (!items?.length) return null;
  return (
    <ol data-testid="trail-programme" style={{ listStyle: "none", width: "100%", maxWidth: 640, boxSizing: "border-box", margin: 0, padding: 0 }}>
      {items.map((item, i) => {
        const right = i % 2 === 1;
        const href = momentMapUrl(item);
        return (
          <li key={item.id}>
            {i > 0 && <Tracks index={i - 1} flip={!right} colour={c.primary} />}
            <div style={{ display: "flex", flexDirection: right ? "row-reverse" : "row", alignItems: "center", gap: "1rem", textAlign: right ? "right" : "left" }}>
              <span aria-hidden="true" style={{ flexShrink: 0, width: "min(36vw, 190px)", aspectRatio: "1", borderRadius: "50%", background: GROUNDS[i % GROUNDS.length], display: "flex", alignItems: "center", justifyContent: "center" }}><Animal index={i} style={{ width: "94%" }} /></span>
              <div style={{ minWidth: 0, flex: 1, display: "flex", flexDirection: "column", alignItems: right ? "flex-end" : "flex-start" }}>
                {item.time && <p style={{ margin: 0, fontFamily: `'${f.heading}', sans-serif`, fontSize: "clamp(1.75rem, 8.4vw, 2.9rem)", lineHeight: 1.1, color: c.primary }}>{item.time}</p>}
                <h3 style={{ margin: "0.3rem 0 0", fontSize: "1.25rem", fontWeight: 800, lineHeight: 1.25, color: c.text, overflowWrap: "anywhere" }}>{item.title}</h3>
                {item.location && <p style={{ margin: "0.15rem 0 0", fontSize: "1.05rem", lineHeight: 1.45, color: c.muted, overflowWrap: "anywhere" }}>{item.location}</p>}
                {item.directions?.trim() && <p style={{ margin: "0.15rem 0 0", fontSize: "0.98rem", lineHeight: 1.45, color: c.muted, overflowWrap: "anywhere" }}>{item.directions.trim()}</p>}
                {href && <a href={href} target="_blank" rel="noopener noreferrer" className="own-map-link" style={{ color: c.primary }}>Ver no mapa</a>}
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
