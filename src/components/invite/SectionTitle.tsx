import React from 'react';
import { type InviteColors, type InviteFonts } from "@/lib/invitations";
import { useInviteLayout } from "./InviteLayoutContext";

interface SectionTitleProps {
  title: string;
  colors: InviteColors;
  fonts: InviteFonts;
  compact?: boolean;
}

export default function SectionTitle({ title, colors, fonts, compact }: SectionTitleProps) {
  const layout = useInviteLayout();
  const marginBottom = compact ? "1.5rem" : "3.5rem";

  if (layout === "editorial") {
    return (
      <div className="section-title" style={{ marginBottom, textAlign: "center", width: "100%" }}>
        <h2 style={{ fontFamily: `'${fonts.heading}', serif`, fontSize: "1.35rem", fontWeight: 600, color: colors.text, marginBottom: "0.9rem", letterSpacing: "0.28em", textTransform: "uppercase" }}>{title}</h2>
        <div style={{ width: "min(320px, 70%)", height: 1, background: `${colors.primary}60`, margin: "0 auto" }} />
      </div>
    );
  }

  if (layout === "magazine") {
    return (
      <div className="section-title" style={{ marginBottom: compact ? "1.25rem" : "2rem", textAlign: "left", width: "100%" }}>
        <h2 style={{ margin: 0, fontFamily: `'${fonts.heading}', serif`, fontSize: compact ? "clamp(1.9rem, 8.6vw, 2.75rem)" : "clamp(2.5rem, 12vw, 4.25rem)", fontWeight: 500, lineHeight: 1.02, letterSpacing: "-0.025em", textWrap: "balance", color: colors.text, overflowWrap: "break-word" }}>{title}</h2>
      </div>
    );
  }

  if (layout === "card") {
    return (
      <div className="section-title" style={{ marginBottom, textAlign: "center" }}>
        <h2 style={{ fontFamily: `'${fonts.heading}', serif`, fontSize: "2.1rem", fontStyle: "italic", fontWeight: 400, color: colors.text, marginBottom: "0.6rem", letterSpacing: "0.01em" }}>{title}</h2>
        <div aria-hidden="true" style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "0.75rem", color: colors.primary }}>
          <span style={{ width: 48, height: 1, background: `${colors.primary}70` }} />
          <span style={{ fontSize: "0.8rem", lineHeight: 1 }}>✦</span>
          <span style={{ width: 48, height: 1, background: `${colors.primary}70` }} />
        </div>
      </div>
    );
  }

  return (
    <div className="section-title" style={{ marginBottom, textAlign: "center" }}>
      <h2 style={{ fontFamily: `'${fonts.heading}', serif`, fontSize: "2.25rem", color: colors.text, marginBottom: "0.5rem", letterSpacing: "0.02em" }}>{title}</h2>
      <div style={{ width: 40, height: 3, background: `linear-gradient(90deg, transparent, ${colors.primary}, transparent)`, margin: "0 auto" }} />
    </div>
  );
}
