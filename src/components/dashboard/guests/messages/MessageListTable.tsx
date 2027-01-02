"use client";
import { ExternalLink, RotateCcw, Send } from "lucide-react";
import type { Guest } from "@/lib/invitations";
import GuestPhoneNumbers from "@/components/dashboard/guests/GuestPhoneNumbers";
import { getInitials, avatarColour } from "@/lib/guestAvatar";
import { getStatusConfig } from "@/components/dashboard/guests/GuestStatusBadge";
import { WhatsAppIcon } from "@/components/dashboard/guests/GuestTableRow";
import { getLastContactLabel, getAutoReminderLabel, getAutoThankYouLabel, getRegistryLabel } from "./messageContactLabel";

interface MessageListTableProps {
  eventSlug: string;
  guests: Guest[];
  selectedIds: string[];
  isAllSelected: boolean;
  onToggle: (id: string) => void;
  onToggleAll: () => void;
  onSend: (guest: Guest) => void;
}

export default function MessageListTable({
  eventSlug,
  guests,
  selectedIds,
  isAllSelected,
  onToggle,
  onToggleAll,
  onSend,
}: MessageListTableProps) {
  return (
    <div className="glass glass-table-container" style={{ overflowX: "auto", borderRadius: "1.5rem" }}>
      <table className="data-table" style={{ width: "100%", minWidth: "720px", borderCollapse: "collapse", textAlign: "left" }}>
        <thead>
          <tr style={{ background: "hsl(var(--card2))", borderBottom: "1px solid hsl(var(--border))" }}>
            <th style={{ padding: "1.25rem 1.5rem", width: "50px" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
                <input className="custom-checkbox" type="checkbox" aria-label="Selecionar todos os desta lista" checked={isAllSelected} onChange={onToggleAll} style={{ cursor: "pointer" }} />
              </div>
            </th>
            <th style={{ padding: "1.25rem 1.5rem", fontSize: "0.8rem", textTransform: "uppercase", letterSpacing: "0.05em", color: "hsl(var(--fg2))" }}>Convidado</th>
            <th style={{ padding: "1.25rem 1.5rem", fontSize: "0.8rem", textTransform: "uppercase", letterSpacing: "0.05em", color: "hsl(var(--fg2))" }}>Resposta</th>
            <th style={{ padding: "1.25rem 1.5rem", fontSize: "0.8rem", textTransform: "uppercase", letterSpacing: "0.05em", color: "hsl(var(--fg2))" }}>Último Contacto</th>
            <th style={{ padding: "1.25rem 1.5rem", fontSize: "0.8rem", textTransform: "uppercase", letterSpacing: "0.05em", color: "hsl(var(--fg2))", textAlign: "right" }}>Ações</th>
          </tr>
        </thead>
        <tbody>
          {guests.map((g) => {
            const isSelected = selectedIds.includes(g.id);
            const status = getStatusConfig(g.status);
            const contact = getLastContactLabel(g);
            const autoReminder = getAutoReminderLabel(g);
            const autoThankYou = getAutoThankYouLabel(g);
            const registrySent = getRegistryLabel(g);
            const failed = contact.tone === "failed";
            return (
              <tr key={g.id} style={{ borderBottom: "1px solid hsl(var(--border))", background: isSelected ? "hsl(var(--p)/0.05)" : "transparent" }}>
                <td style={{ padding: "1.25rem 1.5rem" }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <input className="custom-checkbox" type="checkbox" aria-label={`Selecionar ${g.name}`} checked={isSelected} onChange={() => onToggle(g.id)} style={{ cursor: "pointer" }} />
                  </div>
                </td>
                <td style={{ padding: "1.25rem 1.5rem" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                    <div
                      style={{
                        width: 36, height: 36, borderRadius: "50%", flexShrink: 0,
                        display: "flex", alignItems: "center", justifyContent: "center",
                        fontSize: "0.75rem", fontWeight: 700, color: "white",
                        background: avatarColour(g.name),
                      }}
                    >
                      {getInitials(g.name)}
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", gap: "0.15rem" }}>
                      <span style={{ fontWeight: 600 }}>{g.name}</span>
                      <span style={{ fontSize: "0.78rem", color: g.phone ? "hsl(var(--fg2))" : "hsl(var(--error))" }}>
                        <GuestPhoneNumbers guest={g} none="⚠️ Sem contacto" />
                      </span>
                    </div>
                  </div>
                </td>
                <td style={{ padding: "1.25rem 1.5rem" }}>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem", padding: "0.3rem 0.7rem", borderRadius: "999px", fontSize: "0.75rem", fontWeight: 700, background: status.bg, color: status.color, border: status.border }}>
                    {status.label}
                  </span>
                </td>
                <td style={{ padding: "1.25rem 1.5rem" }}>
                  <div style={{ display: "flex", flexDirection: "column", gap: "0.2rem" }}>
                    <span style={{ fontSize: "0.82rem", fontWeight: 600, color: contact.tone === "failed" ? "hsl(var(--error))" : contact.tone === "warn" ? "hsl(var(--warn))" : contact.tone === "ok" ? "hsl(var(--ok))" : "hsl(var(--fg2))" }}>
                      {contact.text}
                    </span>
                    {autoReminder && (
                      <span style={{ fontSize: "0.75rem", fontWeight: 600, color: "hsl(var(--warn))" }}>{autoReminder}</span>
                    )}
                    {autoThankYou && (
                      <span style={{ fontSize: "0.75rem", fontWeight: 600, color: "hsl(var(--fg2))" }}>{autoThankYou}</span>
                    )}
                    {registrySent && (
                      <span style={{ fontSize: "0.75rem", fontWeight: 600, color: "hsl(var(--fg2))" }}>{registrySent}</span>
                    )}
                  </div>
                </td>
                <td style={{ padding: "1.25rem 1.5rem", textAlign: "right" }}>
                  <div style={{ display: "flex", gap: "0.4rem", alignItems: "center", justifyContent: "flex-end" }}>
                    <a
                      href={`/${eventSlug}/${g.slug}`}
                      target="_blank"
                      rel="noreferrer"
                      className="btn btn-ghost"
                      style={{ padding: "0.5rem", borderRadius: "0.75rem", border: "1px solid hsl(var(--border))", display: "flex", alignItems: "center" }}
                      title="Ver convite" aria-label={`Ver o convite de ${g.name}`}
                    >
                      <ExternalLink size={14} />
                    </a>
                    <button
                      type="button"
                      onClick={() => onSend(g)}
                      className="btn"
                      style={{
                        padding: "0.5rem 0.9rem", borderRadius: "0.75rem", border: "none",
                        background: failed ? "hsl(0 72% 42%)" : "hsl(var(--ok-fill))", color: "white", fontSize: "0.78rem", fontWeight: 700,
                        display: "inline-flex", alignItems: "center", gap: "0.35rem",
                      }}
                      title={failed ? "Reenviar (pode corrigir o número)" : "Enviar mensagem"}
                    >
                      {failed ? <RotateCcw size={14} /> : g.phone ? <WhatsAppIcon size={14} /> : <Send size={14} />} {failed ? "Reenviar" : "Enviar"}
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
