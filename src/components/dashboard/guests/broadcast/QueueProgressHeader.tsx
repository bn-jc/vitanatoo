"use client";
import type { Guest } from "@/lib/invitations";
import type { BroadcastFilter } from "@/lib/guests/messageTemplates";

interface QueueProgressHeaderProps {
  broadcastFilter: BroadcastFilter;
  activeQueue: Guest[];
  queueIndex: number;
}

const FILTER_LABELS: Record<BroadcastFilter, string> = {
  NOT_SENT: "📩 Novos Envios",
  NUDGE: "⏰ Lembretes",
  CONFIRMED: "🎉 Confirmados",
  ALL: "📋 Todos",
};

export default function QueueProgressHeader({
  broadcastFilter,
  activeQueue,
  queueIndex,
}: QueueProgressHeaderProps) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "0.75rem",
        }}
      >
        <span
          style={{
            fontSize: "0.72rem",
            fontWeight: 700,
            textTransform: "uppercase",
            letterSpacing: "0.1em",
            color: "hsl(var(--p))",
          }}
        >
          {FILTER_LABELS[broadcastFilter]}
        </span>
        {/* Dot-step indicator */}
        <div style={{ display: "flex", gap: "0.3rem", alignItems: "center" }}>
          {Array.from({ length: Math.min(activeQueue.length, 10) }).map((_, dotIdx) => {
            const step =
              activeQueue.length <= 10 ? dotIdx : Math.floor((dotIdx * activeQueue.length) / 10);
            const isPast = activeQueue.length <= 10 ? dotIdx < queueIndex : step < queueIndex;
            const isCurrent =
              activeQueue.length <= 10
                ? dotIdx === queueIndex
                : dotIdx === 9
                ? queueIndex >= step
                : step === queueIndex;
            return (
              <div
                key={dotIdx}
                style={{
                  width: isCurrent ? 20 : 6,
                  height: 6,
                  borderRadius: 999,
                  background: isCurrent
                    ? "hsl(var(--p))"
                    : isPast
                    ? "hsl(var(--p)/0.4)"
                    : "hsl(var(--border))",
                  transition: "all 0.3s ease",
                }}
              />
            );
          })}
          <span
            style={{
              fontSize: "0.68rem",
              color: "hsl(var(--fg2))",
              fontWeight: 600,
              marginLeft: "0.25rem",
            }}
          >
            {queueIndex + 1}/{activeQueue.length}
          </span>
        </div>
      </div>

      {/* Thin progress bar */}
      <div
        style={{
          height: 4,
          width: "100%",
          background: "hsl(var(--card2))",
          borderRadius: 999,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            height: "100%",
            width: `${((queueIndex + 1) / activeQueue.length) * 100}%`,
            background: "linear-gradient(90deg, hsl(var(--p)), hsl(var(--p2)))",
            transition: "width 0.35s ease",
          }}
        />
      </div>
    </div>
  );
}
