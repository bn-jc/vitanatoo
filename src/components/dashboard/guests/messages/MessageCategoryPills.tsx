"use client";
import type { MessageFilter } from "@/lib/guests/messageTemplates";
import type { MessageBucketCounts } from "@/hooks/guests/useMessageBuckets";

interface MessageCategoryPillsProps {
  counts: MessageBucketCounts;
  filter: MessageFilter;
  onFilterChange: (filter: MessageFilter) => void;
}

const CATS: { id: MessageFilter; label: string; icon: string; color: string }[] = [
  { id: "NOT_SENT", label: "Não Enviados", icon: "📩", color: "hsl(346 87% 62%)" },
  { id: "NUDGE", label: "Lembretes", icon: "⏰", color: "hsl(45 90% 50%)" },
  { id: "CONFIRMED", label: "Confirmados", icon: "🎉", color: "hsl(145 60% 50%)" },
  { id: "FAILED", label: "Falhou", icon: "⚠️", color: "hsl(350 75% 55%)" },
  { id: "ALL", label: "Todos", icon: "📋", color: "hsl(200 85% 50%)" },
];

export default function MessageCategoryPills({ counts, filter, onFilterChange }: MessageCategoryPillsProps) {
  return (
    <div
      style={{ display: "flex", gap: "0.65rem", overflowX: "auto", paddingBottom: "0.25rem" }}
      className="no-scrollbar"
    >
      {CATS.map((cat) => {
        const isActive = filter === cat.id;
        const count = counts[cat.id];
        const isUrgent = cat.id === "FAILED" && count > 0;
        return (
          <button
            key={cat.id}
            type="button"
            onClick={() => onFilterChange(cat.id)}
            style={{
              flexShrink: 0,
              display: "flex",
              flexDirection: "column",
              alignItems: "flex-start",
              gap: "0.35rem",
              padding: "0.85rem 1.1rem",
              minWidth: 128,
              background: isActive ? cat.color : "hsl(var(--card))",
              border: `1.5px solid ${
                isActive ? "transparent" : isUrgent ? "hsl(350 75% 55% / 0.4)" : "hsl(var(--border))"
              }`,
              borderRadius: "1.1rem",
              cursor: "pointer",
              transition: "all 0.22s cubic-bezier(0.4,0,0.2,1)",
              boxShadow: isActive ? `0 8px 24px ${cat.color}30` : "none",
              color: isActive ? "white" : "hsl(var(--fg))",
              textAlign: "left",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", width: "100%", gap: "0.5rem" }}>
              <span style={{ fontSize: "0.82rem", fontWeight: 700, whiteSpace: "nowrap" }}>
                {cat.icon} {cat.label}
              </span>
              <span
                style={{
                  fontSize: "1.2rem",
                  fontWeight: 900,
                  lineHeight: 1,
                  color: isActive ? "white" : isUrgent ? cat.color : "hsl(var(--fg))",
                }}
              >
                {count}
              </span>
            </div>
          </button>
        );
      })}
    </div>
  );
}
