"use client";
import React, { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { buildMonthGrid, countdownText, daysUntil, WEEKDAY_LABELS } from "@/lib/invite-calendar";
import type { InviteColors, InviteFonts } from "@/lib/invitations";
import { regalFrameGradient, regalHighlight } from "./RegalPortrait";
import { contrastRatio, readableOn } from "./calendar-contrast";
import { FOUR_POINT_STAR_PATH } from "./four-point-star";

const noSubscribe = () => () => {};
const subscribeReducedMotion = (onChange: () => void) => {
  if (typeof window === "undefined" || !window.matchMedia) return () => {};
  const mql = window.matchMedia("(prefers-reduced-motion: reduce)");
  mql.addEventListener("change", onChange);
  return () => mql.removeEventListener("change", onChange);
};
const getReducedMotion = () => typeof window !== "undefined" && !!window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** What the birthday's template (or the owner's own choice) draws round the invitation, for the calendar to echo. */
export interface BirthdayCalendarLook {
  /** The "regal" layout (Princesa de Deus, Príncipe de Deus, Noite Lilás, Lilás Ouro Rosa): gold frame, crown, stars. */
  regal: boolean;
  /** Invitation.regalGoldFrame: the regal frame all in gold. */
  allGold: boolean;
  /** The invitation's special effect is confetti (Festa, Noite de Festa). */
  confetti: boolean;
}

interface BirthdayCalendarProps {
  date: string;
  c: InviteColors;
  f: InviteFonts;
  look: BirthdayCalendarLook;
  /** The birthday person's name, for the day itself ("Parabéns, Ayla!"). */
  honoree?: string;
}

const WEEKDAYS_LONG = ["domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"];

/** "sábado, 9 de janeiro de 2027, às 15:00", for screen readers: the grid alone never says the weekday. */
function spokenDate(dateStr: string, monthName: string): string | null {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return null;
  const day = `${WEEKDAYS_LONG[d.getDay()]}, ${d.getDate()} de ${monthName.toLowerCase()} de ${d.getFullYear()}`;
  const hasTime = d.getHours() !== 0 || d.getMinutes() !== 0;
  return hasTime ? `${day}, às ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}` : day;
}

const visuallyHidden: React.CSSProperties = {
  position: "absolute", width: 1, height: 1, padding: 0, margin: -1, overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap", border: 0,
};

// Confetti along the card's sides (never over the days), as
// [left %, top %, shape, colour slot, rotation].
type Piece = [number, number, "dot" | "bar" | "squiggle", 0 | 1, number];
const CONFETTI: Piece[] = [
  [3.5, 22, "bar", 1, 60], [96.5, 20, "dot", 0, 0], [3, 34, "dot", 1, 0], [2.6, 50, "squiggle", 0, 80], [97, 40, "bar", 0, -35], [96.5, 58, "dot", 1, 0],
];

// Four-point stars round a regal card's heading, as [left %, top %, size px].
const STARS: [number, number, number][] = [[9, 5, 12], [91, 5, 12], [3.5, 45, 9], [96.5, 45, 9]];

// A small pop when the count lands, as [x px, y px, rotation, delay ms].
const POP: [number, number, number, number][] = [
  [-80, -60, 200, 0], [-45, -85, -150, 30], [0, -95, 120, 10], [45, -85, -200, 40], [80, -60, 160, 20],
  [-100, -25, -90, 50], [100, -25, 240, 60], [-25, -70, 300, 70], [25, -70, -260, 80],
];

// The one celebration on the day itself: pieces thrown out of the countdown, as [x px, y px, rotation, delay ms].
const BURST: [number, number, number, number][] = [
  [-130, -90, 220, 0], [-100, -150, -160, 40], [-50, -175, 120, 20], [10, -190, -200, 60], [65, -170, 180, 10],
  [115, -130, -140, 50], [140, -70, 260, 30], [-145, -30, -90, 70], [-75, -95, 300, 90], [85, -100, -240, 80],
  [30, -140, 150, 110], [-25, -120, -300, 120], [-110, -55, 200, 140], [120, -40, -180, 150], [-60, -200, 90, 160],
  [50, -210, -120, 170], [-150, -120, 240, 100], [150, -150, -260, 130],
];

const CSS = `
@keyframes vitana-cal-burst {
  0% { opacity: 0; transform: translate(-50%, -50%) scale(.4); }
  8% { opacity: 1; }
  70% { opacity: 1; }
  100% { opacity: 0; transform: translate(calc(-50% + var(--dx)), calc(-50% + var(--dy) + 90px)) rotate(var(--r)) scale(1); }
}
.vitana-cal-burst { animation: vitana-cal-burst 2.2s cubic-bezier(.16, 1, .3, 1) both; }
@media (prefers-reduced-motion: reduce) { .vitana-cal-burst { display: none; } }`;

