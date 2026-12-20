"use client";
import React from "react";
import type { InviteColors, InviteFonts } from "@/lib/invitations";
import { photoPosition } from "@/lib/cover-focus";
import SmallPhoto from "./SmallPhoto";
import { emphasisParts } from "@/lib/text-emphasis";

/**
 * The invitation's last word: a photo (e.g. the family's) with a few lines
 * under it, after everything else and just before the footer
 * (Invitation.closingImage/closingFocus/closingText), signed off in
 * handwriting (closingSignature). Words wrapped in **double asterisks** are
 * shown bold in the accent colour (src/lib/text-emphasis.ts), e.g. a name. Shown when the photo or the text is set; off by default. An arched frame on templates
 * whose photos are arches, rounded otherwise.
 */
export default function ClosingPhoto({ image, focus, text, signature, arch, c, f }: {
  image?: string | null;
  focus?: string | null;
  text?: string | null;
  signature?: string | null;
  arch: boolean;
  c: InviteColors;
  f: InviteFonts;
}) {
  const words = text?.trim();
  const signoff = signature?.trim();
  if (!image && !words) return null;
  const paragraphs = words ? words.split(/\n\s*\n|\n/).map((p) => p.trim()).filter(Boolean) : [];
  const radius = arch ? "999px 999px 1.25rem 1.25rem" : "1.5rem";
  return (
    <section
      id="closing-photo"
      aria-label={words ? undefined : "Foto"}
      style={{ width: "100%", maxWidth: 520, padding: "3rem 1.5rem 1rem", boxSizing: "border-box", margin: "0 auto", display: "flex", flexDirection: "column", alignItems: "center", gap: "1.75rem", textAlign: "center" }}
    >
      {image && (
        <div style={{ width: "min(100%, 360px)", padding: 8, borderRadius: radius, border: `1.5px solid ${c.primary}`, boxSizing: "border-box", boxShadow: `0 24px 50px ${c.text}1f` }}>
          <div style={{ width: "100%", aspectRatio: "4 / 5", borderRadius: radius, overflow: "hidden", background: c.card }}>
            <SmallPhoto
              src={image}
              sizes="(max-width: 420px) 100vw, 360px"
              loading="lazy"
              decoding="async"
              alt=""
              style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: photoPosition(focus), display: "block" }}
            />
          </div>
        </div>
      )}
      {paragraphs.length > 0 && (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "1rem", maxWidth: 440 }}>
          <span aria-hidden="true" style={{ color: c.primary, fontSize: "0.9rem", letterSpacing: "0.6em", paddingLeft: "0.6em" }}>✦ ✦ ✦</span>
          {paragraphs.map((p, i) => (
            <p
              key={i}
              style={{
                margin: 0,
                fontFamily: `'${f.heading}', Georgia, serif`,
                fontStyle: i === 0 ? "italic" : "normal",
                fontSize: i === 0 ? "clamp(1.2rem, 4.2vw, 1.45rem)" : "clamp(1rem, 3.4vw, 1.12rem)",
                lineHeight: 1.6,
                color: i === 0 ? c.primary : c.text,
                overflowWrap: "anywhere",
              }}
            >
              {emphasisParts(p).map((part, j) => part.strong
                ? <strong key={j} style={{ fontWeight: 700, fontStyle: "normal", color: c.primary }}>{part.text}</strong>
                : <React.Fragment key={j}>{part.text}</React.Fragment>)}
            </p>
          ))}
          {signoff && (
            <p style={{ margin: "0.5rem 0 0", fontFamily: "'Great Vibes', cursive", fontSize: "clamp(1.7rem, 6vw, 2.1rem)", lineHeight: 1.2, color: c.primary, overflowWrap: "anywhere" }}>{signoff}</p>
          )}
        </div>
      )}
    </section>
  );
}
