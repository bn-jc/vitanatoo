"use client";
import React from "react";
import type { InviteColors, InviteFonts } from "@/lib/invitations";

/** The couple's line set across a full page of the invitation's colour, in
 * place of the drawn bride and groom (ScrollytellingCouple). */
export default function MagazinePullQuote({ title, subtitle, c, f }: { title?: string; subtitle?: string; c: InviteColors; f: InviteFonts }) {
  return (
    <section id="couple-intro" className="mag-bleed mag-quote" style={{ background: c.primary, color: c.onFill ?? "#fff" }}>
      <h2 style={{ margin: 0, fontFamily: `'${f.heading}', serif`, fontSize: "clamp(3rem, 14.5vw, 6rem)", fontWeight: 500, lineHeight: 0.98, letterSpacing: "-0.03em", textWrap: "balance", overflowWrap: "break-word", maxWidth: "11ch" }}>
        {title || "Dois Caminhos, Um Destino"}
      </h2>
      <p style={{ margin: "1.75rem 0 0", fontSize: "1.15rem", lineHeight: 1.45 }}>{subtitle || "Onde o amor se une para sempre"}</p>
    </section>
  );
}
