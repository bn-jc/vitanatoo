"use client";
import React from "react";
import type { InviteColors, InviteFonts, ProgramItem } from "@/lib/invitations";
import { contrastRatio, mixed } from "@/lib/contrast";
import { momentMapUrl } from "@/lib/first-moment";
import { AgeCandles, CRUMB, ClothBand, Drip, creamColour, iceColour } from "./cake";

/** The party as a tiered cake: a moment on each tier, from the small one at
 * the top to the widest, icing running from one onto the next and a capulana's border round each. */
export default function CakeProgramme({ items, c, f }: { items: ProgramItem[]; c: InviteColors; f: InviteFonts }) {
  const ice = iceColour(c);
  const cream = creamColour(c);
  // Dark enough to stand on a pale page, pale on a dark one; never plain black.
  const stand = contrastRatio(c.text, "#FFFFFF") > 4.5 ? mixed(ice, "#000000", 0.6) : cream;
  const narrowest = items.length > 1 ? 76 : 100;
  return (
    <div style={{ width: "100%", maxWidth: 480, display: "flex", flexDirection: "column", alignItems: "center" }}>
      <AgeCandles fill={ice} stripe={cream} style={{ height: 92, marginBottom: -4, color: c.muted }} />
      <ol data-testid="cake-programme" style={{ listStyle: "none", margin: 0, padding: 0, width: "100%", display: "flex", flexDirection: "column", alignItems: "center" }}>
        {items.map((item, i) => {
          const iced = i % 2 === 0;
          const ink = iced ? "#FFFFFF" : CRUMB;
          const href = momentMapUrl(item);
          return (
            <li key={item.id} style={{ position: "relative", width: `${narrowest + (items.length > 1 ? (i * (100 - narrowest)) / (items.length - 1) : 0)}%`, boxSizing: "border-box", overflow: "hidden", borderRadius: i === 0 ? "1.5rem 1.5rem 0 0" : "1.1rem 1.1rem 0 0", padding: `${i ? "3.6rem" : "1.9rem"} 1rem calc(1.3rem + 39px)`, background: iced ? ice : cream, color: ink, textAlign: "center" }}>
              {/* The tier above's icing, run down onto this one. */}
              {i > 0 && <Drip colour={iced ? cream : ice} style={{ position: "absolute", top: 0, left: 0, right: 0 }} />}
              <ClothBand colour={iced ? cream : ice} inner={iced ? ice : cream} />
              {item.time && <p style={{ margin: 0, fontFamily: `'${f.heading}', sans-serif`, fontSize: "clamp(2rem, 9vw, 2.75rem)", fontWeight: 800, lineHeight: 1, letterSpacing: "-0.03em", fontVariantNumeric: "tabular-nums" }}>{item.time}</p>}
              <h3 style={{ margin: "0.4rem 0 0", fontSize: "1.25rem", fontWeight: 600, lineHeight: 1.25, overflowWrap: "anywhere" }}>{item.title}</h3>
              {item.location && <p style={{ margin: "0.25rem 0 0", fontSize: "1.02rem", lineHeight: 1.4, overflowWrap: "anywhere" }}>{item.location}</p>}
              {item.directions?.trim() && <p style={{ margin: "0.25rem 0 0", fontSize: "0.95rem", lineHeight: 1.4, overflowWrap: "anywhere" }}>{item.directions.trim()}</p>}
              {href && <a href={href} target="_blank" rel="noopener noreferrer" className="own-map-link" style={{ color: ink, margin: "0 auto" }}>Ver no mapa</a>}
            </li>
          );
        })}
      </ol>
      {/* The plate. */}
      <div aria-hidden="true" style={{ width: "108%", maxWidth: "calc(100vw - 1.5rem)", height: 14, borderRadius: "4px 4px 999px 999px", background: stand }} />
    </div>
  );
}