/** True once `ref`'s element has come into view (and stays true). */
function useSeenOnce(ref: React.RefObject<HTMLElement | null>, enabled: boolean): boolean {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!enabled || seen || !el) return;
    // Without an observer nothing counts or celebrates: the number simply shows.
    if (typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { setSeen(true); io.disconnect(); }
    }, { threshold: 0.6 });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, enabled, seen]);
  return seen;
}

/**
 * The number of days, counting up from 0 the first time the countdown comes
 * into view (exponential ease-out, about a second). It shows the real number
 * whenever the count can't run: reduced motion, no observer, already counted.
 */
function useCountUp(target: number, run: boolean, reducedMotion: boolean): [number, boolean] {
  const [shown, setShown] = useState<number | null>(null);
  useEffect(() => {
    if (!run || reducedMotion || target <= 1) return;
    const start = performance.now();
    const duration = Math.min(1400, 700 + target * 4);
    let frame = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
      setShown(Math.round(target * eased));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [run, reducedMotion, target]);
  const counts = run && !reducedMotion && target > 1;
  return [shown ?? target, run && (!counts || shown === target)];
}

function ConfettiPiece({ piece, colours }: { piece: Piece; colours: string[] }) {
  const [left, top, shape, slot, rotate] = piece;
  const fill = colours[slot];
  const style: React.CSSProperties = { position: "absolute", left: `${left}%`, top: `${top}%`, transform: `translate(-50%, -50%) rotate(${rotate}deg)`, opacity: 0.85 };
  if (shape === "dot") return <span style={{ ...style, width: 7, height: 7, borderRadius: "50%", background: fill }} />;
  if (shape === "bar") return <span style={{ ...style, width: 13, height: 4, borderRadius: 2, background: fill }} />;
  return (
    <svg width="18" height="8" viewBox="0 0 18 8" style={style}>
      <path d="M1 4C3.5 0 5.5 0 7 4S10.5 8 13 4S16 0 17 4" fill="none" stroke={fill} strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

/** The four-point star of the regal layout (as RegalPortrait draws it). */
function Star({ size, colour, style }: { size: number; colour: string; style?: React.CSSProperties }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width={size} height={size} style={{ display: "block", pointerEvents: "none", ...style }}>
      <path d={FOUR_POINT_STAR_PATH} fill={colour} />
    </svg>
  );
}

/**
 * What sits on the party day: a small crown on a regal invitation, a striped
 * birthday candle, lit, on the others. Both stay inside the gap to the row
 * above, so they never touch its numbers.
 */
function DayTopper({ regal, c, fill }: { regal: boolean; c: InviteColors; fill: string }) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  if (regal) {
    const light = regalHighlight(c);
    return (
      <svg width="20" height="12" viewBox="0 0 120 72" aria-hidden="true" style={{ position: "absolute", left: "50%", top: -9, transform: "translateX(-50%)", pointerEvents: "none", overflow: "visible", filter: "drop-shadow(0 1px 1.5px rgba(0,0,0,.25))" }}>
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
    <svg width="10" height="16" viewBox="0 0 10 16" aria-hidden="true" style={{ position: "absolute", left: "50%", top: -14, transform: "translateX(-50%)", pointerEvents: "none", overflow: "visible" }}>
      <path d="M5 0.5C7 3 8 4.6 8 6.1A3 3 0 0 1 2 6.1C2 4.6 3 3 5 0.5Z" fill="#FFB238" />
      <path d="M5 3.2C6 4.6 6.4 5.4 6.4 6.2A1.4 1.4 0 0 1 3.6 6.2C3.6 5.4 4 4.6 5 3.2Z" fill="#FFF3C4" />
      <rect x="3.2" y="9" width="3.6" height="7" rx="1" fill={c.secondary} />
      <path d="M3.2 11L6.8 9.6M3.2 13.6L6.8 12.2" stroke={fill} strokeWidth="1.1" />
    </svg>
  );
}

/** Party bunting strung across the top of the card, its flags in the invitation's colours. */
function Bunting({ colours }: { colours: string[] }) {
  const flags = 11;
  // Rounded: the last digits of a sine can differ between the server and the browser.
  const sag = (x: number) => Math.round((5 + 9 * Math.sin((Math.PI * x) / 300)) * 100) / 100;
  return (
    <svg aria-hidden="true" viewBox="0 0 300 34" preserveAspectRatio="none" style={{ position: "absolute", left: 0, top: 0, width: "100%", height: 34, pointerEvents: "none" }}>
      <path d={`M0 ${sag(0)} Q150 ${sag(150) * 2 - 5} 300 ${sag(300)}`} fill="none" stroke={colours[0]} strokeOpacity=".55" strokeWidth="1" vectorEffect="non-scaling-stroke" />
      {Array.from({ length: flags }, (_, i) => {
        const x = 14 + (i * 272) / (flags - 1);
        const y = sag(x);
        return <path key={i} d={`M${x - 9} ${y} L${x + 9} ${y} L${x} ${y + 16} Z`} fill={colours[i % colours.length]} />;
      })}
    </svg>
  );
}

/** The countdown's scalloped top edge, like icing on a cake, in its fill. */
function Icing({ fill }: { fill: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 300 10" preserveAspectRatio="none" style={{ position: "absolute", left: 0, top: -9, width: "100%", height: 10, pointerEvents: "none" }}>
      <path d={`M0 10 ${Array.from({ length: 15 }, (_, i) => `Q${i * 20 + 10} -2 ${i * 20 + 20} 10`).join(" ")} Z`} fill={fill} />
    </svg>
  );
}

/** Under the month: the regal layout's "— ✦ —", or the classic section title's short gradient bar. */
function Divider({ regal, accent }: { regal: boolean; accent: string }) {
  if (regal) {
    return (
      <div aria-hidden="true" style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "0.6rem" }}>
        <span style={{ width: 36, height: 1, background: `${accent}90` }} />
        <Star size={10} colour={accent} />
        <span style={{ width: 36, height: 1, background: `${accent}90` }} />
      </div>
    );
  }
  return <div aria-hidden="true" style={{ width: 40, height: 3, background: `linear-gradient(90deg, transparent, ${accent}, transparent)`, margin: "0 auto" }} />;
}

