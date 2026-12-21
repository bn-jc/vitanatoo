"use client";
import React, { useId, useSyncExternalStore } from "react";
import { buildMonthGrid, countdownText, daysUntil, WEEKDAY_LABELS } from "@/lib/invite-calendar";
import type { InviteColors, InviteFonts } from "@/lib/invitations";
import { regalFrameGradient, regalHighlight } from "./RegalPortrait";

const noSubscribe = () => () => {};

/** What the birthday's template (or the owner's own choice) draws round the invitation, for the calendar to echo. */
export interface BirthdayCalendarLook {
  /** The "regal" layout (Princesa de Deus, Príncipe de Deus, Noite Lilás, Lilás Ouro Rosa): gold frame, crown, stars. */
  regal: boolean;
  /** Invitation.regalGoldFrame: the regal frame all in gold. */
  allGold: boolean;
  /** The invitation's decoration is balloons (Noite de Festa). */
  balloons: boolean;
  /** The invitation's special effect is confetti (Festa, Noite de Festa). */
  confetti: boolean;
}

interface BirthdayCalendarProps {
  date: string;
  c: InviteColors;
  f: InviteFonts;
  look: BirthdayCalendarLook;
}

// Confetti in the card's corners and edges (never over the days), as
// [left %, top %, shape, colour slot, rotation].
type Piece = [number, number, "dot" | "bar" | "squiggle", 0 | 1, number];
const CONFETTI: Piece[] = [
  [6, 4, "bar", 1, 30], [20, 2.5, "dot", 0, 0], [94, 4, "dot", 1, 0],
  [3, 40, "dot", 1, 0], [2.5, 58, "squiggle", 0, 80], [97, 46, "bar", 0, -35],
  [96, 66, "dot", 1, 0], [8, 98, "dot", 0, 0], [50, 98.5, "bar", 1, 60], [92, 97.5, "squiggle", 1, 0],
];

// Four-point stars round a regal card, as [left %, top %, size px, delay s].
const STARS: [number, number, number, number][] = [
  [8, 5, 12, 0], [92, 5, 12, 0.8], [3, 52, 9, 1.4], [97, 52, 9, 0.4], [10, 97.5, 10, 1.1], [90, 97.5, 10, 0.2],
];

const CSS = `
@keyframes vitana-cal-bob { 0%, 100% { transform: translateY(0) rotate(-4deg); } 50% { transform: translateY(-5px) rotate(4deg); } }
@keyframes vitana-cal-tilt { 0%, 100% { transform: translateX(-50%) rotate(-12deg); } 50% { transform: translateX(-50%) rotate(-3deg); } }
@keyframes vitana-cal-twinkle { 0%, 100% { opacity: .35; transform: scale(.7); } 50% { opacity: 1; transform: scale(1); } }
.vitana-cal-balloons { animation: vitana-cal-bob 3.2s ease-in-out infinite; transform-origin: 50% 100%; }
.vitana-cal-topper { animation: vitana-cal-tilt 2.4s ease-in-out infinite; transform-origin: 50% 100%; }
.vitana-cal-twinkle { animation: vitana-cal-twinkle 2s ease-in-out infinite; }
@media (prefers-reduced-motion: reduce) {
  .vitana-cal-balloons, .vitana-cal-topper, .vitana-cal-twinkle { animation: none !important; }
  .vitana-cal-topper { transform: translateX(-50%) rotate(-8deg); }
}`;

