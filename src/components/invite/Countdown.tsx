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

/**
 * What one number throws as it ticks: a little pop of stars every second, a
 * bigger spray when a minute, hour or day rolls over, and a burst all round
 * when the guest taps it.
 */
type SparkleKind = "pop" | "spray" | "burst";
type Sparkle = { id: number; kind: SparkleKind };

// Each kind's pieces, from the top of the digits, as [x px, y px, size px, delay ms].
// The pop and the spray only go up and sideways, so they never land on the
// labels; the pop stays short, since the seconds can wrap under another row.
const PIECES: Record<SparkleKind, [number, number, number, number][]> = {
  pop: [[-26, -14, 11, 0], [24, -18, 10, 30], [-2, -20, 8, 60], [36, -4, 7, 20], [-36, -2, 7, 50], [12, -20, 6, 70]],
  spray: [
    [-30, -26, 12, 0], [28, -30, 11, 30], [-4, -36, 9, 60], [40, -12, 8, 20],
    [-42, -10, 9, 50], [16, -38, 7, 80], [-20, -34, 7, 70], [46, -24, 7, 40],
  ],
  burst: [
    [-46, -30, 14, 0], [44, -34, 13, 20], [0, -48, 12, 40], [56, 4, 10, 10], [-58, 0, 10, 30], [-22, -46, 9, 60],
    [24, -46, 9, 50], [-40, 26, 8, 70], [40, 28, 8, 80], [70, -18, 7, 30], [-70, -16, 7, 40], [0, 36, 7, 90],
  ],
};

/**
 * The sparkle over one number, mounted for one tick (or tap) and removed once
 * it has played: the template's four-point stars, and a few specks, thrown
 * out of the digits in its rose gold, lilac and deep rose.
 */
function TickSparkle({ unit, sparkle, colours, onDone }: { unit: Unit; sparkle: Sparkle; colours: string[]; onDone: (unit: Unit, id: number) => void }) {
  // Removed once it has played (the longest piece ends by about 0.95s).
  useEffect(() => {
    const t = setTimeout(() => onDone(unit, sparkle.id), 1000);
    return () => clearTimeout(t);
  }, [onDone, unit, sparkle.id]);

  // Mirror every other pop, so the seconds don't throw the same shape twice running.
  const flip = sparkle.kind === "pop" && sparkle.id % 2 ? -1 : 1;
  return (
    <span aria-hidden="true" data-testid="countdown-sparkles" data-kind={sparkle.kind} className="vitana-countdown-sparkles">
      {PIECES[sparkle.kind].map(([dx, dy, size, delay], i) => {
        const style = { animationDelay: `${delay}ms`, "--dx": `${dx * flip}px`, "--dy": `${dy}px`, "--r": `${i % 2 ? 120 : -120}deg` } as React.CSSProperties;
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
  // Whether the countdown is on screen: nothing sparkles off it.
  const inView = useRef(false);
  const nextId = useRef(0);

  useEffect(() => {
    if (!tick) return;
    const el = gridRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver((entries) => {
      inView.current = entries.some((e) => e.isIntersecting);
    }, { threshold: 0.5 });
    io.observe(el);
    return () => io.disconnect();
  }, [tick]);

  useEffect(() => {
    const target = new Date(date).getTime();
    let last: Record<Unit, number> | null = null;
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
        if (next[u] !== prev[u]) fresh[u] = { id: ++nextId.current, kind: "spray" };
      }
      if (next.secs !== prev.secs) fresh.secs = { id: ++nextId.current, kind: "pop" };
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
  // A tap on a number throws a burst out of it, just for fun.
  const burst = (unit: Unit) => setSparkles((s) => ({ ...s, [unit]: { id: ++nextId.current, kind: "burst" } }));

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
          <div
            key={item.label}
            className="countdown-item"
            onPointerDown={tick === "sparkles" ? () => burst(item.unit) : undefined}
            style={tick === "sparkles" ? { cursor: "pointer", touchAction: "manipulation", WebkitTapHighlightColor: "transparent" } : undefined}
          >
            {/* The digits' own box, so a sparkle sits on them and never on the label. */}
            <span style={tick ? { position: "relative", display: "inline-block" } : { display: "inline-block" }}>
              {/* A new key per value re-mounts the number, re-triggering the flip (or bounce).
                  The "v-"/"s-" prefixes keep it from ever sharing a key with the sparkle beside
                  it: with bare numbers, value 3 and sparkle 3 collided and left a stale number. */}
              <div
                key={`v-${item.val}`}
                className={tick === "sparkles" ? "countdown-val countdown-val-bounce" : "countdown-val"}
                style={{ color: colors.primary, fontFamily: `'${fonts.heading}', serif` }}
              >
                {String(item.val).padStart(2, "0")}
              </div>
              {tick === "sparkles" && sparkle && (
                <TickSparkle
                  key={`s-${sparkle.id}`}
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
