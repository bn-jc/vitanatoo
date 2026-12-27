"use client";
import React from "react";
import type { InviteColors, InviteFonts, ProgramItem } from "@/lib/invitations";

/** The day as a magazine listing: the time large on the left, what and where
 * beside it, a rule between moments; the dress code closes it. */
export default function MagazineProgramme({ items, dressCode, c, f }: { items: ProgramItem[]; dressCode?: string; c: InviteColors; f: InviteFonts }) {
  const rule = `1px solid ${c.text}30`;
  const heading: React.CSSProperties = { margin: 0, fontFamily: `'${f.heading}', serif`, fontWeight: 500, lineHeight: 1.15, color: c.text, overflowWrap: "anywhere" };
  return (
    <div data-testid="magazine-programme" style={{ width: "100%", borderBottom: rule }}>
      <ol style={{ listStyle: "none", margin: 0, padding: 0 }}>
        {items.map((item) => {
          const href = item.map || (item.location ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(item.location)}` : null);
          return (
            <li key={item.id} className="mag-row mag-programme-row" style={{ borderTop: rule }}>
              <span style={{ fontFamily: `'${f.heading}', serif`, fontSize: "clamp(1.7rem, 7.4vw, 2.6rem)", lineHeight: 1, letterSpacing: "-0.02em", color: c.primary, fontVariantNumeric: "lining-nums tabular-nums" }}>{item.time}</span>
              <div style={{ minWidth: 0 }}>
                <h3 style={{ ...heading, fontSize: "clamp(1.45rem, 6vw, 2rem)" }}>{item.title}</h3>
                {item.location && <p style={{ margin: "0.35rem 0 0", color: c.text, lineHeight: 1.45, overflowWrap: "anywhere" }}>{item.location}</p>}
                {item.directions?.trim() && <p style={{ margin: "0.2rem 0 0", color: c.muted, fontSize: "0.95rem", lineHeight: 1.45, overflowWrap: "anywhere" }}>{item.directions.trim()}</p>}
                {href && <a className="mag-link" href={href} target="_blank" rel="noopener noreferrer" style={{ color: c.primary }}>Ver no mapa</a>}
              </div>
            </li>
          );
        })}
      </ol>
      {dressCode && (
        <div id="dress-code" className="mag-row mag-programme-row" style={{ borderTop: rule }}>
          <span style={{ color: c.muted, lineHeight: 1.6 }}>Dress code</span>
          <span style={{ ...heading, fontSize: "clamp(1.45rem, 6vw, 2rem)", whiteSpace: "pre-line" }}>{dressCode}</span>
        </div>
      )}
    </div>
  );
}
