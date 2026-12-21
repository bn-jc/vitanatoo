"use client";
import React, { useSyncExternalStore } from "react";
import { buildMonthGrid, countdownText, daysUntil, WEEKDAY_LABELS } from "@/lib/invite-calendar";
import type { InviteColors, InviteFonts } from "@/lib/invitations";

const noSubscribe = () => () => {};

interface CalendarDateProps {
  date: string;
  c: InviteColors;
  f: InviteFonts;
  /** A birthday counts down to "a celebração", not "o «sim»". */
  birthday?: boolean;
}

/**
 * The event's month as a little calendar with the day circled by hand, and
 * how many days are left (Invitation.dateStyle "calendar"). Falls back to
 * nothing for a missing date — the caller shows the plain date line then.
 */
export default function CalendarDate({ date, c, f, birthday = false }: CalendarDateProps) {
  const grid = buildMonthGrid(date);
  // The countdown depends on today's date, so it's only drawn in the browser
  // (the server's "today" may not be the guest's).
  const inBrowser = useSyncExternalStore(noSubscribe, () => true, () => false);
  const days = inBrowser ? daysUntil(date) : null;
  const countdown = countdownText(days, birthday);
  if (!grid) return null;
  const onPrimary = c.onPrimary ?? "white";

  return (
    <div
      data-testid="calendar-date"
      style={{
        width: "100%",
        maxWidth: 340,
        margin: "0 auto",
        boxSizing: "border-box",
        background: c.card,
        border: birthday ? `2px solid ${c.primary}` : `1px solid ${c.primary}30`,
        borderRadius: "1.25rem",
        // A birthday's calendar is the date at a glance, so it stands out more.
        boxShadow: birthday ? `0 12px 32px ${c.primary}33` : undefined,
        padding: birthday ? "1.2rem 1.1rem 1.1rem" : "1.1rem 1.1rem 1rem",
        display: "flex",
        flexDirection: "column",
        gap: "0.75rem",
        color: c.text,
      }}
    >
      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: "0.5rem" }}>
        <span style={{ fontFamily: birthday ? "'Alex Brush', 'Great Vibes', cursive" : "'Great Vibes', cursive", fontSize: birthday ? "2.5rem" : "2rem", lineHeight: 1, color: birthday ? c.primary : c.text }}>{grid.monthName}</span>
        <span style={{ fontSize: birthday ? "0.95rem" : "0.8rem", letterSpacing: "0.25em", fontWeight: birthday ? 800 : 700, color: c.primary }}>{grid.year}</span>
      </div>
      <div role="table" aria-label={`${grid.monthName} de ${grid.year}`} style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", rowGap: "0.3rem", textAlign: "center", fontSize: birthday ? "0.95rem" : "0.8rem", fontWeight: birthday ? 600 : undefined, color: birthday ? c.text : c.muted }}>
        <div role="row" style={{ display: "contents" }}>
          {WEEKDAY_LABELS.map((d) => (
            <span key={d} role="columnheader" style={{ fontSize: birthday ? "0.7rem" : "0.6rem", fontWeight: 700, letterSpacing: "0.08em", color: c.primary }}>{d}</span>
          ))}
        </div>
        {grid.weeks.map((week, w) => (
          <div key={w} role="row" style={{ display: "contents" }}>
            {week.map((day, i) =>
              day === grid.day && birthday ? (
                <span key={i} role="cell" aria-current="date" style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "2.1rem" }}>
                  <span style={{ width: "2.3rem", height: "2.3rem", borderRadius: "50%", background: c.primary, color: onPrimary, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: "1.1rem", fontFamily: `'${f.heading}', serif`, boxShadow: `0 0 0 4px ${c.primary}33` }}>
                    {day}
                  </span>
                </span>
              ) : day === grid.day ? (
                <span key={i} role="cell" aria-current="date" style={{ position: "relative", lineHeight: "1.9rem", fontWeight: 800, color: c.primary, fontFamily: `'${f.heading}', serif` }}>
                  {day}
                  <svg width="40" height="36" viewBox="0 0 40 36" aria-hidden="true" style={{ position: "absolute", left: "50%", top: "50%", transform: "translate(-50%, -50%)", pointerEvents: "none" }}>
                    <path d="M6 20C4 9 18 3 28 6C37 9 37 23 28 29C19 34 6 31 5 21C4 15 9 10 15 8" fill="none" stroke={c.primary} strokeWidth="1.6" strokeLinecap="round" />
                  </svg>
                </span>
              ) : (
                <span key={i} role="cell" style={{ lineHeight: birthday ? "2.1rem" : "1.9rem" }}>{day ?? ""}</span>
              )
            )}
          </div>
        ))}
      </div>
      {/* Its room is kept while the browser works out today's date, so the page doesn't jump. */}
      {birthday ? (
        <BirthdayCountdown days={days} text={countdown} c={c} f={f} onPrimary={onPrimary} />
      ) : (
      <div style={{ paddingTop: "0.6rem", borderTop: `1px dashed ${c.primary}30`, textAlign: "center", fontFamily: birthday ? "'Alex Brush', 'Great Vibes', cursive" : "'Caveat', cursive", fontSize: "1.35rem", minHeight: "2.4rem", color: c.primary }}>
        {countdown}
      </div>
      )}
    </div>
  );
}

/**
 * A birthday's countdown as a filled band with the number of days large, so
 * "Faltam 12 dias para a celebração" reads at a glance. Screen readers get
 * the plain sentence.
 */
function BirthdayCountdown({ days, text, c, f, onPrimary }: { days: number | null; text: string | null; c: InviteColors; f: InviteFonts; onPrimary: string }) {
  const show = text !== null && days !== null;
  return (
    <div
      data-testid="calendar-countdown"
      aria-label={text ?? undefined}
      style={{
        minHeight: "7.4rem",
        borderRadius: "0.9rem",
        background: show ? c.primary : "transparent",
        color: onPrimary,
        boxShadow: show ? `0 8px 22px ${c.primary}40` : undefined,
        padding: "0.85rem 0.9rem",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: "0.3rem",
        textAlign: "center",
      }}
    >
      {show && (days === 0 ? (
        <span aria-hidden="true" style={{ fontFamily: `'${f.heading}', serif`, fontSize: "1.9rem", fontWeight: 800, lineHeight: 1 }}>{text}</span>
      ) : (
        <>
          <span aria-hidden="true" style={{ fontSize: "0.75rem", fontWeight: 700, letterSpacing: "0.22em", textTransform: "uppercase" }}>{days === 1 ? "Falta" : "Faltam"}</span>
          <span aria-hidden="true" style={{ fontFamily: `'${f.heading}', serif`, fontSize: "3rem", fontWeight: 800, lineHeight: 1 }}>
            {days} <span style={{ fontSize: "1.4rem" }}>{days === 1 ? "dia" : "dias"}</span>
          </span>
          <span aria-hidden="true" style={{ fontSize: "0.95rem", fontWeight: 600, letterSpacing: "0.03em" }}>para a celebração</span>
        </>
      ))}
    </div>
  );
}
