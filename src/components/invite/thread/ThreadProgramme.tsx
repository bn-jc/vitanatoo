"use client";
import React from "react";
import type { InviteColors, InviteFonts, ProgramItem } from "@/lib/invitations";
import { momentMapUrl } from "@/lib/first-moment";
import { ThreadIn } from "./thread";

/** The day along the thread: a knot at each moment, the line swaying to one
 * side and the other between them. It comes in from one edge of the screen and leaves by the other. */
export default function ThreadProgramme({ items, c, f }: { items: ProgramItem[]; c: InviteColors; f: InviteFonts }) {
  if (!items?.length) return null;
  return (
    <>
    <ThreadIn color={c.primary} />
    <ol data-testid="thread-programme" style={{ listStyle: "none", margin: 0, padding: 0, width: "100%", maxWidth: 520, textAlign: "left" }}>
      {items.map((item, i) => {
        const last = i === items.length - 1;
        const href = momentMapUrl(item);
        return (
          <li key={item.id} style={{ position: "relative", display: "flex", gap: "1.1rem", paddingBottom: last ? 0 : "2.75rem" }}>
            <div aria-hidden="true" style={{ position: "relative", width: 56, flexShrink: 0 }}>
              {last ? (
                <svg width="56" height="90" fill="none" stroke={c.primary} strokeWidth="2.5" style={{ position: "absolute", left: 0, top: 26, overflow: "visible" }}>
                  <path d="M28 0C30 50 12 86 -60 86H-3000" />
                </svg>
              ) : (
                // Stretched to the moment's own height, from this knot to the next.
                <svg viewBox="0 0 56 100" preserveAspectRatio="none" fill="none" stroke={c.primary} strokeWidth="2.5" style={{ position: "absolute", left: 0, top: 26, width: 56, height: "calc(100% + 2.75rem)" }}>
                  <path vectorEffect="non-scaling-stroke" d={i % 2 ? "M28 0C-22 34 66 62 28 100" : "M28 0C78 34 -10 62 28 100"} />
                </svg>
              )}
              <svg width="56" height="52" viewBox="0 0 56 52" style={{ position: "relative", display: "block" }}>
                <circle cx="28" cy="26" r="8.5" fill={c.primary} />
                <path d="M20 29C25 21 31 31 36 23" fill="none" stroke={c.bg} strokeWidth="1.75" />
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
    </>
  );
}
