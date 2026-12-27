"use client";
import React from "react";
import type { InviteColors, InviteFonts } from "@/lib/invitations";

/**
 * The invitation's dress code (Invitation.dressCode), e.g. "Smart Casual":
 * a small "Dress Code" label over the value, between two fine rules, in the
 * invitation's colours. Shown after the programme; nothing when unset.
 */
export default function DressCode({ value, c, f }: { value?: string | null; c: InviteColors; f: InviteFonts }) {
  const text = value?.trim();
  if (!text) return null;
  const rule = (dir: "left" | "right") => (
    <span aria-hidden="true" style={{ width: "clamp(24px, 9vw, 48px)", height: 1, flexShrink: 0, background: `linear-gradient(to ${dir}, transparent, ${c.primary})` }} />
  );
  return (
    <div id="dress-code" style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "0.35rem", textAlign: "center", width: "100%", maxWidth: 460, margin: "0 auto" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "0.7rem", fontSize: "0.72rem", textTransform: "uppercase", letterSpacing: "0.18em", color: c.primary, fontWeight: 700 }}>
        {rule("right")}
        <span>Dress Code</span>
        {rule("left")}
      </div>
      <div style={{ fontFamily: `'${f.heading}', serif`, fontSize: "1.4rem", fontWeight: 600, lineHeight: 1.25, color: c.text, overflowWrap: "anywhere", whiteSpace: "pre-line" }}>{text}</div>
    </div>
  );
}
