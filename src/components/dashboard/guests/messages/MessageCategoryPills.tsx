"use client";
import type { MessageFilter } from "@/lib/guests/messageTemplates";
import type { MessageBucketCounts } from "@/hooks/guests/useMessageBuckets";

interface MessageCategoryPillsProps {
  counts: MessageBucketCounts;
  filter: MessageFilter;
  onFilterChange: (filter: MessageFilter) => void;
}

const CATS: { id: MessageFilter; label: string }[] = [
  { id: "NOT_SENT", label: "Por enviar" },
  { id: "NUDGE", label: "Sem resposta" },
  { id: "OPENED", label: "Viram, sem resposta" },
  { id: "CONFIRMED", label: "Confirmados" },
  { id: "FAILED", label: "Falharam" },
  { id: "ALL", label: "Todos" },
];

/** The rest show once someone is in them: a new list is mostly zeros. */
const ALWAYS: MessageFilter[] = ["NOT_SENT", "ALL"];

export default function MessageCategoryPills({ counts, filter, onFilterChange }: MessageCategoryPillsProps) {
  return (
    <div
      // A scroll container clips its children's shadows, so pad the row
      // enough for the active pill's (8px offset + 24px blur) and cancel
      // the padding with negative margins so the layout doesn't move.
      style={{
        display: "flex", gap: "0.65rem", overflowX: "auto",
        padding: "0.5rem 0.75rem 2.25rem", margin: "-0.5rem -0.75rem -2rem",
      }}
      className="no-scrollbar"
    >
      {CATS.filter((cat) => counts[cat.id] > 0 || filter === cat.id || ALWAYS.includes(cat.id)).map((cat) => {
        const isActive = filter === cat.id;
        const count = counts[cat.id];
        const isUrgent = cat.id === "FAILED" && count > 0;
        return (
          <button
            key={cat.id}
            type="button"
            aria-pressed={isActive}
            onClick={() => onFilterChange(cat.id)}
            style={{
              flexShrink: 0,
              display: "flex",
              flexDirection: "column",
              alignItems: "flex-start",
              gap: "0.35rem",
              padding: "0.85rem 1.1rem",
              minWidth: 128,
              background: isActive ? "hsl(var(--p-fill))" : "hsl(var(--card))",
              border: `1.5px solid ${
                isActive ? "transparent" : isUrgent ? "hsl(var(--error) / 0.4)" : "hsl(var(--border))"
              }`,
              borderRadius: "1.1rem",
              cursor: "pointer",
              transition: "all 0.22s cubic-bezier(0.4,0,0.2,1)",
              boxShadow: isActive ? "0 8px 24px hsl(var(--p-fill) / 0.19)" : "none",
              color: isActive ? "white" : "hsl(var(--fg))",
              textAlign: "left",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", width: "100%", gap: "0.5rem" }}>
              <span style={{ fontSize: "0.82rem", fontWeight: 700, whiteSpace: "nowrap" }}>
                {cat.label}
              </span>
              <span
                style={{
                  fontSize: "1.2rem",
                  fontWeight: 900,
                  lineHeight: 1,
                  color: isActive ? "white" : isUrgent ? "hsl(var(--error))" : "hsl(var(--fg))",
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
