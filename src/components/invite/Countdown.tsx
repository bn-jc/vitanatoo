"use client";
import React, { useEffect, useState } from "react";

import { type InviteColors, type InviteFonts } from "@/lib/invitations";

interface CountdownProps {
  date: string;
  colors: InviteColors;
  fonts: InviteFonts;
}

export default function Countdown({ date, colors, fonts }: CountdownProps) {
  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, mins: 0, secs: 0 });

  useEffect(() => {
    const target = new Date(date).getTime();
    const tick = () => {
      const diff = target - Date.now();
      if (diff <= 0) return;
      setTimeLeft({
        days: Math.floor(diff / (1000 * 60 * 60 * 24)),
        hours: Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
        mins: Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60)),
        secs: Math.floor((diff % (1000 * 60)) / 1000)
      });
    };
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [date]);

  return (
    <div
      className="countdown-grid"
      style={{ "--countdown-primary": colors.primary } as React.CSSProperties}
    >
      {[
        { label: "Dias", val: timeLeft.days },
        { label: "Horas", val: timeLeft.hours },
        { label: "Minutos", val: timeLeft.mins },
        { label: "Segundos", val: timeLeft.secs },
      ].map((item) => (
        <div key={item.label} className="countdown-item">
          {/* key={item.val} causes React to re-mount → re-triggers the flip animation */}
          <div
            key={item.val}
            className="countdown-val"
            style={{ color: colors.primary, fontFamily: `'${fonts.heading}', serif` }}
          >
            {String(item.val).padStart(2, "0")}
          </div>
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
