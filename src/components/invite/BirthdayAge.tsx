"use client";
import React from "react";
import { type InviteColors, type InviteFonts } from "@/lib/invitations";
import { isHonoreeAge } from "@/lib/invitation-types";

/** True when the invitation's background is dark: the gold then needs no shadow to stand out. */
function isDarkBg(c: InviteColors): boolean {
  const m = /^#?([0-9a-f]{6})$/i.exec((c.bg || "").trim());
  if (!m) return false;
  const n = parseInt(m[1], 16);
  const lum = (0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255;
  return lum < 0.5;
}

/**
 * Polished gold, the same on every template: bright where light catches it,
 * deep amber in the folds. On a light page the deep stops are darker, so the
 * number still reads against cream or white.
 */
function goldGradient(dark: boolean): string {
  return dark
    ? "linear-gradient(100deg, #B8862B 0%, #F7E7A1 22%, #D4A537 40%, #FFF6CC 52%, #C9952E 66%, #F3D77A 82%, #A8781F 100%)"
    : "linear-gradient(100deg, #8A5A12 0%, #D9A93C 22%, #A8741A 40%, #F2CF6B 52%, #9C6A15 66%, #CF9A2E 82%, #7A4E0E 100%)";
}

const CSS = `
.bday-age-gold { background-size: 220% 100%; animation: bday-age-shine 6s ease-in-out infinite; }
@keyframes bday-age-shine { 0%, 100% { background-position: 0% 50%; } 50% { background-position: 100% 50%; } }
@keyframes bday-age-twinkle { 0%, 100% { opacity: .2; transform: scale(.6) rotate(0deg); } 50% { opacity: 1; transform: scale(1) rotate(45deg); } }
.bday-age-spark { animation: bday-age-twinkle 2.8s ease-in-out infinite; }
@media (prefers-reduced-motion: reduce) { .bday-age-gold, .bday-age-spark { animation: none !important; } .bday-age-spark { opacity: .8; } }
@supports not ((-webkit-background-clip: text) or (background-clip: text)) { .bday-age-gold { -webkit-text-fill-color: currentColor !important; } }
`;

function Spark({ size, style, delay, fill }: { size: number; style: React.CSSProperties; delay: string; fill: string }) {
  return (
    <svg className="bday-age-spark" aria-hidden="true" viewBox="0 0 24 24" width={size} height={size} style={{ position: "absolute", animationDelay: delay, ...style }}>
      <path d="M12 0 C13 8 16 11 24 12 C16 13 13 16 12 24 C11 16 8 13 0 12 C8 11 11 8 12 0 Z" fill={fill} />
    </svg>
  );
}

/**
 * "Faz 1 ano", drawn as the birthday's centrepiece: a small spaced "FAZ"
 * between gold rules, the number large in polished, slowly shining gold, and
 * "ano"/"anos" in script beneath. Screen readers hear the plain sentence.
 */
export default function BirthdayAge({ age, f, c }: { age?: number | null; f: InviteFonts; c: InviteColors }) {
  if (!isHonoreeAge(age)) return null;
  const dark = isDarkBg(c);
  const gold = c.ageGold ?? goldGradient(dark);
  const unit = age === 1 ? "ano" : "anos";
  const goldText: React.CSSProperties = {
    color: dark ? "#E9C766" : "#A8741A",
    backgroundImage: gold,
    WebkitBackgroundClip: "text",
    backgroundClip: "text",
    WebkitTextFillColor: "transparent",
  };
  const rule = (dir: "right" | "left") => (
    <span style={{ width: "clamp(28px, 11vw, 60px)", height: 1, background: `linear-gradient(to ${dir}, transparent, ${dark ? "#E9C766" : "#B8862B"})` }} />
  );
  return (
    <div style={{ position: "relative", display: "flex", flexDirection: "column", alignItems: "center", lineHeight: 1, marginTop: "0.4rem" }}>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <span style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap" }}>
        Faz {age} {unit}
      </span>
      <div aria-hidden="true" style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
        <span style={{ display: "inline-flex", alignItems: "center", gap: "0.8rem" }}>
          {rule("right")}
          <span className="bday-age-gold" style={{ ...goldText, fontFamily: `'${f.heading}', serif`, fontSize: "clamp(0.85rem, 3.6vw, 1.05rem)", fontWeight: 600, letterSpacing: "0.5em", paddingLeft: "0.5em", textTransform: "uppercase" }}>
            Faz
          </span>
          {rule("left")}
        </span>
        <span style={{ position: "relative", display: "inline-block", padding: "0 0.35em" }}>
          <span
            className="bday-age-gold"
            style={{
              ...goldText,
              display: "block",
              fontFamily: `'Playfair Display', '${f.heading}', serif`,
              fontStyle: "italic",
              fontWeight: 700,
              fontSize: age >= 100 ? "clamp(4.2rem, 22vw, 7rem)" : "clamp(5.5rem, 30vw, 9rem)",
              lineHeight: 1.05,
              padding: "0.05em 0.12em 0",
              filter: dark
                ? "drop-shadow(0 0 18px rgba(244, 215, 116, 0.35))"
                : "drop-shadow(0 2px 1px rgba(255, 255, 255, 0.7)) drop-shadow(0 6px 14px rgba(138, 90, 18, 0.28))",
            }}
          >
            {age}
          </span>
          <Spark size={18} delay="0s" fill={dark ? "#F4D774" : "#C99A35"} style={{ top: "8%", right: "-2%" }} />
          <Spark size={11} delay="1.1s" fill={dark ? "#F4D774" : "#C99A35"} style={{ top: "36%", left: "-4%" }} />
          <Spark size={9} delay="1.9s" fill={dark ? "#F4D774" : "#C99A35"} style={{ bottom: "12%", right: "4%" }} />
        </span>
        <span
          className="bday-age-gold"
          style={{ ...goldText, fontFamily: `'Great Vibes', 'Alex Brush', cursive`, fontSize: "clamp(2.2rem, 10vw, 3.2rem)", lineHeight: 1.2, marginTop: "-0.35em", padding: "0 0.3em 0.1em" }}
        >
          {unit}
        </span>
      </div>
    </div>
  );
}