/**
 * The birthday's calendar (Invitation.dateStyle "calendar" on a birthday), in
 * the invitation's own style: a card like its other cards, the month in its
 * heading font, and the decoration its template has (a gold frame, stars and
 * a crown on a regal one; bunting, confetti and a lit candle on a party one). Its base
 * is the countdown, filled in the main colour, which counts up once when it
 * comes into view, pops when it lands and throws confetti on the day itself.
 * Nothing loops.
 */
export default function BirthdayCalendar({ date, c, f, look, honoree }: BirthdayCalendarProps) {
  const grid = buildMonthGrid(date);
  // The countdown depends on today's date, so it's only drawn in the browser
  // (the server's "today" may not be the guest's).
  const inBrowser = useSyncExternalStore(noSubscribe, () => true, () => false);
  const reducedMotion = useSyncExternalStore(subscribeReducedMotion, getReducedMotion, () => false);
  const days = inBrowser ? daysUntil(date) : null;
  if (!grid) return null;

  const { regal } = look;
  const text = c.onPrimary ?? "#FFFFFF";
  // The countdown's fill: on a regal invitation a gold sheen made only of its
  // highlight and gold (the frame's darker band would sit under the words),
  // on a party one the main colour, darkened or lightened wherever the text
  // on it would read under 4.5:1 (Noite de Festa in daylight).
  const solid = readableOn(c.primary, text, 4.5);
  const light = regalHighlight(c);
  const sheen = regal && contrastRatio(text, light) >= 4.5 && contrastRatio(text, c.primary) >= 4.5
    ? `linear-gradient(145deg, ${light}, ${c.primary} 55%, ${light})`
    : solid;
  // The year, weekdays and divider in the main colour, unless it's too light on the card.
  const accent = readableOn(c.primary, c.card, 4.5);
  const spoken = spokenDate(date, grid.monthName);

  const card = (
    <div
      style={{
        position: "relative",
        boxSizing: "border-box",
        background: c.card,
        border: regal ? `1px solid ${c.primary}55` : `1px solid ${c.primary}26`,
        borderRadius: regal ? "calc(2rem - 4px)" : "2rem",
        boxShadow: regal ? undefined : "0 18px 40px -12px rgba(0, 0, 0, 0.18)",
        display: "flex",
        flexDirection: "column",
        color: c.text,
        fontFamily: `'${f.body}', sans-serif`,
        overflow: "hidden",
      }}
    >
      {look.confetti && !regal && (
        <div aria-hidden="true" style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
          {CONFETTI.map((piece, i) => <ConfettiPiece key={i} piece={piece} colours={[c.primary, c.secondary]} />)}
        </div>
      )}
      {!regal && <Bunting colours={[c.primary, c.secondary]} />}
      {regal && (
        <div aria-hidden="true" style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
          {STARS.map(([left, top, size], i) => (
            <Star key={i} size={size} colour={c.primary} style={{ position: "absolute", left: `${left}%`, top: `${top}%`, marginLeft: -size / 2, marginTop: -size / 2, opacity: 0.85 }} />
          ))}
        </div>
      )}

      <div style={{ position: "relative", padding: regal ? "1.5rem 1.25rem 1.1rem" : "2.1rem 1.25rem 1.2rem", display: "flex", flexDirection: "column", gap: "0.95rem" }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "0.5rem", textAlign: "center" }}>
          <p style={{ margin: 0, fontFamily: `'${f.heading}', serif`, fontSize: "2.1rem", fontWeight: 700, lineHeight: 1.1, color: c.text, letterSpacing: "0.01em" }}>
            {grid.monthName} <span style={{ fontWeight: 400, color: accent, fontVariantNumeric: "lining-nums" }}>{grid.year}</span>
          </p>
          <Divider regal={regal} accent={accent} />
          {spoken && <p style={visuallyHidden}>{spoken}</p>}
        </div>

        <div role="table" aria-label={`${grid.monthName} de ${grid.year}`} style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", rowGap: "0.5rem", textAlign: "center", fontSize: "0.95rem", fontWeight: 600, color: c.text, fontVariantNumeric: "lining-nums tabular-nums" }}>
          <div role="row" style={{ display: "contents" }}>
            {WEEKDAY_LABELS.map((d) => (
              <span key={d} role="columnheader" style={{ fontSize: "0.75rem", fontWeight: 700, letterSpacing: "0.08em", color: accent }}>{d}</span>
            ))}
          </div>
          {grid.weeks.map((week, w) => (
            <div key={w} role="row" style={{ display: "contents" }}>
              {week.map((day, i) =>
                day === grid.day ? (
                  <span key={i} role="cell" style={{ position: "relative", display: "flex", alignItems: "center", justifyContent: "center", height: "2.2rem" }}>
                    <span style={{ position: "relative", width: "2.25rem", height: "2.25rem", borderRadius: "50%", background: solid, color: text, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: "1.05rem", boxShadow: `0 0 0 4px ${c.primary}33` }}>
                      {day}
                      <span style={visuallyHidden}>, dia da festa</span>
                      <DayTopper regal={regal} c={c} fill={solid} />
                    </span>
                  </span>
                ) : (
                  <span key={i} role="cell" style={{ lineHeight: "2.2rem" }}>{day ?? ""}</span>
                )
              )}
            </div>
          ))}
        </div>
      </div>

      <CountdownBase days={days} fill={sheen} text={text} f={f} look={look} c={c} honoree={honoree} monthName={grid.monthName} day={grid.day} reducedMotion={reducedMotion} />
    </div>
  );

  return (
    <div data-testid="calendar-date" style={{ width: "100%", maxWidth: 340, margin: "0 auto", boxSizing: "border-box", position: "relative" }}>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      {regal ? (
        // The arch's double gold frame, round the card.
        <div style={{ padding: 4, borderRadius: "2rem", background: regalFrameGradient(c, look.allGold), boxShadow: "0 22px 44px -20px rgba(0, 0, 0, 0.45)" }}>
          {card}
        </div>
      ) : card}
    </div>
  );
}

