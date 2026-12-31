"use client";
import React from "react";
import type { InviteColors, InviteFonts, ProgramItem } from "@/lib/invitations";
import { momentMapUrl } from "@/lib/first-moment";

/** The day along the thread: a knot at each moment, the line swaying to one
 * side and the other between them, and the heart at the last. */
export default function ThreadProgramme({ items, c, f }: { items: ProgramItem[]; c: InviteColors; f: InviteFonts }) {
  return (
    <ol data-testid="thread-programme" style={{ listStyle: "none", margin: 0, padding: 0, width: "100%", maxWidth: 520, textAlign: "left" }}>
      {items.map((item, i) => {
        const last = i === items.length - 1;
        const href = momentMapUrl(item);
        return (
          <li key={item.id} style={{ position: "relative", display: "flex", gap: "1.1rem", paddingBottom: last ? 0 : "2.75rem" }}>
            <div aria-hidden="true" style={{ position: "relative", width: 56, flexShrink: 0 }}>
              {!last && (
                // Stretched to the moment's own height, from the tip of this heart into the dip of the next.
                <svg viewBox="0 0 56 100" preserveAspectRatio="none" fill="none" stroke={c.primary} strokeWidth="2.5" style={{ position: "absolute", left: 0, top: 44, width: 56, height: "calc(100% + 2.75rem - 29px)" }}>
                  <path vectorEffect="non-scaling-stroke" d={i % 2 ? "M28 0C-22 34 66 62 28 100" : "M28 0C78 34 -10 62 28 100"} />
                </svg>
              )}
              <svg width="56" height="52" viewBox="0 0 56 52" style={{ position: "relative", display: "block" }}>
                <path d="M28 44C12 33 7 25 7 17C7 10 12 7 17 7C22 7 26 10 28 15C30 10 34 7 39 7C44 7 49 10 49 17C49 25 44 33 28 44Z" fill={last ? c.primary : c.bg} stroke={c.primary} strokeWidth="2.5" strokeLinejoin="round" />
              </svg>
            </div>
            <div style={{ minWidth: 0, paddingTop: "0.2rem" }}>
              {item.time && <p style={{ margin: 0, fontFamily: `'${f.heading}', serif`, fontSize: "clamp(1.9rem, 8vw, 2.5rem)", fontWeight: 600, lineHeight: 1.05, letterSpacing: "-0.02em", color: c.primary, fontVariantNumeric: "lining-nums tabular-nums" }}>{item.time}</p>}
              <h3 style={{ margin: "0.3rem 0 0", fontSize: "1.25rem", fontWeight: 600, lineHeight: 1.3, color: c.text, overflowWrap: "anywhere" }}>{item.title}</h3>
              {item.location && <p style={{ margin: "0.2rem 0 0", fontSize: "1.02rem", lineHeight: 1.45, color: c.text, overflowWrap: "anywhere" }}>{item.location}</p>}
              {item.directions?.trim() && <p style={{ margin: "0.2rem 0 0", fontSize: "0.95rem", lineHeight: 1.45, color: c.muted, overflowWrap: "anywhere" }}>{item.directions.trim()}</p>}
              {href && <a href={href} target="_blank" rel="noopener noreferrer" className="own-map-link" style={{ color: c.primary }}>Ver no mapa</a>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
