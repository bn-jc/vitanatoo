"use client";
import { useEffect, useState } from "react";
import { Clock3 } from "lucide-react";

interface CountdownCardProps {
  eventDate: string;
}

/**
 * Dashboard-themed (not the guest-invite template's own colors — this is
 * the owner's own chrome, so it uses the dashboard's hsl(var(--p)) tokens
 * regardless of which wedding template is selected).
 */
export default function CountdownCard({ eventDate }: CountdownCardProps) {
  const [daysLeft, setDaysLeft] = useState<number | null>(null);

  useEffect(() => {
    const target = new Date(eventDate).getTime();
    const tick = () => {
      const diff = target - Date.now();
      setDaysLeft(Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24))));
    };
    tick();
    const interval = setInterval(tick, 60000);
    return () => clearInterval(interval);
  }, [eventDate]);

  if (daysLeft === null) return null;

  return (
    <div className="countdown-card glass">
      <div className="countdown-card-icon"><Clock3 size={18} /></div>
      <div>
        <div className="countdown-card-value">
          {daysLeft === 0 ? "É hoje! 🎉" : daysLeft}
        </div>
        {daysLeft > 0 && (
          <div className="countdown-card-label">{daysLeft === 1 ? "dia até ao grande dia" : "dias até ao grande dia"}</div>
        )}
      </div>
    </div>
  );
}