/**
 * The card's base: how many days are left, filled in the invitation's main
 * colour, the number large in the heading font. Before the browser knows
 * today's date it keeps its height empty; on the day it says so and
 * celebrates once; after the day it says when the celebration was. Screen
 * readers get one plain sentence, not the counting number.
 */
function CountdownBase({ days, fill, text, f, look, c, honoree, monthName, day, reducedMotion }: {
  days: number | null; fill: string; text: string; f: InviteFonts; look: BirthdayCalendarLook; c: InviteColors;
  honoree?: string; monthName: string; day: number; reducedMotion: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useSeenOnce(ref, days !== null && days >= 0);
  const [shown, landed] = useCountUp(Math.max(days ?? 0, 0), seen, reducedMotion);
  const past = days !== null && days < 0;
  const name = honoree?.trim();
  const sentence = days === null ? ""
    : past ? `A celebração foi a ${day} de ${monthName.toLowerCase()}.`
    : days === 0 ? (name ? `É hoje! Parabéns, ${name}!` : "É hoje!")
    : (countdownText(days, true) ?? "");

  return (
    <div
      ref={ref}
      data-testid="calendar-countdown"
      style={{
        position: "relative",
        minHeight: "8.5rem",
        boxSizing: "border-box",
        background: days === null ? "transparent" : past ? "transparent" : fill,
        borderTop: past ? `1px solid ${c.primary}33` : undefined,
        color: past ? c.muted : text,
        padding: "1rem 1.25rem",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: "0.3rem",
        textAlign: "center",
      }}
    >
      {days !== null && (
        <p style={{ margin: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: "0.3rem" }}>
          <span style={visuallyHidden}>{sentence}</span>
          {past ? (
            <span aria-hidden="true" style={{ fontSize: "1rem", fontWeight: 600 }}>{sentence}</span>
          ) : days === 0 ? (
            <>
              <span aria-hidden="true" style={{ fontFamily: `'${f.heading}', serif`, fontSize: "2.4rem", fontWeight: 800, lineHeight: 1.05 }}>É hoje!</span>
              {name && <span aria-hidden="true" style={{ fontSize: "1rem", fontWeight: 600 }}>Parabéns, {name}!</span>}
            </>
          ) : (
            <>
              <span aria-hidden="true" style={{ fontSize: "0.75rem", fontWeight: 700, letterSpacing: "0.22em", textTransform: "uppercase", paddingLeft: "0.22em" }}>{days === 1 ? "Falta" : "Faltam"}</span>
              <span aria-hidden="true" style={{ fontFamily: `'${f.heading}', serif`, fontSize: "3rem", fontWeight: 800, lineHeight: 1, fontVariantNumeric: "lining-nums tabular-nums" }}>
                {shown} <span style={{ fontSize: "1.4rem" }}>{days === 1 ? "dia" : "dias"}</span>
              </span>
              <span aria-hidden="true" style={{ fontSize: "0.95rem", fontWeight: 600, letterSpacing: "0.02em" }}>para a celebração</span>
            </>
          )}
        </p>
      )}
      {!past && days !== null && !look.regal && <Icing fill={fill} />}
      {!past && days !== null && !look.regal && <Sprinkles c={c} />}
      {days === 0 && seen && !reducedMotion && <DayBurst c={c} regal={look.regal} pieces={BURST} />}
      {days !== null && days > 0 && landed && !reducedMotion && <DayBurst c={c} regal={look.regal} pieces={POP} />}
    </div>
  );
}

// Sprinkles at the ends of the countdown band, clear of its words, as [left %, top %, rotation, colour slot].
const SPRINKLES: [number, number, number, 0 | 1][] = [
  [5, 22, 30, 0], [9, 50, -40, 1], [4.5, 76, 70, 1], [12, 84, 10, 0], [95, 24, -30, 1], [91, 48, 50, 0], [95.5, 74, -60, 0], [88, 86, 20, 1],
];

function Sprinkles({ c }: { c: InviteColors }) {
  const colours = [c.secondary, c.card];
  return (
    <div aria-hidden="true" style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      {SPRINKLES.map(([left, top, r, slot], i) => (
        <span key={i} style={{ position: "absolute", left: `${left}%`, top: `${top}%`, width: 11, height: 4, borderRadius: 2, background: colours[slot], opacity: 0.9, transform: `translate(-50%, -50%) rotate(${r}deg)` }} />
      ))}
    </div>
  );
}

/**
 * Confetti (stars on a regal invitation) thrown out of the countdown, once:
 * a small pop when the count lands, a big throw on the day itself.
 */
function DayBurst({ c, regal, pieces }: { c: InviteColors; regal: boolean; pieces: [number, number, number, number][] }) {
  const colours = [c.secondary, regalHighlight(c), c.primary, c.secondary];
  return (
    <div aria-hidden="true" style={{ position: "absolute", left: "50%", top: "50%", width: 0, height: 0, pointerEvents: "none" }}>
      {pieces.map(([dx, dy, r, delay], i) => {
        const style = { position: "absolute", left: 0, top: 0, animationDelay: `${delay}ms`, "--dx": `${dx}px`, "--dy": `${dy}px`, "--r": `${r}deg` } as React.CSSProperties;
        return regal ? (
          <span key={i} className="vitana-cal-burst" style={style}><Star size={12 + (i % 3) * 4} colour={colours[i % colours.length]} /></span>
        ) : (
          <span key={i} className="vitana-cal-burst" style={{ ...style, width: i % 2 ? 9 : 15, height: i % 2 ? 9 : 5, borderRadius: i % 2 ? "50%" : 2, background: colours[i % colours.length] }} />
        );
      })}
    </div>
  );
}
