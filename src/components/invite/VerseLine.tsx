"use client";
import React from "react";
import { BookOpen } from "lucide-react";
import type { InviteColors, InviteFonts } from "@/lib/invitations";

/** The couple's verse or quote, with its reference, as a small pill (Invitation.verseText/verseRef). */
export default function VerseLine({ text, reference, c, f }: { text?: string | null; reference?: string | null; c: InviteColors; f: InviteFonts }) {
  const verse = text?.trim();
  if (!verse) return null;
  const ref = reference?.trim();
  return (
    <figure
      data-testid="verse-line"
      style={{
        margin: "0 auto",
        maxWidth: "100%",
        display: "inline-flex",
        alignItems: "center",
        flexWrap: "wrap",
        justifyContent: "center",
        gap: "0.4rem 0.7rem",
        padding: "0.65rem 1.1rem",
        borderRadius: "1.25rem",
        border: `1px solid ${c.primary}35`,
        background: c.card,
        boxSizing: "border-box",
      }}
    >
      <BookOpen size={16} color={c.primary} aria-hidden="true" style={{ flexShrink: 0 }} />
      <blockquote style={{ margin: 0, fontFamily: `'${f.heading}', serif`, fontStyle: "italic", fontSize: "0.98rem", lineHeight: 1.45, color: c.text, overflowWrap: "anywhere", whiteSpace: "pre-line" }}>
        &ldquo;{verse}&rdquo;
      </blockquote>
      {ref && <figcaption style={{ fontSize: "0.75rem", fontWeight: 700, letterSpacing: "0.04em", color: c.primary, whiteSpace: "nowrap" }}>{ref}</figcaption>}
    </figure>
  );
}
