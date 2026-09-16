import React from 'react';
import { type InviteColors, type InviteFonts } from "@/lib/invitations";

interface SectionTitleProps {
  title: string;
  colors: InviteColors;
  fonts: InviteFonts;
  compact?: boolean;
}

export default function SectionTitle({ title, colors, fonts, compact }: SectionTitleProps) {
  return (
    <div className="section-title" style={{ marginBottom: compact ? "1.5rem" : "3.5rem", textAlign: "center" }}>
      <h2 style={{ fontFamily: `'${fonts.heading}', serif`, fontSize: "2.25rem", color: colors.text, marginBottom: "0.5rem", letterSpacing: "0.02em" }}>{title}</h2>
      <div style={{ width: 40, height: 3, background: `linear-gradient(90deg, transparent, ${colors.primary}, transparent)`, margin: "0 auto" }} />
    </div>
  );
}
