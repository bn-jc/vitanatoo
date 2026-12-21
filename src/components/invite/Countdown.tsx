"use client";
import React, { useCallback, useEffect, useRef, useState } from "react";

import { type InviteColors, type InviteFonts } from "@/lib/invitations";
import { FOUR_POINT_STAR_PATH } from "./four-point-star";

interface CountdownProps {
  date: string;
  colors: InviteColors;
  fonts: InviteFonts;
  /** The template's tick effect (Template.styles.countdownTick). Unset = the plain flip. */
  tick?: "sparkles";
}

type Unit = "days" | "hours" | "mins" | "secs";

/** What one number shows as it ticks: a twinkle in place, or a spray when a bigger unit rolls over. */
type Sparkle = { id: number; kind: "twinkle" | "spray" };

/** How many seconds twinkle each time the countdown comes into view; after that only rollovers sparkle. */
export const SECONDS_THAT_TWINKLE = 10;

// The spray on a minute, hour or day rollover, from the top of the digits, as
// [x px, y px, size px, delay ms]: only upwards and sideways, never down onto
// the label, and short enough to stay inside the countdown's own row.
const SPRAY: [number, number, number, number][] = [
  [-30, -26, 12, 0], [28, -30, 11, 30], [-4, -36, 9, 60], [40, -12, 8, 20],
  [-42, -10, 9, 50], [16, -38, 7, 80], [-20, -34, 7, 70], [46, -24, 7, 40],
];

/**
 * The sparkle over one number, mounted for one tick and removed once it has
 * played. A twinkle is the template's own (its portrait's): one or two stars
 * blooming in place at the digits' shoulder. A spray throws the stars and
 * specks out of the top of the digits.
 */
function TickSparkle({ unit, sparkle, colours, onDone }: { unit: Unit; sparkle: Sparkle; colours: string[]; onDone: (unit: Unit, id: number) => void }) {
  // Removed once it has played (the longest piece ends by about 0.93s).
  useEffect(() => {
    const t = setTimeout(() => onDone(unit, sparkle.id), 1000);
    return () => clearTimeout(t);
  }, [onDone, unit, sparkle.id]);

  if (sparkle.kind === "twinkle") {
    // One star on a shoulder of the digits, alternating sides, and every third
    // tick a second, smaller one lower on the other side.
    const side = sparkle.id % 2 ? "right" : "left";
    const other = side === "right" ? "left" : "right";
    const stars: { side: "left" | "right"; top: number; size: number; delay: number }[] = [{ side, top: -2, size: 12, delay: 0 }];
    if (sparkle.id % 3 === 0) stars.push({ side: other, top: 14, size: 8, delay: 120 });
    return (
      <span aria-hidden="true" data-testid="countdown-sparkles" className="vitana-countdown-sparkles">
        {stars.map((star, i) => (
          <svg
            key={i}
            className="vitana-countdown-twinkle"
            viewBox="0 0 24 24"
            width={star.size}
            height={star.size}
            style={{ top: star.top, [star.side]: -star.size - 2, animationDelay: `${star.delay}ms` }}
          >
            <path d={FOUR_POINT_STAR_PATH} fill={colours[(sparkle.id + i) % 2]} />
          </svg>
        ))}
      </span>
    );
  }

  return (
    <span aria-hidden="true" data-testid="countdown-sparkles" className="vitana-countdown-sparkles vitana-countdown-spray">
      {SPRAY.map(([dx, dy, size, delay], i) => {
        const style = { animationDelay: `${delay}ms`, "--dx": `${dx}px`, "--dy": `${dy}px`, "--r": `${i % 2 ? 90 : -90}deg` } as React.CSSProperties;
        const colour = colours[(i + sparkle.id) % colours.length];
        return i % 3 === 2 ? (
          <span key={i} className="vitana-countdown-spray-piece" style={{ ...style, width: size * 0.55, height: size * 0.55, borderRadius: "50%", background: colour }} />
        ) : (
          <svg key={i} className="vitana-countdown-spray-piece" viewBox="0 0 24 24" width={size + 4} height={size + 4} style={style}>
            <path d={FOUR_POINT_STAR_PATH} fill={colour} />
          </svg>
        );
      })}
    </span>
  );
}

/** Under reduced motion, the template's star rests by the seconds instead (as its portrait's do). */
function RestingStar({ colour }: { colour: string }) {
  return (
    <svg aria-hidden="true" className="vitana-countdown-rest" viewBox="0 0 24 24" width={10} height={10}>
      <path d={FOUR_POINT_STAR_PATH} fill={colour} />
    </svg>
  );
}

