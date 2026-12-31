"use client";
import React, { useSyncExternalStore } from "react";
import { buildMonthGrid, countdownText, daysUntil, WEEKDAY_LABELS } from "@/lib/invite-calendar";
import type { InviteColors, InviteFonts } from "@/lib/invitations";
import { useInviteLayout } from "./InviteLayoutContext";
import { onShirt, shirtColour } from "./pitch/football";
import { isWorld } from "@/lib/layouts";
import { boldColour } from "./bold";
import { iceColour } from "./candles/cake";
import { dayMark } from "./DayMark";
import { boxColour } from "./toybox/doll";
import BirthdayCalendar, { type BirthdayCalendarLook } from "./BirthdayCalendar";

/** The day itself is never smaller than the days around it, whatever its layout's title face. */
const DAY_FACE: Record<string, (f: InviteFonts) => React.CSSProperties> = {
  thread: () => ({ fontSize: "1.1rem", fontVariantNumeric: "lining-nums" }),
  panels: () => ({ fontSize: "1rem", letterSpacing: "-0.03em" }),
  pitch: (f) => ({ fontFamily: `'${f.body}', sans-serif`, fontSize: "1.1rem", fontWeight: 900, letterSpacing: "-0.02em" }),
};

const noSubscribe = () => () => {};

interface CalendarDateProps {
  date: string;
  c: InviteColors;
  f: InviteFonts;
  /** A birthday gets its own, party-style calendar (BirthdayCalendar). */
  birthday?: boolean;
  /** For a birthday: what its template draws, for the calendar to match. */
  look?: BirthdayCalendarLook;
  /** For a birthday: the birthday person's name, said on the day itself. */
  honoree?: string;
}

const PLAIN_BIRTHDAY: BirthdayCalendarLook = { regal: false, allGold: false, confetti: false };

/**
 * The event's month as a little calendar with the day circled by hand, and
 * how many days are left (Invitation.dateStyle "calendar"). Falls back to
 * nothing for a missing date — the caller shows the plain date line then.
 */
export default function CalendarDate({ date, c, f, birthday = false, look = PLAIN_BIRTHDAY, honoree }: CalendarDateProps) {
  const layout = useInviteLayout();
  if (birthday && !isWorld(layout)) return <BirthdayCalendar date={date} c={c} f={f} look={look} honoree={honoree} />;
  return <WeddingCalendar date={date} c={c} f={f} birthday={birthday} />;
}

