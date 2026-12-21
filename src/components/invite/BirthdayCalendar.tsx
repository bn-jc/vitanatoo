"use client";
import React, { useSyncExternalStore } from "react";
import { buildMonthGrid, countdownText, daysUntil, WEEKDAY_LABELS } from "@/lib/invite-calendar";
import type { InviteColors, InviteFonts } from "@/lib/invitations";

const noSubscribe = () => () => {};

interface BirthdayCalendarProps {
  date: string;
  c: InviteColors;
  f: InviteFonts;
}

// Confetti scattered round the card's edges (never over the days), as
// [left %, top %, shape, colour slot, rotation].
type Piece = [number, number, "dot" | "bar" | "squiggle" | "tri", 0 | 1 | 2, number];
const CONFETTI: Piece[] = [
  [3, 4, "bar", 1, 30], [46, 2, "dot", 0, 0], [62, 2.5, "squiggle", 1, -10],
  [97, 22, "tri", 1, 20], [95, 48, "dot", 2, 0], [2, 38, "dot", 1, 0],
  [1, 56, "squiggle", 0, 80], [94, 62, "bar", 0, -35], [4, 74, "tri", 0, -15],
  [92, 77, "dot", 1, 0], [30, 97, "bar", 1, 60], [70, 96, "squiggle", 2, 0],
  [50, 98, "dot", 0, 0], [12, 96, "dot", 2, 0],
];

const CSS = `
@keyframes vitana-cal-bob { 0%, 100% { transform: translateY(0) rotate(-4deg); } 50% { transform: translateY(-5px) rotate(4deg); } }
@keyframes vitana-cal-hat { 0%, 100% { transform: translateX(-50%) rotate(-14deg); } 50% { transform: translateX(-50%) rotate(-4deg); } }
@keyframes vitana-cal-twinkle { 0%, 100% { opacity: .35; transform: scale(.7); } 50% { opacity: 1; transform: scale(1); } }
.vitana-cal-balloons { animation: vitana-cal-bob 3.2s ease-in-out infinite; transform-origin: 50% 100%; }
.vitana-cal-hat { animation: vitana-cal-hat 2.4s ease-in-out infinite; transform-origin: 50% 100%; }
.vitana-cal-twinkle { animation: vitana-cal-twinkle 1.8s ease-in-out infinite; }
@media (prefers-reduced-motion: reduce) {
  .vitana-cal-balloons, .vitana-cal-hat, .vitana-cal-twinkle { animation: none !important; }
  .vitana-cal-hat { transform: translateX(-50%) rotate(-10deg); }
}`;

