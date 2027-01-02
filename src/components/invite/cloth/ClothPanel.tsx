"use client";
import React from "react";
import type { InviteColors, InviteFonts } from "@/lib/invitations";
import { WHITE, boldColour } from "../bold";
import { BRICK, SAFFRON, print } from "./prints";

/** The couple's line where two prints are sewn into one cloth, in place of the
 * drawn bride and groom (ScrollytellingCouple). */
export default function ClothPanel({ title, subtitle, c, f }: { title?: string; subtitle?: string; c: InviteColors; f: InviteFonts }) {
  const ground = boldColour(c);
  return (
    <section id="couple-intro" className="own-bleed" style={{ margin: "3.5rem 0", display: "flex", alignItems: "center", justifyContent: "center", padding: "5rem 1rem" }}>
      <div aria-hidden="true" style={{ position: "absolute", inset: 0, display: "flex" }}>
        <div style={{ flex: 1, ...print(0, ground), backgroundPosition: "right center" }} />
        <div style={{ flex: 1, ...print(3, BRICK, undefined, true), backgroundPosition: "left center" }} />
        {/* The seam. */}
        <svg width="28" height="100%" style={{ position: "absolute", left: "calc(50% - 14px)", top: 0 }}>
          <pattern id="seam" width="28" height="22" patternUnits="userSpaceOnUse"><path d="M3 4L25 15" stroke={WHITE} strokeWidth="4.5" strokeLinecap="round" /></pattern>
          <rect width="28" height="100%" fill="url(#seam)" />
        </svg>
      </div>
      <div style={{ position: "relative", width: "min(100%, 440px)", boxSizing: "border-box", padding: "2rem 1.1rem 2.1rem", background: ground, color: WHITE, border: `7px solid ${SAFFRON}`, textAlign: "center" }}>
        <h2 style={{ margin: 0, fontFamily: `'${f.heading}', serif`, fontSize: "clamp(2.2rem, 10vw, 3.4rem)", fontWeight: 400, lineHeight: 1.08, letterSpacing: "-0.02em", textWrap: "balance", overflowWrap: "break-word" }}>{title || "Do Mesmo Pano"}</h2>
        <p style={{ margin: "0.7rem 0 0", fontSize: "1.15rem", lineHeight: 1.45 }}>{subtitle || "Dois padrões que ficam bem juntos"}</p>
      </div>
    </section>
  );
}
