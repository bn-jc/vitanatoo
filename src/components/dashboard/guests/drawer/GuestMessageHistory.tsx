"use client";
import { Loader2 } from "lucide-react";
import type { SentMessage } from "@/lib/invitations";
import { displayPhone } from "@/lib/guest-phones";
import { mergeSends } from "@/lib/guests/messageHistory";
import { renderFormattedText } from "@/lib/richText";

/** The drawer's "Histórico" tab: every message sent to the guest, WhatsApp on the right, by hand on the left. */
export default function GuestMessageHistory({ logs, loading }: { logs: SentMessage[]; loading: boolean }) {
  if (loading) {
    return (
      <div>
        <div style={{ display: "flex", justifyContent: "center", padding: "2rem" }}>
          <Loader2 size={24} className="spin" style={{ color: "hsl(var(--p))" }} />
        </div>
      </div>
    );
  }
  if (logs.length === 0) {
    return (
      <div>
        <div style={{
          padding: "2.5rem 1rem", textAlign: "center", borderRadius: "1rem",
          background: "hsl(var(--fg)/0.01)", border: "1px dashed hsl(var(--border))",
          color: "hsl(var(--fg2)/0.6)", fontSize: "0.85rem",
        }}>
          Nenhuma mensagem enviada para este convidado.
        </div>
      </div>
    );
  }
  return (
    <div>
      <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
        {mergeSends(logs).map((log) => {
          const date = new Date(log.createdAt);
          const isWA = log.channel === "WHATSAPP";
          return (
            <div key={log.id} style={{ display: "flex", flexDirection: "column", alignItems: isWA ? "flex-end" : "flex-start", width: "100%" }}>
              <div style={{ display: "flex", flexWrap: "wrap", justifyContent: isWA ? "flex-end" : "flex-start", alignItems: "center", gap: "0.4rem", fontSize: "0.72rem", color: "hsl(var(--fg2))", marginBottom: "0.25rem", padding: "0 0.25rem" }}>
                <span>{isWA ? "🟢 WhatsApp" : "📝 Manual"}</span>
                <span>•</span>
                <span>{date.toLocaleDateString()} {date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                {log.numbers.length > 1 ? log.numbers.map((n) => (
                  <span key={n.recipient} style={{ color: n.status === "SENT" ? "hsl(var(--ok))" : "hsl(var(--error))", fontWeight: 700, whiteSpace: "nowrap" }}>
                    {n.status === "SENT" ? "✓" : "❌"} {displayPhone(n.recipient)}{n.status === "SENT" ? "" : " falhou"}
                  </span>
                )) : log.status === "SENT" ? (
                  <span style={{ color: "hsl(var(--ok))", fontWeight: 700 }}>✓ Enviada</span>
                ) : (
                  <span style={{ color: "hsl(0 80% 60%)", fontWeight: 700 }}>❌ Falhou</span>
                )}
              </div>
              <div style={{
                background: isWA ? "hsl(var(--ok) / 0.07)" : "hsl(var(--p)/0.06)",
                border: isWA ? "1px solid hsl(var(--ok) / 0.15)" : "1px solid hsl(var(--p)/0.15)",
                borderRadius: isWA ? "12px 12px 0 12px" : "12px 12px 12px 0",
                padding: "0.85rem 1rem", fontSize: "0.84rem", color: "hsl(var(--fg))",
                maxWidth: "85%", lineHeight: 1.45, whiteSpace: "pre-wrap", wordBreak: "break-word",
              }}>
                {renderFormattedText(log.message, "whatsapp")}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
