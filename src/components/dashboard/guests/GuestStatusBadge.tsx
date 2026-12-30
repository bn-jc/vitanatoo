"use client";
import { Check, ChevronDown, Clock, X } from "lucide-react";

/** Amber for no answer yet, red only for a refusal, each with its own icon: they must never look alike. */
export const getStatusConfig = (status: string) => {
  switch (status) {
    case "CONFIRMED":
      return {
        label: "Confirmado",
        color: "hsl(var(--ok))",
        border: "1px solid hsl(145 60% 50% / 0.2)",
        bg: "hsl(145 60% 50% / 0.06)",
        icon: Check,
      };
    case "DECLINED":
      return {
        label: "Recusado",
        color: "hsl(var(--error))",
        border: "1px solid hsl(var(--error) / 0.25)",
        bg: "hsl(var(--error) / 0.06)",
        icon: X,
      };
    default:
      return {
        label: "Pendente",
        color: "hsl(var(--warn))",
        border: "1px solid hsl(var(--warn) / 0.3)",
        bg: "hsl(var(--warn) / 0.08)",
        icon: Clock,
      };
  }
};

export type GuestStatus = "PENDING" | "CONFIRMED" | "DECLINED";
export const GUEST_STATUSES: GuestStatus[] = ["PENDING", "CONFIRMED", "DECLINED"];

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
  const Icon = config.icon;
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
        fontSize: "0.75rem",
        fontWeight: 700,
        background: config.bg,
        color: config.color,
        flexShrink: 0,
      }}
    >
      <Icon size={13} strokeWidth={2.75} aria-hidden="true" style={{ flexShrink: 0 }} />
      {config.label}
      <ChevronDown size={compact ? 11 : 12} aria-hidden="true" />
      <select
        aria-label="Resposta do convidado"
        title="Mudar a resposta"
        value={GUEST_STATUSES.includes(status as GuestStatus) ? status : "PENDING"}
        onClick={(e) => e.stopPropagation()}
        onChange={(e) => onChange(e.target.value as GuestStatus)}
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%", opacity: 0, cursor: "pointer", fontSize: 16 }}
      >
        {GUEST_STATUSES.map((s) => (
          <option key={s} value={s}>{getStatusConfig(s).label}</option>
        ))}
      </select>
    </span>
  );
}
