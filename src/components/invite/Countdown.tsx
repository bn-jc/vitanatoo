"use client";
import React, { useEffect, useState } from "react";

import { type InviteColors, type InviteFonts } from "@/lib/invitations";

interface CountdownProps {
  date: string;
  colors: InviteColors;
  fonts: InviteFonts;
  /** The template's tick effect (Template.styles.countdownTick). Unset = the plain flip. */
  tick?: "sparkles";
}

// Sparkles thrown out of a number as it ticks, as [x px, y px, size px, delay ms].
// Kept within about a number's width so they never reach the screen's edge.
const SPARKLES: [number, number, number, number][] = [
  [-36, -28, 13, 0], [32, -34, 11, 40], [-6, -46, 9, 80], [40, 4, 9, 30],
  [-42, 6, 10, 60], [18, -50, 8, 100], [-24, -48, 8, 120], [46, -18, 8, 70],
];

const SPARKLE_CSS = `
@keyframes vitana-countdown-sparkle {
  0% { opacity: 0; transform: translate(-50%, -50%) scale(.2) rotate(0deg); }
  25% { opacity: 1; }
  100% { opacity: 0; transform: translate(calc(-50% + var(--dx)), calc(-50% + var(--dy))) scale(1) rotate(var(--r)); }
}
.vitana-countdown-sparkle { position: absolute; left: 0; top: 0; pointer-events: none; animation: vitana-countdown-sparkle .9s cubic-bezier(.16, 1, .3, 1) both; }
@media (prefers-reduced-motion: reduce) { .vitana-countdown-sparkle { display: none; } }`;

/**
 * A small spray of four-point sparkles and specks out of a number that has
 * just changed: a few on every second, all of them when a minute, hour or
 * day rolls over. Remounted (by its key) on every tick, so it plays once each
 * time; it never loops on its own.
 */
function TickSparkles({ value, full, colours }: { value: number; full: boolean; colours: string[] }) {
  // Turn the set a little each tick so consecutive sprays don't look the same.
  const turn = value % SPARKLES.length;
  const pieces = full ? SPARKLES : [0, 1, 2, 3, 4].map((i) => SPARKLES[(i + turn) % SPARKLES.length]);
  return (
    <span aria-hidden="true" data-testid="countdown-sparkles" style={{ position: "absolute", left: "50%", top: "50%", width: 0, height: 0, pointerEvents: "none" }}>
      {pieces.map(([dx, dy, size, delay], i) => {
        const k = (i + turn) % SPARKLES.length;
        // Mirror every other piece, so each spray reaches both sides of the number.
        const flip = (i + value) % 2 ? -1 : 1;
        const style = { animationDelay: `${delay}ms`, "--dx": `${dx * flip}px`, "--dy": `${dy}px`, "--r": `${k % 2 ? 90 : -90}deg` } as React.CSSProperties;
        const colour = colours[k % colours.length];
        return k % 3 === 2 ? (
          <span key={i} className="vitana-countdown-sparkle" style={{ ...style, width: size * 0.55, height: size * 0.55, borderRadius: "50%", background: colour }} />
        ) : (
          <svg key={i} className="vitana-countdown-sparkle" viewBox="0 0 24 24" width={size + 4} height={size + 4} style={{ ...style, overflow: "visible" }}>
            <path d="M12 0 C13 8 16 11 24 12 C16 13 13 16 12 24 C11 16 8 13 0 12 C8 11 11 8 12 0 Z" fill={colour} />
          </svg>
        );
      })}
    </span>
  );
}

type Unit = "days" | "hours" | "mins" | "secs";

export default function Countdown({ date, colors, fonts, tick }: CountdownProps) {
  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, mins: 0, secs: 0 });
  // The units that have ticked since the countdown was first drawn: only those sparkle,
  // never all four at once when it first shows the time left.
  const [ticked, setTicked] = useState<ReadonlySet<Unit>>(() => new Set());

  useEffect(() => {
    const target = new Date(date).getTime();
    let last: Record<Unit, number> | null = null;
    const update = () => {
      const diff = target - Date.now();
      if (diff <= 0) return;
      const next: Record<Unit, number> = {
        days: Math.floor(diff / (1000 * 60 * 60 * 24)),
        hours: Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
        mins: Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60)),
        secs: Math.floor((diff % (1000 * 60)) / 1000)
      };
      const prev = last;
      if (prev) {
        const changed = (Object.keys(next) as Unit[]).filter((u) => next[u] !== prev[u]);
        if (changed.length) setTicked((s) => (changed.every((u) => s.has(u)) ? s : new Set([...s, ...changed])));
      }
      last = next;
      setTimeLeft(next);
    };
    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [date]);

  const sparkleColours = [colors.primary, colors.secondary, colors.muted];

  return (
    <div
      className="countdown-grid"
      style={{ "--countdown-primary": colors.primary } as React.CSSProperties}
    >
      {[
        { label: "Dias", unit: "days" as Unit, val: timeLeft.days },
        { label: "Horas", unit: "hours" as Unit, val: timeLeft.hours },
        { label: "Minutos", unit: "mins" as Unit, val: timeLeft.mins },
        { label: "Segundos", unit: "secs" as Unit, val: timeLeft.secs },
      ].map((item, idx, all) => (
        <div key={item.label} className="countdown-item" style={tick ? { position: "relative" } : undefined}>
          {tick === "sparkles" && idx === 0 && <style dangerouslySetInnerHTML={{ __html: SPARKLE_CSS }} />}
          {/* key={item.val} causes React to re-mount → re-triggers the flip animation */}
          <div
            key={item.val}
            className="countdown-val"
            style={{ color: colors.primary, fontFamily: `'${fonts.heading}', serif` }}
          >
            {String(item.val).padStart(2, "0")}
          </div>
          {tick === "sparkles" && ticked.has(item.unit) && (
            // A unit other than seconds only changes when a bigger one rolls over, so it gets the full spray.
            <TickSparkles key={`${item.label}-${item.val}`} value={item.val} full={idx < all.length - 1} colours={sparkleColours} />
          )}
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
      ))}
    </div>
  );
}