function ConfettiPiece({ piece, colours }: { piece: Piece; colours: string[] }) {
  const [left, top, shape, slot, rotate] = piece;
  const fill = colours[slot];
  const style: React.CSSProperties = { position: "absolute", left: `${left}%`, top: `${top}%`, transform: `translate(-50%, -50%) rotate(${rotate}deg)`, opacity: 0.55 };
  if (shape === "dot") return <span style={{ ...style, width: 7, height: 7, borderRadius: "50%", background: fill }} />;
  if (shape === "bar") return <span style={{ ...style, width: 12, height: 4, borderRadius: 2, background: fill }} />;
  if (shape === "tri") {
    return (
      <svg width="11" height="10" viewBox="0 0 11 10" style={style}>
        <path d="M5.5 0L11 10H0Z" fill={fill} />
      </svg>
    );
  }
  return (
    <svg width="18" height="8" viewBox="0 0 18 8" style={style}>
      <path d="M1 4C3.5 0 5.5 0 7 4S10.5 8 13 4S16 0 17 4" fill="none" stroke={fill} strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function Balloons({ a, b }: { a: string; b: string }) {
  return (
    <svg className="vitana-cal-balloons" width="46" height="58" viewBox="0 0 46 58" aria-hidden="true" style={{ flexShrink: 0 }}>
      <path d="M15 30C15 40 21 44 23 57M31 27C31 38 25 44 23 57" fill="none" stroke={a} strokeOpacity=".6" strokeWidth="1" />
      <ellipse cx="15" cy="16" rx="11" ry="13" fill={a} />
      <path d="M13 29L15 32L17 29Z" fill={a} />
      <ellipse cx="11" cy="11" rx="3" ry="4.5" fill="white" opacity=".35" />
      <ellipse cx="32" cy="14" rx="10" ry="12" fill={b} />
      <path d="M30 26L32 29L34 26Z" fill={b} />
      <ellipse cx="28.5" cy="9.5" rx="2.6" ry="4" fill="white" opacity=".35" />
    </svg>
  );
}

function PartyHat({ hat, trim }: { hat: string; trim: string }) {
  return (
    <svg className="vitana-cal-hat" width="24" height="26" viewBox="0 0 20 22" aria-hidden="true" style={{ position: "absolute", left: "60%", top: "-1.2rem", pointerEvents: "none" }}>
      <path d="M10 3L18 20H2Z" fill={hat} />
      <circle cx="8" cy="11" r="1.3" fill={trim} />
      <circle cx="12" cy="15" r="1.3" fill={trim} />
      <circle cx="7" cy="17" r="1.1" fill={trim} />
      <rect x="1" y="18.5" width="18" height="3" rx="1.5" fill={trim} />
      <circle cx="10" cy="3" r="2.6" fill={trim} />
    </svg>
  );
}

function Sparkle({ colour, style }: { colour: string; style: React.CSSProperties }) {
  return (
    <svg className="vitana-cal-twinkle" width="10" height="10" viewBox="0 0 10 10" aria-hidden="true" style={{ position: "absolute", pointerEvents: "none", ...style }}>
      <path d="M5 0L6 4L10 5L6 6L5 10L4 6L0 5L4 4Z" fill={colour} />
    </svg>
  );
}

/**
 * The birthday's calendar (Invitation.dateStyle "calendar" on a birthday):
 * the party's month with confetti round it, balloons by the month's name,
 * a party hat on the day, and how many days are left on a ticket. All the
 * decoration is aria-hidden and stays still with reduced motion.
 */
export default function BirthdayCalendar({ date, c, f }: BirthdayCalendarProps) {
  const grid = buildMonthGrid(date);
  // The countdown depends on today's date, so it's only drawn in the browser
  // (the server's "today" may not be the guest's).
  const inBrowser = useSyncExternalStore(noSubscribe, () => true, () => false);
  const days = inBrowser ? daysUntil(date) : null;
  const countdown = countdownText(days, true);
  if (!grid) return null;

  const onPrimary = c.onPrimary ?? "white";
  const confettiColours = [c.primary, c.secondary, c.accent ?? c.secondary];

  return (
    <div
      data-testid="calendar-date"
      style={{
        position: "relative",
        width: "100%",
        maxWidth: 340,
        margin: "0 auto",
        boxSizing: "border-box",
        background: c.card,
        border: `2px solid ${c.primary}`,
        borderRadius: "1.5rem",
        boxShadow: `0 12px 32px ${c.primary}33`,
        padding: "1rem 1.1rem 1.2rem",
        display: "flex",
        flexDirection: "column",
        gap: "0.8rem",
        color: c.text,
        overflow: "hidden",
      }}
    >
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <div aria-hidden="true" style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
        {CONFETTI.map((piece, i) => <ConfettiPiece key={i} piece={piece} colours={confettiColours} />)}
      </div>

      <div style={{ position: "relative", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.5rem" }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: "0.35rem", textAlign: "left" }}>
          <span style={{ fontFamily: "'Alex Brush', 'Great Vibes', cursive", fontSize: "2.5rem", lineHeight: 1, color: c.primary }}>{grid.monthName}</span>
          <span style={{ fontSize: "0.75rem", letterSpacing: "0.25em", fontWeight: 800, color: c.text, background: `${c.secondary}33`, border: `1.5px solid ${c.secondary}`, borderRadius: 999, padding: "0.15rem 0.55rem 0.15rem 0.75rem" }}>{grid.year}</span>
        </div>
        <Balloons a={c.primary} b={c.secondary} />
      </div>

      <div role="table" aria-label={`${grid.monthName} de ${grid.year}`} style={{ position: "relative", display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", rowGap: "0.35rem", textAlign: "center", fontSize: "0.95rem", fontWeight: 600, color: c.text }}>
        <div role="row" style={{ display: "contents" }}>
          {WEEKDAY_LABELS.map((d) => (
            <span key={d} role="columnheader" style={{ fontSize: "0.7rem", fontWeight: 800, letterSpacing: "0.08em", color: c.primary }}>{d}</span>
          ))}
        </div>
        {grid.weeks.map((week, w) => (
          <div key={w} role="row" style={{ display: "contents" }}>
            {week.map((day, i) =>
              day === grid.day ? (
                <span key={i} role="cell" aria-current="date" style={{ position: "relative", display: "flex", alignItems: "center", justifyContent: "center", height: "2.2rem" }}>
                  <span style={{ position: "relative", width: "2.3rem", height: "2.3rem", borderRadius: "50%", background: c.primary, color: onPrimary, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: "1.1rem", fontFamily: `'${f.heading}', serif`, boxShadow: `0 0 0 4px ${c.secondary}55` }}>
                    {day}
                    <PartyHat hat={c.secondary} trim={c.primary} />
                    <Sparkle colour={c.secondary} style={{ left: "-0.55rem", top: "0.1rem" }} />
                    <Sparkle colour={c.primary} style={{ right: "-0.6rem", bottom: "-0.1rem", animationDelay: "0.9s" }} />
                  </span>
                </span>
              ) : (
                <span key={i} role="cell" style={{ lineHeight: "2.2rem" }}>{day ?? ""}</span>
              )
            )}
          </div>
        ))}
      </div>

      {/* Its room is kept while the browser works out today's date, so the page doesn't jump. */}
      <CountdownTicket days={days} text={countdown} c={c} f={f} onPrimary={onPrimary} />
    </div>
  );
}

/**
 * How many days are left as a slightly tilted party ticket, the number large.
 * Screen readers get the plain sentence ("Faltam 12 dias para a celebração").
 */
function CountdownTicket({ days, text, c, f, onPrimary }: { days: number | null; text: string | null; c: InviteColors; f: InviteFonts; onPrimary: string }) {
  const show = text !== null && days !== null;
  const notch: React.CSSProperties = { position: "absolute", top: "50%", width: 18, height: 18, borderRadius: "50%", background: c.card, transform: "translateY(-50%)" };
  return (
    <div style={{ position: "relative", minHeight: "7.6rem", display: "flex", alignItems: "center", justifyContent: "center", padding: "0.2rem 0.3rem" }}>
      {show && (
        <div
          data-testid="calendar-countdown"
          role="text"
          aria-label={text}
          style={{
            position: "relative",
            width: "100%",
            transform: "rotate(-2deg)",
            borderRadius: "0.9rem",
            background: c.primary,
            color: onPrimary,
            boxShadow: `0 8px 22px ${c.primary}40`,
            padding: "0.85rem 1.4rem",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "0.3rem",
            textAlign: "center",
            overflow: "hidden",
          }}
        >
          <span aria-hidden="true" style={{ position: "absolute", inset: 6, border: `1.5px dashed ${onPrimary}`, opacity: 0.4, borderRadius: "0.6rem", pointerEvents: "none" }} />
          <span aria-hidden="true" style={{ ...notch, left: -9 }} />
          <span aria-hidden="true" style={{ ...notch, right: -9 }} />
          <Sparkle colour={c.secondary} style={{ left: "16%", top: "22%" }} />
          <Sparkle colour={onPrimary} style={{ right: "15%", top: "30%", animationDelay: "0.6s" }} />
          <Sparkle colour={c.secondary} style={{ left: "10%", bottom: "16%", animationDelay: "1.2s" }} />
          {days === 0 ? (
            <span aria-hidden="true" style={{ fontFamily: `'${f.heading}', serif`, fontSize: "2rem", fontWeight: 800, lineHeight: 1.1, padding: "1rem 0" }}>{text}</span>
          ) : (
            <>
              <span aria-hidden="true" style={{ fontSize: "0.75rem", fontWeight: 700, letterSpacing: "0.22em", textTransform: "uppercase" }}>{days === 1 ? "Falta" : "Faltam"}</span>
              <span aria-hidden="true" style={{ fontFamily: `'${f.heading}', serif`, fontSize: "3rem", fontWeight: 800, lineHeight: 1 }}>
                {days} <span style={{ fontSize: "1.4rem" }}>{days === 1 ? "dia" : "dias"}</span>
              </span>
              <svg aria-hidden="true" width="70" height="8" viewBox="0 0 70 8">
                <path d="M1 4C6 0 10 0 14 4S22 8 27 4S36 0 41 4S49 8 54 4S63 0 69 4" fill="none" stroke={c.secondary} strokeWidth="2.2" strokeLinecap="round" />
              </svg>
              <span aria-hidden="true" style={{ fontSize: "0.95rem", fontWeight: 600, letterSpacing: "0.03em" }}>para a celebração</span>
            </>
          )}
        </div>
      )}
    </div>
  );
}
