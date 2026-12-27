"use client";
import React from "react";
import type { Invitation, InviteColors, InviteFonts } from "@/lib/invitations";

const mapsUrl = (place: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}`;

/**
 * The magazine layout's page after the cover: the couple's photos side by
 * side, the message as the opening paragraph, and when and where as a ruled
 * listing.
 */
export default function MagazineHero({ inv, c, f, photos, message, calendar, verse, formatDate }: {
  inv: Invitation;
  c: InviteColors;
  f: InviteFonts;
  /** The couple's photos, in the shape and frame the couple chose. */
  photos: React.ReactNode;
  message: React.ReactNode;
  /** The month with the day marked, when the couple chose it over the written date. */
  calendar: React.ReactNode;
  verse: React.ReactNode;
  formatDate: (dateStr: string) => string;
}) {
  const rule = `1px solid ${c.text}30`;
  const term: React.CSSProperties = { color: c.muted, fontSize: "0.95rem", lineHeight: 1.5 };
  const detail: React.CSSProperties = { margin: 0, fontFamily: `'${f.heading}', serif`, fontSize: "1.35rem", lineHeight: 1.25, color: c.text, overflowWrap: "anywhere" };
  return (
    <div id="hero" className="mag-section mag-hero">
      {photos}
      <div className="mag-hero-text">
        <p style={{ margin: 0, fontFamily: `'${f.heading}', serif`, fontSize: "clamp(1.45rem, 6.2vw, 2.1rem)", lineHeight: 1.32, color: c.text, textWrap: "pretty", overflowWrap: "anywhere", whiteSpace: "pre-line" }}>{message}</p>
        {calendar}
        <dl style={{ margin: 0 }}>
          {!calendar && inv.eventDate && (
            <div className="mag-row" style={{ borderTop: rule }}>
              <dt style={term}>Quando</dt>
              <dd style={detail}>{formatDate(inv.eventDate)}</dd>
            </div>
          )}
          {inv.location && (
            <div className="mag-row" style={{ borderTop: rule, borderBottom: rule }}>
              <dt style={term}>Onde</dt>
              <dd style={detail}>
                {inv.location}
                <a className="mag-link" href={mapsUrl(inv.location)} target="_blank" rel="noopener noreferrer" style={{ color: c.primary, fontFamily: `'${f.body}', sans-serif` }}>Ver no mapa</a>
              </dd>
            </div>
          )}
        </dl>
        {verse}
      </div>
    </div>
  );
}