function WeddingCalendar({ date, c, f, birthday }: Pick<CalendarDateProps, "date" | "c" | "f" | "birthday">) {
  // These layouts keep to their own two typefaces, with no handwriting.
  const layout = useInviteLayout();
  const plain = layout === "thread" || isWorld(layout);
  // On these it's as wide as the page's other blocks, with bigger letters.
  const wide = plain;
  const band = layout === "candles" ? iceColour(c) : layout === "pitch" ? shirtColour(c) : layout === "toybox" ? boxColour(c) : layout === "trail" || layout === "cloth" || layout === "vinyl" ? boldColour(c) : null;
  const own = dayMark(layout, c);
  const grid = buildMonthGrid(date);
  // The countdown depends on today's date, so it's only drawn in the browser
  // (the server's "today" may not be the guest's).
  const inBrowser = useSyncExternalStore(noSubscribe, () => true, () => false);
  const countdown = inBrowser ? countdownText(daysUntil(date), birthday) : null;
  if (!grid) return null;

  return (
    <div
      data-testid="calendar-date"
      style={{
        width: "100%",
        maxWidth: wide ? 640 : 340,
        margin: "0 auto",
        boxSizing: "border-box",
        background: c.card,
        border: `1px solid ${c.primary}30`,
        borderRadius: "1.25rem",
        padding: "1.1rem 1.1rem 1rem",
        display: "flex",
        flexDirection: "column",
        gap: "0.75rem",
        color: c.text,
      }}
    >
      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: "0.5rem", ...(band ? { margin: "-1.1rem -1.1rem 0", padding: "0.7rem 1.1rem 0.6rem", background: band } : {}) }}>
        <span style={plain ? { fontFamily: `'${f.heading}', serif`, fontSize: "1.6rem", fontWeight: 600, lineHeight: 1.1, letterSpacing: "-0.015em", color: band ? onShirt(band) : c.text, ...(!band ? {} : layout === "candles" ? { fontSize: "1.8rem", fontWeight: 800 } : layout === "pitch" ? { fontSize: "2.1rem", fontWeight: 900, textTransform: "uppercase" as const } : { fontSize: layout === "trail" ? "1.35rem" : "1.8rem", fontWeight: 400 }) } : { fontFamily: "'Great Vibes', cursive", fontSize: "2rem", lineHeight: 1, color: c.text }}>{grid.monthName}</span>
        <span style={plain ? { fontSize: "1rem", fontWeight: 600, color: band ? onShirt(band) : c.primary } : { fontSize: "0.8rem", letterSpacing: "0.25em", fontWeight: 700, color: c.primary }}>{grid.year}</span>
      </div>
      <div role="table" aria-label={`${grid.monthName} de ${grid.year}`} style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", rowGap: "0.3rem", textAlign: "center", fontSize: wide ? "0.95rem" : "0.8rem", color: c.muted }}>
        <div role="row" style={{ display: "contents" }}>
          {WEEKDAY_LABELS.map((d) => (
            <span key={d} role="columnheader" style={{ fontSize: wide ? "0.75rem" : "0.6rem", fontWeight: 700, letterSpacing: wide ? "0.02em" : "0.08em", color: c.primary }}>{d}</span>
          ))}
        </div>
        {grid.weeks.map((week, w) => (
          <div key={w} role="row" style={{ display: "contents" }}>
            {week.map((day, i) =>
              day === grid.day ? (
                <span key={i} role="cell" aria-current="date" style={{ position: "relative", lineHeight: "1.9rem", fontWeight: 800, color: c.primary, fontFamily: `'${f.heading}', serif`, ...(own ? { color: own.ink, fontWeight: own.heavy ? 800 : 400, ...(DAY_FACE[layout ?? ""]?.(f) ?? {}) } : {}) }}>
                  {own && (
                    <svg data-testid="day-mark" width="52" height="52" viewBox="-26 -26 52 52" aria-hidden="true" style={{ position: "absolute", left: "50%", top: "50%", transform: "translate(-50%, -50%)", overflow: "visible", pointerEvents: "none" }}>{own.mark}</svg>
                  )}
                  {own ? <span style={{ position: "relative" }}>{day}</span> : day}
                  {!own && <svg width="40" height="36" viewBox="0 0 40 36" aria-hidden="true" style={{ position: "absolute", left: "50%", top: "50%", transform: "translate(-50%, -50%)", pointerEvents: "none" }}>
                    <path d="M6 20C4 9 18 3 28 6C37 9 37 23 28 29C19 34 6 31 5 21C4 15 9 10 15 8" fill="none" stroke={c.primary} strokeWidth="1.6" strokeLinecap="round" />
                  </svg>}
                </span>
              ) : (
                <span key={i} role="cell" style={{ lineHeight: "1.9rem" }}>{day ?? ""}</span>
              )
            )}
          </div>
        ))}
      </div>
      {/* Its room is kept while the browser works out today's date, so the page doesn't jump. */}
      <div style={{ paddingTop: "0.6rem", borderTop: `1px dashed ${c.primary}30`, textAlign: "center", ...(plain ? { fontSize: "1.05rem", fontWeight: 600 } : { fontFamily: "'Caveat', cursive", fontSize: "1.35rem" }), minHeight: "2.4rem", color: c.primary }}>
        {countdown}
      </div>
    </div>
  );
}