export default function Countdown({ date, colors, fonts, tick }: CountdownProps) {
  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, mins: 0, secs: 0 });
  const [sparkles, setSparkles] = useState<Partial<Record<Unit, Sparkle>>>({});
  const gridRef = useRef<HTMLDivElement>(null);
  // Whether the countdown is on screen, and how many more seconds may twinkle
  // before only rollovers sparkle (refilled each time it comes into view).
  const inView = useRef(false);
  const twinklesLeft = useRef(0);

  useEffect(() => {
    if (!tick) return;
    const el = gridRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver((entries) => {
      const visible = entries.some((e) => e.isIntersecting);
      if (visible && !inView.current) twinklesLeft.current = SECONDS_THAT_TWINKLE;
      inView.current = visible;
    }, { threshold: 0.5 });
    io.observe(el);
    return () => io.disconnect();
  }, [tick]);

  useEffect(() => {
    const target = new Date(date).getTime();
    let last: Record<Unit, number> | null = null;
    let id = 0;
    const update = () => {
      const diff = target - Date.now();
      if (!(diff > 0)) return;
      const next: Record<Unit, number> = {
        days: Math.floor(diff / (1000 * 60 * 60 * 24)),
        hours: Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
        mins: Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60)),
        secs: Math.floor((diff % (1000 * 60)) / 1000)
      };
      const prev = last;
      last = next;
      setTimeLeft(next);
      if (!tick || !prev) return;
      // Nothing sparkles off screen, in a hidden tab, or while the guest is
      // filling in the RSVP form just below.
      const busy = typeof document !== "undefined" && (document.hidden || !!document.activeElement?.closest?.(".rsvp-card"));
      if (!inView.current || busy) return;
      const fresh: Partial<Record<Unit, Sparkle>> = {};
      for (const u of ["days", "hours", "mins"] as Unit[]) {
        if (next[u] !== prev[u]) fresh[u] = { id: ++id, kind: "spray" };
      }
      if (next.secs !== prev.secs && twinklesLeft.current > 0) {
        twinklesLeft.current -= 1;
        fresh.secs = { id: ++id, kind: "twinkle" };
      }
      if (Object.keys(fresh).length) setSparkles((s) => ({ ...s, ...fresh }));
    };
    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [date, tick]);

  const sparkleColours = [colors.primary, colors.secondary, colors.muted];
  const clearSparkle = useCallback((unit: Unit, id: number) => {
    setSparkles((s) => (s[unit]?.id === id ? { ...s, [unit]: undefined } : s));
  }, []);

  return (
    <div
      ref={gridRef}
      className="countdown-grid"
      style={{ "--countdown-primary": colors.primary } as React.CSSProperties}
    >
      {[
        { label: "Dias", unit: "days" as Unit, val: timeLeft.days },
        { label: "Horas", unit: "hours" as Unit, val: timeLeft.hours },
        { label: "Minutos", unit: "mins" as Unit, val: timeLeft.mins },
        { label: "Segundos", unit: "secs" as Unit, val: timeLeft.secs },
      ].map((item) => {
        const sparkle = sparkles[item.unit];
        return (
          <div key={item.label} className="countdown-item">
            {/* The digits' own box, so a sparkle sits on them and never on the label. */}
            <span style={tick ? { position: "relative", display: "inline-block" } : { display: "inline-block" }}>
              {/* key={item.val} causes React to re-mount → re-triggers the flip animation */}
              <div
                key={item.val}
                className="countdown-val"
                style={{ color: colors.primary, fontFamily: `'${fonts.heading}', serif` }}
              >
                {String(item.val).padStart(2, "0")}
              </div>
              {tick === "sparkles" && sparkle && (
                <TickSparkle
                  key={sparkle.id}
                  unit={item.unit}
                  sparkle={sparkle}
                  colours={sparkleColours}
                  onDone={clearSparkle}
                />
              )}
              {tick === "sparkles" && item.unit === "secs" && <RestingStar colour={colors.secondary} />}
            </span>
            <div
              style={{
                fontSize: "0.75rem",
                fontWeight: 700,
                textTransform: "uppercase",
                color: colors.muted,
                letterSpacing: "0.1em",
              }}
            >
              {item.label}
            </div>
          </div>
        );
      })}
    </div>
  );
}
