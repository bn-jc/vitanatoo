"use client";
import React from "react";
import type { InviteColors, InviteFonts, ProgramItem } from "@/lib/invitations";
import { momentMapUrl } from "@/lib/first-moment";
import { inkPrint } from "../cloth/prints";
import { INK, Panel, SpeedLines, spotColour, tone } from "./manga";

/** How far a frame's edge drops from one side to the other, in px. */
const SLANT = 28;

/** The party as a page of manga: a frame to each moment, the hour as its lettering. The dark ones are shaded with a capulana's print. */
export default function ScenesProgramme({ items, c, f }: { items: ProgramItem[]; c: InviteColors; f: InviteFonts }) {
  const looks = [
    { bg: c.card, ink: c.text },
    { bg: spotColour(c), ink: INK },
    { bg: c.text, ink: c.bg },
  ];
  return (
    <ol data-testid="scenes-programme" style={{ listStyle: "none", margin: 0, padding: 0, width: "100%", maxWidth: 620 }}>
      {items.map((item, i) => {
        const last = i === items.length - 1;
        const { bg, ink } = looks[i % looks.length];
        const right = i % 2 === 1;
        const href = momentMapUrl(item);
        // Each edge slants the other way to the one before, and the next frame's top follows it.
        const top = i === 0 ? "0 0, 100% 0" : right ? `0 ${SLANT}px, 100% 0` : `0 0, 100% ${SLANT}px`;
        const bottom = last ? "100% 100%, 0 100%" : right ? `100% 100%, 0 calc(100% - ${SLANT}px)` : `100% calc(100% - ${SLANT}px), 0 100%`;
        return (
          <li key={item.id} style={{ marginTop: i ? 9 - SLANT : 0 }}>
            <Panel shape={`polygon(${top}, ${bottom})`} line={c.text} bg={bg} inner={{ color: ink, padding: `${i ? SLANT + 18 : 22}px 1.15rem ${last ? 22 : SLANT + 16}px`, textAlign: right ? "right" : "left" }}>
              {/* With no dark frame for the print, the first one has it. */}
              {i === 0 && items.length < 3 && <div aria-hidden="true" data-testid="cloth-tone" style={{ position: "absolute", inset: 0, ...inkPrint(c.text), opacity: 0.22, maskImage: "linear-gradient(300deg, #000 14%, transparent 46%)", WebkitMaskImage: "linear-gradient(300deg, #000 14%, transparent 46%)" }} />}
              {i % 3 === 0 && items.length > 2 && <div aria-hidden="true" style={{ position: "absolute", inset: 0, ...tone(`${c.text}40`), maskImage: "linear-gradient(300deg, #000 8%, transparent 42%)", WebkitMaskImage: "linear-gradient(300deg, #000 8%, transparent 42%)" }} />}
              {i % 3 === 2 && <div aria-hidden="true" data-testid="cloth-tone" style={{ position: "absolute", inset: 0, ...inkPrint(spotColour(c)), maskImage: `linear-gradient(${right ? 60 : 300}deg, #000 14%, transparent 46%)`, WebkitMaskImage: `linear-gradient(${right ? 60 : 300}deg, #000 14%, transparent 46%)` }} />}
              {i % 3 === 1 && <SpeedLines colour={INK} style={{ opacity: 0.16 }} />}
              <div style={{ position: "relative", display: "flex", flexDirection: "column", alignItems: right ? "flex-end" : "flex-start" }}>
                {item.time && <p style={{ margin: 0, fontFamily: `'${f.heading}', sans-serif`, fontSize: "clamp(3.1rem, 16vw, 5.25rem)", lineHeight: 1, letterSpacing: "-0.04em" }}>{item.time}</p>}
                <h3 style={{ margin: "0.5rem 0 0", fontSize: "1.35rem", fontWeight: 800, lineHeight: 1.25, overflowWrap: "anywhere" }}>{item.title}</h3>
                {item.location && <p style={{ margin: "0.2rem 0 0", fontSize: "1.05rem", fontWeight: 500, lineHeight: 1.45, overflowWrap: "anywhere" }}>{item.location}</p>}
                {item.directions?.trim() && <p style={{ margin: "0.2rem 0 0", fontSize: "0.98rem", lineHeight: 1.45, overflowWrap: "anywhere" }}>{item.directions.trim()}</p>}
                {href && <a href={href} target="_blank" rel="noopener noreferrer" className="own-map-link" style={{ color: ink }}>Ver no mapa</a>}
              </div>
            </Panel>
          </li>
        );
      })}
    </ol>
  );
}
