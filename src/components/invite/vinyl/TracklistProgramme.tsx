"use client";
import React from "react";
import type { InviteColors, InviteFonts, ProgramItem } from "@/lib/invitations";
import { momentMapUrl } from "@/lib/first-moment";
import { WHITE, boldColour } from "../bold";
import { GOLD } from "./Disc";
import { SpinningDisc } from "./SpinningDisc";

/** The party as the back of the sleeve: the tracks, on side A and, when there are many, side B. */
export default function TracklistProgramme({ items, c, f }: { items: ProgramItem[]; c: InviteColors; f: InviteFonts }) {
  if (!items?.length) return null;
  const heading = `'${f.heading}', sans-serif`;
  const turn = items.length > 3 ? Math.ceil(items.length / 2) : items.length;
  return (
    <div data-testid="tracklist-programme" style={{ position: "relative", width: "100%", maxWidth: 640, boxSizing: "border-box", overflow: "hidden", background: boldColour(c), color: WHITE, padding: "1.5rem 1.25rem 1rem" }}>
      <SpinningDisc tone="black" labelColour={GOLD} style={{ position: "absolute", width: "min(46%, 200px)", right: "-3.4rem", top: "-3.4rem" }} />
      {[items.slice(0, turn), items.slice(turn)].map((side, s) => side.length > 0 && (
        <section key={s} aria-label={s ? "Lado B" : "Lado A"} style={{ position: "relative", paddingTop: s ? "1.5rem" : "min(13vw, 5rem)" }}>
          <p aria-hidden="true" style={{ margin: "0 0 0.4rem", fontFamily: heading, fontSize: "1.5rem", lineHeight: 1.2, color: "#FFDC8A" }}>{s ? "Lado B" : "Lado A"}</p>
          <ol style={{ listStyle: "none", margin: 0, padding: 0 }}>
            {side.map((item, i) => {
              const href = momentMapUrl(item);
              return (
                <li key={item.id} style={{ borderTop: "2px solid rgba(255,255,255,0.32)", padding: "1rem 0 0.75rem", display: "grid", gridTemplateColumns: "1.6rem minmax(0, 1fr)", columnGap: "0.6rem", alignItems: "baseline" }}>
                  <span aria-hidden="true" style={{ fontSize: "1.15rem", fontWeight: 700, color: "#FFDC8A" }}>{(s ? turn : 0) + i + 1}</span>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "baseline", gap: "0 0.75rem" }}>
                      <h3 style={{ margin: 0, minWidth: 0, flex: "1 1 8rem", fontSize: "1.25rem", fontWeight: 700, lineHeight: 1.25, overflowWrap: "anywhere" }}>{item.title}</h3>
                      {item.time && <p style={{ margin: 0, fontFamily: heading, fontSize: "clamp(1.7rem, 7.6vw, 2.4rem)", lineHeight: 1.1 }}>{item.time}</p>}
                    </div>
                    {item.location && <p style={{ margin: "0.15rem 0 0", fontSize: "1.05rem", lineHeight: 1.45, overflowWrap: "anywhere" }}>{item.location}</p>}
                    {item.directions?.trim() && <p style={{ margin: "0.15rem 0 0", fontSize: "0.98rem", lineHeight: 1.45, overflowWrap: "anywhere" }}>{item.directions.trim()}</p>}
                    {href && <a href={href} target="_blank" rel="noopener noreferrer" className="own-map-link" style={{ color: WHITE }}>Ver no mapa</a>}
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </div>
  );
}
