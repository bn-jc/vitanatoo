"use client";
import { Check } from "lucide-react";
import type { Guest } from "@/lib/invitations";

interface QueuePaginationFooterProps {
  activeQueue: Guest[];
  queueIndex: number;
  onPrev: () => void;
  onNext: () => void;
  autoAdvanceCountdown: number | null;
  cancelAutoAdvance: () => void;
}

export default function QueuePaginationFooter({
  activeQueue,
  queueIndex,
  onPrev,
  onNext,
  autoAdvanceCountdown,
  cancelAutoAdvance,
}: QueuePaginationFooterProps) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "0.65rem", marginTop: "0.5rem" }}>
      {autoAdvanceCountdown !== null && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "0.75rem",
            padding: "0.45rem 1.25rem",
            background: "hsl(145 60% 50% / 0.08)",
            border: "1px solid hsl(145 60% 50% / 0.25)",
            borderRadius: "999px",
            fontSize: "0.82rem",
            fontWeight: 600,
            color: "hsl(145 60% 38%)",
          }}
        >
          <Check size={14} />
          <span>Enviado! A avançar em {autoAdvanceCountdown}s...</span>
          <button
            type="button"
            onClick={cancelAutoAdvance}
            style={{
              background: "hsl(var(--fg2)/0.1)",
              border: "1px solid hsl(var(--fg2)/0.2)",
              borderRadius: "999px",
              padding: "0.15rem 0.65rem",
              cursor: "pointer",
              fontSize: "0.7rem",
              fontWeight: 700,
              color: "hsl(var(--fg2))",
              marginLeft: "0.15rem",
            }}
          >
            Cancelar
          </button>
        </div>
      )}
      <div
        className="queue-pagination-row"
        style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}
      >
        <button
          type="button"
          disabled={queueIndex === 0}
          onClick={onPrev}
          className="btn btn-ghost queue-page-btn"
          style={{
            padding: "0.5rem 1rem",
            fontSize: "0.85rem",
            borderRadius: "999px",
            display: "inline-flex",
            alignItems: "center",
            gap: "0.25rem",
          }}
        >
          Anterior
        </button>
        {activeQueue[queueIndex + 1] ? (
          <span
            style={{
              fontSize: "0.72rem",
              color: "hsl(var(--fg2)/0.7)",
              fontWeight: 500,
              textAlign: "center",
              padding: "0 0.5rem",
            }}
          >
            Próximo:{" "}
            <strong style={{ color: "hsl(var(--fg))" }}>{activeQueue[queueIndex + 1].name}</strong>
          </span>
        ) : (
          <span style={{ fontSize: "0.72rem", color: "hsl(var(--fg2)/0.5)", fontWeight: 500 }}>
            Último da fila
          </span>
        )}
        <button
          type="button"
          disabled={queueIndex >= activeQueue.length - 1}
          onClick={onNext}
          className="btn btn-ghost queue-page-btn"
          style={{
            padding: "0.5rem 1rem",
            fontSize: "0.85rem",
            borderRadius: "999px",
            display: "inline-flex",
            alignItems: "center",
            gap: "0.25rem",
          }}
        >
          Seguinte
        </button>
      </div>
    </div>
  );
}
