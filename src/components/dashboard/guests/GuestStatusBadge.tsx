"use client";
import { ChevronDown } from "lucide-react";

export const getStatusConfig = (status: string) => {
  switch (status) {
    case "CONFIRMED":
      return {
        label: "Confirmado",
        color: "hsl(var(--ok))",
        border: "1px solid hsl(145 60% 50% / 0.2)",
        bg: "hsl(145 60% 50% / 0.06)",
        shadow: "rgba(34, 197, 94, 0.05)",
      };
    case "DECLINED":
      return {
        label: "Recusado",
        color: "hsl(350 70% 45%)",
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

export type GuestStatus = "PENDING" | "CONFIRMED" | "DECLINED";
const STATUSES: GuestStatus[] = ["PENDING", "CONFIRMED", "DECLINED"];

interface GuestStatusBadgeProps {
  status: string;
  /** Called with the answer the owner picked (e.g. someone confirmed by phone). */
  onChange: (status: GuestStatus) => void;
  /** compact=true renders a smaller version for mobile cards */
  compact?: boolean;
}

/**
 * The guest's answer as a coloured badge that opens a picker (the phone's
 * own, via a transparent native <select> laid over it) instead of cycling
 * through the answers on each tap.
 */
export default function GuestStatusBadge({ status, onChange, compact = false }: GuestStatusBadgeProps) {
  const config = getStatusConfig(status);
  return (
    <span
      style={{
        position: "relative",
        display: "flex",
        alignItems: "center",
        gap: compact ? "0.4rem" : "0.5rem",
        padding: compact ? "0.35rem 0.75rem" : "0.45rem 0.85rem",
        borderRadius: "999px",
        border: config.border,
        fontSize: compact ? "0.7rem" : "0.75rem",
        fontWeight: 700,
        background: config.bg,
        color: config.color,
        boxShadow: compact ? "none" : "0 2px 8px " + config.shadow,
        flexShrink: 0,
      }}
    >
      <span
        aria-hidden="true"
        className={compact ? undefined : "status-dot-pulse"}
        style={{
          width: compact ? 5 : 6,
          height: compact ? 5 : 6,
          borderRadius: "50%",
          background: config.color,
          boxShadow: compact ? "none" : "0 0 8px " + config.color,
        }}
      />
      {config.label}
      <ChevronDown size={compact ? 11 : 12} aria-hidden="true" />
      <select
        aria-label="Resposta do convidado"
        title="Mudar a resposta"
        value={STATUSES.includes(status as GuestStatus) ? status : "PENDING"}
        onClick={(e) => e.stopPropagation()}
        onChange={(e) => onChange(e.target.value as GuestStatus)}
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%", opacity: 0, cursor: "pointer", fontSize: 16 }}
      >
        {STATUSES.map((s) => (
          <option key={s} value={s}>{getStatusConfig(s).label}</option>
        ))}
      </select>
    </span>
  );
}
