"use client";
import { Phone, Eye } from "lucide-react";
import type { Guest } from "@/lib/invitations";
import { getTemplateChipInfo, type BroadcastFilter } from "@/lib/guests/messageTemplates";
import { getStatusConfig } from "@/components/dashboard/guests/GuestStatusBadge";
import { getInitials, getNameHue } from "@/lib/guestAvatar";

interface QueueGuestInfoCardProps {
  guest: Guest;
  path: string;
  broadcastFilter: BroadcastFilter;
  sharedGuestIds: string[];
}

export default function QueueGuestInfoCard({
  guest,
  path,
  broadcastFilter,
  sharedGuestIds,
}: QueueGuestInfoCardProps) {
  const isSent = sharedGuestIds.includes(guest.id);
  const statusConfig = getStatusConfig(guest.status);
  const chip = getTemplateChipInfo(guest, broadcastFilter, sharedGuestIds);
  const initials = getInitials(guest.name);
  const hue = getNameHue(guest.name);

  return (
    <div
      style={{
        background: "hsl(var(--card2))",
        padding: "1.25rem",
        borderRadius: "1rem",
        border: "1px solid hsl(var(--border))",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "0.5rem",
          marginBottom: "0.5rem",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: "50%",
              background: `linear-gradient(135deg, hsl(${hue} 65% 55%), hsl(${(hue + 40) % 360} 70% 60%))`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "white",
              fontWeight: 800,
              fontSize: "1rem",
              flexShrink: 0,
              boxShadow: `0 4px 14px hsl(${hue} 65% 55% / 0.35)`,
            }}
          >
            {initials}
          </div>
          <h3 style={{ fontSize: "1.2rem", fontWeight: 700, margin: 0 }}>{guest.name}</h3>
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "0.3rem",
              padding: "0.2rem 0.6rem",
              borderRadius: "999px",
              fontSize: "0.68rem",
              fontWeight: 700,
              background: statusConfig.bg,
              color: statusConfig.color,
              border: statusConfig.border,
              flexShrink: 0,
            }}
          >
            <span
              style={{ width: 5, height: 5, borderRadius: "50%", background: statusConfig.color }}
            />
            {statusConfig.label}
          </span>
        </div>
        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "0.35rem",
            padding: "0.25rem 0.65rem",
            borderRadius: "999px",
            fontSize: "0.72rem",
            fontWeight: 700,
            background: isSent ? "hsl(145 60% 50% / 0.12)" : "hsl(var(--fg2)/0.06)",
            color: isSent ? "hsl(145 60% 45%)" : "hsl(var(--fg2))",
            border: isSent ? "1px solid hsl(145 60% 50% / 0.2)" : "1px solid hsl(var(--border))",
          }}
        >
          <span
            style={{
              width: 6,
              height: 6,
              borderRadius: "50%",
              background: isSent ? "hsl(145 60% 50%)" : "hsl(var(--fg2)/0.6)",
            }}
          />
          {isSent ? "Enviado" : "Não Enviado"}
        </span>
      </div>

      {/* Template in Use Chip */}
      <div
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: "0.35rem",
          padding: "0.25rem 0.75rem",
          background: chip.bg,
          border: `1px solid ${chip.color}40`,
          borderRadius: "0.5rem",
          fontSize: "0.7rem",
          fontWeight: 600,
          color: chip.color,
          marginBottom: "0.5rem",
        }}
      >
        <span style={{ fontWeight: 700, opacity: 0.75 }}>Modelo:</span> {chip.label}
      </div>

      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "1rem",
          fontSize: "0.85rem",
          color: "hsl(var(--fg2))",
          alignItems: "center",
        }}
      >
        {guest.phone ? (
          <span style={{ display: "flex", alignItems: "center", gap: "0.25rem" }}>
            <Phone size={13} /> {guest.phone}
          </span>
        ) : (
          <span style={{ color: "hsl(0 80% 60%)" }}>⚠️ Sem telemóvel configurado</span>
        )}
        <span>
          👥 {guest.count} {guest.count === 1 ? "pessoa" : "pessoas"}
        </span>
        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "0.25rem",
            color: "hsl(var(--p))",
            fontWeight: 600,
          }}
          title={`${guest.openedCount ?? 0} visualizações`}
        >
          <Eye size={13} /> {guest.openedCount ?? 0}{" "}
          {guest.openedCount === 1 ? "visualização" : "visualizações"}
        </span>
        <a
          href={path}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "0.25rem",
            color: "hsl(var(--p))",
            fontWeight: 700,
            textDecoration: "none",
            border: "1px solid hsl(var(--p)/0.2)",
            background: "hsl(var(--p)/0.05)",
            padding: "0.15rem 0.5rem",
            borderRadius: "0.5rem",
            fontSize: "0.78rem",
          }}
        >
          👁️ Ver como Convidado
        </a>
      </div>
    </div>
  );
}
