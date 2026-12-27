"use client";
import React from "react";
import type { InviteColors } from "@/lib/invitations";
import { renderFormattedText } from "@/lib/richText";

/**
 * A handwritten-style note from the couple, signed with their names, just
 * before the footer (Invitation.coupleNote). A slightly tilted card with a
 * leafy sprig, in the invitation's colours.
 */
export default function CoupleNote({ note, signature, label = "Uma nota dos noivos", c }: { note?: string | null; signature: string; label?: string; c: InviteColors }) {
  const text = note?.trim();
  if (!text) return null;
  return (
    <section id="couple-note" aria-label={label} style={{ width: "100%", maxWidth: 520, padding: "3rem 1.5rem 1rem", boxSizing: "border-box", margin: "0 auto" }}>
      <div style={{ position: "relative", background: c.card, color: c.text, borderRadius: "0.4rem", padding: "1.8rem 1.6rem 1.4rem", boxShadow: `0 10px 26px ${c.text}14`, transform: "rotate(1.2deg)", display: "flex", flexDirection: "column", gap: "0.6rem" }}>
        <svg width="70" height="40" viewBox="0 0 70 40" aria-hidden="true" style={{ position: "absolute", top: -18, right: 18 }}>
          <path d="M4 30C20 24 40 18 66 6" stroke="#5E7350" strokeWidth="1.6" fill="none" />
          <path d="M18 26C14 16 22 10 26 12C28 18 24 24 18 26Z" fill="#8FA27F" />
          <path d="M34 20C32 10 40 4 44 6C45 12 40 18 34 20Z" fill="#5E7350" />
          <path d="M30 22C38 28 46 26 46 22C40 18 34 20 30 22Z" fill={c.primary} />
          <path d="M50 13C58 18 64 15 64 11C58 8 54 10 50 13Z" fill="#8FA27F" />
        </svg>
        <p style={{ margin: 0, fontFamily: "'Caveat', cursive", fontSize: "1.55rem", lineHeight: 1.25, whiteSpace: "pre-line", overflowWrap: "anywhere" }}>{renderFormattedText(text, "story", c)}</p>
        {signature && <p style={{ margin: 0, alignSelf: "flex-end", fontFamily: "'Great Vibes', cursive", fontSize: "1.9rem", lineHeight: 1.1, color: c.primary, textAlign: "right", whiteSpace: "pre-line" }}>{signature}</p>}
      </div>
    </section>
  );
}
