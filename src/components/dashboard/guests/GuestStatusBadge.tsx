"use client";
import React from "react";

export const getStatusConfig = (status: string) => {
  switch (status) {
    case "CONFIRMED":
      return {
        label: "Confirmado",
        color: "hsl(145 60% 50%)",
        border: "1px solid hsl(145 60% 50% / 0.2)",
        bg: "hsl(145 60% 50% / 0.06)",
        shadow: "rgba(34, 197, 94, 0.05)",
      };
    case "DECLINED":
      return {
        label: "Recusado",
        color: "hsl(350 70% 50%)",
        border: "1px solid hsl(350 70% 50% / 0.2)",
        bg: "hsl(350 70% 50% / 0.06)",
        shadow: "rgba(239, 68, 68, 0.05)",
      };
    default:
      return {
        label: "Pendente",
        color: "hsl(var(--p))",
        border: "1px solid hsl(var(--p) / 0.2)",
        bg: "hsl(var(--p) / 0.06)",
        shadow: "rgba(139, 92, 246, 0.05)",
      };
  }
};

interface GuestStatusBadgeProps {
  status: string;
  onClick: () => void;
  /** compact=true renders a smaller version for mobile cards */
  compact?: boolean;
}

export default function GuestStatusBadge({ status, onClick, compact = false }: GuestStatusBadgeProps) {
  const config = getStatusConfig(status);
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        display: "flex",
        alignItems: "center",
        gap: compact ? "0.4rem" : "0.5rem",
        padding: compact ? "0.35rem 0.75rem" : "0.45rem 0.85rem",
        borderRadius: "999px",
        border: config.border,
        cursor: "pointer",
        fontSize: compact ? "0.7rem" : "0.75rem",
        fontWeight: 700,
        background: config.bg,
        color: config.color,
        transition: "all 0.2s cubic-bezier(0.4, 0, 0.2, 1)",
        boxShadow: compact ? "none" : "0 2px 8px " + config.shadow,
        touchAction: "manipulation",
        WebkitTapHighlightColor: "transparent",
        flexShrink: 0,
      }}
    >
      <span
        style={{
          width: compact ? 5 : 6,
          height: compact ? 5 : 6,
          borderRadius: "50%",
          background: config.color,
          boxShadow: compact ? "none" : "0 0 8px " + config.color,
          animation: compact ? "none" : "pulse 2s infinite",
        }}
      />
      {config.label}
    </button>
  );
}
