import React from 'react';
import { type InviteColors, type InviteFonts } from "@/lib/invitations";
import { TiedThread } from "./thread/thread";
import { Sprinkles } from "./candles/cake";
import { useInviteLayout } from "./InviteLayoutContext";

interface SectionTitleProps {
  title: string;
  colors: InviteColors;
  fonts: InviteFonts;
  compact?: boolean;
  /** The answer's title in the thread layout: loose until the guest confirms, then tied. */
  tied?: boolean;
}

/** The layouts whose titles are only their own face, large, by how wide that face is. */
const TITLE_SIZES: Record<string, { title: string; long: string; answer: string }> = {
  toybox: { title: "clamp(2.3rem, 10.4vw, 3.6rem)", long: "clamp(1.9rem, 8.2vw, 2.9rem)", answer: "clamp(2.1rem, 9.4vw, 3rem)" },
  trail: { title: "clamp(1.7rem, 7.8vw, 2.8rem)", long: "clamp(1.4rem, 6.3vw, 2.2rem)", answer: "clamp(1.55rem, 7vw, 2.3rem)" },
  cloth: { title: "clamp(2.3rem, 10.4vw, 3.6rem)", long: "clamp(1.9rem, 8.2vw, 2.9rem)", answer: "clamp(2.2rem, 10vw, 3.2rem)" },
  vinyl: { title: "clamp(2.2rem, 9.8vw, 3.4rem)", long: "clamp(1.8rem, 7.8vw, 2.7rem)", answer: "clamp(2.1rem, 9.2vw, 3rem)" },
};

export default function SectionTitle({ title, colors, fonts, compact, tied }: SectionTitleProps) {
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

  if (layout === "thread") {
    return (
      <div className="section-title" style={{ marginBottom: compact ? "1.5rem" : "2.75rem", textAlign: "center", width: "100%" }}>
        <h2 style={{ margin: 0, fontFamily: `'${fonts.heading}', serif`, fontSize: compact ? "clamp(1.7rem, 7.4vw, 2.2rem)" : "clamp(2.1rem, 9.4vw, 3.2rem)", fontWeight: 600, lineHeight: 1.1, letterSpacing: "-0.015em", textWrap: "balance", color: colors.text, overflowWrap: "break-word" }}>{title}</h2>
        {/* The heart is kept for where something is tied: the names, and the guest's own yes. */}
        {tied !== undefined && <TiedThread color={colors.primary} style={{ width: 150, margin: "0.6rem auto 0" }} strokeWidth={4.5} ends tying={tied} />}
      </div>
    );
  }

  if (layout === "candles") {
    return (
      <div className="section-title" style={{ marginBottom: compact ? "1.5rem" : "2.5rem", textAlign: "center", width: "100%" }}>
        <h2 style={{ margin: 0, fontFamily: `'${fonts.heading}', sans-serif`, fontSize: compact ? "clamp(1.6rem, 7vw, 2.1rem)" : "clamp(2rem, 9vw, 3.1rem)", fontWeight: 800, lineHeight: 1.05, letterSpacing: "-0.03em", textWrap: "balance", color: colors.text, overflowWrap: "break-word" }}>{title}</h2>
        <Sprinkles c={colors} />
      </div>
    );
  }

  if (layout === "panels") {
    return (
      <div className="section-title" style={{ marginBottom: compact ? "1.5rem" : "2.25rem", textAlign: "center", width: "100%" }}>
        <h2 style={{ margin: 0, fontFamily: `'${fonts.heading}', sans-serif`, fontWeight: 400, lineHeight: 1.15, letterSpacing: "-0.02em", textWrap: "balance", overflowWrap: "break-word", ...(compact
          ? { fontSize: "clamp(1.55rem, 7vw, 2.2rem)", color: colors.text }
          // A caption box, cut like the frames.
          : { display: "inline-block", maxWidth: "100%", boxSizing: "border-box", padding: "0.7rem 1.9rem 0.8rem", fontSize: "clamp(1.5rem, 6.6vw, 2.5rem)", background: colors.text, color: colors.bg, clipPath: "polygon(1.1rem 0, 100% 0, calc(100% - 1.1rem) 100%, 0 100%)" }) }}>{title}</h2>
      </div>
    );
  }

  const sizes = TITLE_SIZES[layout ?? ""];
  if (sizes) {
    return (
      <div className="section-title" style={{ marginBottom: compact ? "1.25rem" : "2rem", textAlign: "center", width: "100%" }}>
        <h2 style={{ margin: 0, fontFamily: `'${fonts.heading}', serif`, fontSize: compact ? sizes.answer : title.length > 24 ? sizes.long : sizes.title, fontWeight: 400, lineHeight: 1.1, textWrap: "balance", color: colors.primary, overflowWrap: "break-word" }}>{title}</h2>
      </div>
    );
  }

  if (layout === "pitch") {
    return (
      <div className="section-title" style={{ marginBottom: compact ? "1.25rem" : "2rem", textAlign: "center", width: "100%" }}>
        <h2 style={{ margin: 0, fontFamily: `'${fonts.heading}', sans-serif`, fontSize: compact ? "clamp(2.7rem, 12.5vw, 3.9rem)" : title.length > 20 ? "clamp(2.3rem, 10vw, 3.4rem)" : "clamp(3.2rem, 15vw, 5.25rem)", fontWeight: 900, lineHeight: 0.92, letterSpacing: "-0.01em", textTransform: "uppercase", textWrap: "balance", color: colors.text, overflowWrap: "break-word" }}>{title}</h2>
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
