"use client";
import { ExternalLink, RotateCcw, Send } from "lucide-react";
import type { Guest } from "@/lib/invitations";
import GuestPhoneNumbers from "@/components/dashboard/guests/GuestPhoneNumbers";
import { getInitials, getNameHue } from "@/lib/guestAvatar";
import { getStatusConfig } from "@/components/dashboard/guests/GuestStatusBadge";
import { WhatsAppIcon } from "@/components/dashboard/guests/GuestTableRow";
import { getLastContactLabel, getAutoReminderLabel, getAutoThankYouLabel, getRegistryLabel } from "./messageContactLabel";

interface MessageListMobileCardProps {
  eventSlug: string;
  guest: Guest;
  isSelected: boolean;
  onToggle: () => void;
  onSend: () => void;
}

export default function MessageListMobileCard({ eventSlug, guest: g, isSelected, onToggle, onSend }: MessageListMobileCardProps) {
  const status = getStatusConfig(g.status);
  const contact = getLastContactLabel(g);
  const autoReminder = getAutoReminderLabel(g);
  const autoThankYou = getAutoThankYouLabel(g);
  const registrySent = getRegistryLabel(g);
  const failed = contact.tone === "failed";

  return (
    <div
      className="glass"
      style={{
        padding: "1.1rem",
        borderRadius: "1.25rem",
        border: `1px solid ${isSelected ? "hsl(var(--p)/0.4)" : "hsl(var(--border))"}`,
        background: isSelected ? "linear-gradient(135deg, hsl(var(--card)), hsl(var(--p)/0.03))" : "hsl(var(--card))",
        display: "flex",
        flexDirection: "column",
        gap: "0.75rem",
      }}
    >
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: "0.75rem" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
          <input className="custom-checkbox" type="checkbox" checked={isSelected} onChange={onToggle} style={{ cursor: "pointer", flexShrink: 0 }} />
          <div
            style={{
              width: 34, height: 34, borderRadius: "50%", flexShrink: 0,
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: "0.72rem", fontWeight: 700, color: "white",
              background: `linear-gradient(135deg, hsl(${getNameHue(g.name)} 65% 55%), hsl(${(getNameHue(g.name) + 40) % 360} 70% 60%))`,
            }}
          >
            {getInitials(g.name)}
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontWeight: 700, fontSize: "0.95rem" }}>{g.name}</span>
            <span style={{ fontSize: "0.78rem", color: g.phone ? "hsl(var(--fg2))" : "hsl(0 80% 60%)" }}><GuestPhoneNumbers guest={g} none="Sem contacto" /></span>
          </div>
        </div>
        <span style={{ padding: "0.25rem 0.65rem", borderRadius: "999px", fontSize: "0.7rem", fontWeight: 700, background: status.bg, color: status.color, border: status.border, whiteSpace: "nowrap" }}>
          {status.label}
        </span>
      </div>

      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.5rem", borderTop: "1px solid hsl(var(--border)/0.5)", paddingTop: "0.65rem" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: "0.15rem", minWidth: 0 }}>
          <span style={{ fontSize: "0.78rem", fontWeight: 600, color: contact.tone === "failed" ? "hsl(350 75% 55%)" : contact.tone === "warn" ? "hsl(var(--warn))" : contact.tone === "ok" ? "hsl(var(--ok))" : "hsl(var(--fg2)/0.7)" }}>
            {contact.text}
          </span>
          {autoReminder && (
            <span style={{ fontSize: "0.7rem", fontWeight: 600, color: "hsl(40 85% 40%)" }}>{autoReminder}</span>
          )}
          {autoThankYou && (
            <span style={{ fontSize: "0.7rem", fontWeight: 600, color: "hsl(330 60% 50%)" }}>{autoThankYou}</span>
          )}
          {registrySent && (
            <span style={{ fontSize: "0.7rem", fontWeight: 600, color: "hsl(var(--fg2))" }}>{registrySent}</span>
          )}
        </div>
        <div style={{ display: "flex", gap: "0.4rem" }}>
          <a href={`/${eventSlug}/${g.slug}`} target="_blank" rel="noreferrer" aria-label={`Ver o convite de ${g.name}`} className="btn btn-ghost" style={{ minWidth: 44, flexShrink: 0, minHeight: 44, padding: 0, borderRadius: "0.75rem", border: "1px solid hsl(var(--border))", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <ExternalLink size={13} />
          </a>
          <button
            type="button"
            onClick={onSend}
            title={failed ? "Reenviar (pode corrigir o número)" : undefined}
            style={{ minHeight: 44, padding: "0.4rem 1rem", borderRadius: "0.75rem", border: "none", background: failed ? "hsl(350 75% 55%)" : "hsl(var(--ok-fill))", color: "white", fontSize: "0.88rem", fontWeight: 700, display: "inline-flex", alignItems: "center", gap: "0.3rem" }}
          >
            {failed ? <RotateCcw size={13} /> : g.phone ? <WhatsAppIcon size={13} /> : <Send size={13} />} {failed ? "Reenviar" : "Enviar"}
          </button>
        </div>
      </div>
    </div>
  );
}
