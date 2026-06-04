"use client";
import React, { useEffect, useState } from "react";

interface CountdownProps {
  date: string;
  colors: any;
  fonts: any;
}

export default function Countdown({ date, colors, fonts }: CountdownProps) {
  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, mins: 0, secs: 0 });

  useEffect(() => {
    const target = new Date(date).getTime();
    const interval = setInterval(() => {
      const now = new Date().getTime();
      const diff = target - now;
      if (diff <= 0) {
        clearInterval(interval);
        return;
      }
      setTimeLeft({
        days: Math.floor(diff / (1000 * 60 * 60 * 24)),
        hours: Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
        mins: Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60)),
        secs: Math.floor((diff % (1000 * 60)) / 1000)
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [date]);

  return (
    <div className="countdown-grid">
      {[
        { label: "Dias", val: timeLeft.days },
        { label: "Horas", val: timeLeft.hours },
        { label: "Minutos", val: timeLeft.mins },
        { label: "Segundos", val: timeLeft.secs },
      ].map((item, i) => (
        <div key={i} className="countdown-item">
          <div className="countdown-val" style={{ color: colors.primary, fontFamily: `'${fonts.heading}', serif` }}>{item.val}</div>
          <div style={{ fontSize: "0.75rem", fontWeight: 700, textTransform: "uppercase", color: colors.muted, letterSpacing: "0.1em" }}>{item.label}</div>
        </div>
      ))}
    </div>
  );
}