function ConfettiPiece({ piece, colours }: { piece: Piece; colours: string[] }) {
  const [left, top, shape, slot, rotate] = piece;
  const fill = colours[slot];
  const style: React.CSSProperties = { position: "absolute", left: `${left}%`, top: `${top}%`, transform: `translate(-50%, -50%) rotate(${rotate}deg)`, opacity: 0.5 };
  if (shape === "dot") return <span style={{ ...style, width: 7, height: 7, borderRadius: "50%", background: fill }} />;
  if (shape === "bar") return <span style={{ ...style, width: 12, height: 4, borderRadius: 2, background: fill }} />;
  return (
    <svg width="18" height="8" viewBox="0 0 18 8" style={style}>
      <path d="M1 4C3.5 0 5.5 0 7 4S10.5 8 13 4S16 0 17 4" fill="none" stroke={fill} strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

/** The four-point star of the regal layout (as RegalPortrait draws it). */
function Star({ size, colour, className, style }: { size: number; colour: string; className?: string; style?: React.CSSProperties }) {
  return (
    <svg className={className} aria-hidden="true" viewBox="0 0 24 24" width={size} height={size} style={{ display: "block", pointerEvents: "none", ...style }}>
      <path d="M12 0 C13 8 16 11 24 12 C16 13 13 16 12 24 C11 16 8 13 0 12 C8 11 11 8 12 0 Z" fill={colour} />
    </svg>
  );
}

function Balloons({ a, b }: { a: string; b: string }) {
  return (
    <svg className="vitana-cal-balloons" width="40" height="52" viewBox="0 0 46 58" aria-hidden="true" style={{ position: "absolute", right: "0.9rem", top: "0.8rem", pointerEvents: "none" }}>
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

/** What sits on the party day: a crown on a regal invitation, a party hat on the others. */
function DayTopper({ regal, c }: { regal: boolean; c: InviteColors }) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const style: React.CSSProperties = { position: "absolute", left: "50%", top: "-1.05rem", pointerEvents: "none", overflow: "visible" };
  if (regal) {
    const light = regalHighlight(c);
    return (
      <svg className="vitana-cal-topper" width="26" height="16" viewBox="0 0 120 72" aria-hidden="true" style={{ ...style, top: "-0.85rem", filter: `drop-shadow(0 2px 4px ${c.primary}66)` }}>
        <defs>
          <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={light} />
            <stop offset=".5" stopColor={c.primary} />
            <stop offset="1" stopColor={light} />
          </linearGradient>
        </defs>
        <path d="M10 58 L16 22 L38 42 L60 10 L82 42 L104 22 L110 58 Z" fill={`url(#${id}g)`} />
        <rect x="10" y="58" width="100" height="12" rx="3" fill={`url(#${id}g)`} />
        <circle cx="16" cy="19" r="7" fill={light} />
        <circle cx="60" cy="7" r="8" fill={light} />
        <circle cx="104" cy="19" r="7" fill={light} />
      </svg>
    );
  }
  return (
    <svg className="vitana-cal-topper" width="22" height="24" viewBox="0 0 20 22" aria-hidden="true" style={{ ...style, left: "62%" }}>
      <path d="M10 3L18 20H2Z" fill={c.secondary} />
      <circle cx="8" cy="11" r="1.3" fill={c.primary} />
      <circle cx="12" cy="15" r="1.3" fill={c.primary} />
      <circle cx="7" cy="17" r="1.1" fill={c.primary} />
      <rect x="1" y="18.5" width="18" height="3" rx="1.5" fill={c.primary} />
      <circle cx="10" cy="3" r="2.6" fill={c.primary} />
    </svg>
  );
}

/** Under the month: the regal layout's "— ✦ —", or the classic section title's short gradient bar. */
function Divider({ regal, c }: { regal: boolean; c: InviteColors }) {
  if (regal) {
    return (
      <div aria-hidden="true" style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "0.6rem" }}>
        <span style={{ width: 36, height: 1, background: `${c.primary}90` }} />
        <Star size={10} colour={c.primary} />
        <span style={{ width: 36, height: 1, background: `${c.primary}90` }} />
      </div>
    );
  }
  return <div aria-hidden="true" style={{ width: 40, height: 3, background: `linear-gradient(90deg, transparent, ${c.primary}, transparent)`, margin: "0 auto" }} />;
}

/**
 * The birthday's calendar (Invitation.dateStyle "calendar" on a birthday), in
 * the invitation's own style: a card like its other cards, the month in its
 * heading font, and the decoration its template has: a gold frame, stars and
 * a crown on a regal one; confetti, balloons and a party hat on a party one.
 * The day is circled and how many days are left is shown large. Decoration is
 * aria-hidden and stays still with reduced motion.
 */
export default function BirthdayCalendar({ date, c, f, look }: BirthdayCalendarProps) {
  const grid = buildMonthGrid(date);
  // The countdown depends on today's date, so it's only drawn in the browser
  // (the server's "today" may not be the guest's).
  const inBrowser = useSyncExternalStore(noSubscribe, () => true, () => false);
  const days = inBrowser ? daysUntil(date) : null;
  const countdown = countdownText(days, true);
  if (!grid) return null;

  const { regal } = look;
  const onPrimary = c.onPrimary ?? "white";

  const card = (
    <div
      style={{
        position: "relative",
        boxSizing: "border-box",
        background: c.card,
        border: regal ? `1px solid ${c.primary}55` : `1px solid ${c.primary}26`,
        borderRadius: regal ? "calc(2rem - 4px)" : "2rem",
        boxShadow: regal ? undefined : `0 18px 44px ${c.primary}1f`,
        padding: "1.5rem 1.25rem 1.25rem",
        display: "flex",
        flexDirection: "column",
        gap: "0.9rem",
        color: c.text,
        fontFamily: `'${f.body}', sans-serif`,
        overflow: "hidden",
      }}
    >
      {(look.confetti && !regal) && (
        <div aria-hidden="true" style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
          {CONFETTI.map((piece, i) => <ConfettiPiece key={i} piece={piece} colours={[c.primary, c.secondary]} />)}
        </div>
      )}
      {regal && (
        <div aria-hidden="true" style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
          {STARS.map(([left, top, size, delay], i) => (
            <Star key={i} size={size} colour={c.primary} className="vitana-cal-twinkle" style={{ position: "absolute", left: `${left}%`, top: `${top}%`, marginLeft: -size / 2, marginTop: -size / 2, animationDelay: `${delay}s` }} />
          ))}
        </div>
      )}
      {look.balloons && !regal && <Balloons a={c.primary} b={c.secondary} />}

      <div style={{ position: "relative", display: "flex", flexDirection: "column", alignItems: "center", gap: "0.45rem", textAlign: "center" }}>
        <span style={{ fontSize: "0.75rem", letterSpacing: "0.3em", fontWeight: 700, color: c.primary, textTransform: "uppercase", paddingLeft: "0.3em" }}>{grid.year}</span>
        <span style={{ fontFamily: `'${f.heading}', serif`, fontSize: "2.1rem", fontWeight: 700, lineHeight: 1.1, color: c.text, letterSpacing: "0.02em" }}>{grid.monthName}</span>
        <Divider regal={regal} c={c} />
      </div>

      <div role="table" aria-label={`${grid.monthName} de ${grid.year}`} style={{ position: "relative", display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", rowGap: "0.35rem", textAlign: "center", fontSize: "0.95rem", fontWeight: 600, color: c.text }}>
        <div role="row" style={{ display: "contents" }}>
          {WEEKDAY_LABELS.map((d) => (
            <span key={d} role="columnheader" style={{ fontSize: "0.68rem", fontWeight: 700, letterSpacing: "0.1em", color: c.primary }}>{d}</span>
          ))}
        </div>
        {grid.weeks.map((week, w) => (
          <div key={w} role="row" style={{ display: "contents" }}>
            {week.map((day, i) =>
              day === grid.day ? (
                <span key={i} role="cell" aria-current="date" style={{ position: "relative", display: "flex", alignItems: "center", justifyContent: "center", height: "2.2rem" }}>
                  <span style={{ position: "relative", width: "2.3rem", height: "2.3rem", borderRadius: "50%", background: c.primary, color: onPrimary, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: "1.1rem", fontFamily: `'${f.heading}', serif`, boxShadow: `0 0 0 4px ${c.primary}33` }}>
                    {day}
                    <DayTopper regal={regal} c={c} />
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
      <CountdownPanel days={days} text={countdown} c={c} f={f} onPrimary={onPrimary} look={look} />
    </div>
  );

  return (
    <div data-testid="calendar-date" style={{ width: "100%", maxWidth: 340, margin: "0 auto", boxSizing: "border-box", position: "relative" }}>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      {regal ? (
        // The arch's double gold frame, round the card.
        <div style={{ padding: 4, borderRadius: "2rem", background: regalFrameGradient(c, look.allGold), boxShadow: `0 24px 54px -22px ${c.primary}80, 0 0 0 1px ${c.primary}55` }}>
          {card}
        </div>
      ) : card}
    </div>
  );
}

/**
 * How many days are left, filled in the invitation's main colour (in gold
 * on a regal one, whatever its frame) with the number large in the heading font. Screen readers get
 * the plain sentence ("Faltam 12 dias para a celebração").
 */
function CountdownPanel({ days, text, c, f, onPrimary, look }: { days: number | null; text: string | null; c: InviteColors; f: InviteFonts; onPrimary: string; look: BirthdayCalendarLook }) {
  const show = text !== null && days !== null;
  return (
    <div style={{ position: "relative", minHeight: "7.4rem", display: "flex", alignItems: "stretch", justifyContent: "center" }}>
      {show && (
        <div
          data-testid="calendar-countdown"
          role="text"
          aria-label={text}
          style={{
            position: "relative",
            width: "100%",
            borderRadius: "1.5rem",
            background: look.regal ? regalFrameGradient(c, true) : c.primary,
            color: onPrimary,
            boxShadow: `0 10px 26px ${c.primary}40`,
            padding: "0.9rem 1rem",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: "0.3rem",
            textAlign: "center",
          }}
        >
          {days === 0 ? (
            <span aria-hidden="true" style={{ fontFamily: `'${f.heading}', serif`, fontSize: "2.1rem", fontWeight: 800, lineHeight: 1.1 }}>{text}</span>
          ) : (
            <>
              <span aria-hidden="true" style={{ fontSize: "0.72rem", fontWeight: 700, letterSpacing: "0.25em", textTransform: "uppercase", paddingLeft: "0.25em" }}>{days === 1 ? "Falta" : "Faltam"}</span>
              <span aria-hidden="true" style={{ fontFamily: `'${f.heading}', serif`, fontSize: "3rem", fontWeight: 800, lineHeight: 1 }}>
                {days} <span style={{ fontSize: "1.4rem" }}>{days === 1 ? "dia" : "dias"}</span>
              </span>
              <span aria-hidden="true" style={{ fontSize: "0.95rem", fontWeight: 600, letterSpacing: "0.02em" }}>para a celebração</span>
            </>
          )}
        </div>
      )}
    </div>
  );
}
