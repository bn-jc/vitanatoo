import Link from "next/link";
import { MessageSquare } from "lucide-react";
import type { Invitation, Message } from "@/lib/invitations";

interface GuestbookWidgetProps {
  inv: Invitation;
  id: string;
  messages: Message[];
}

export default function GuestbookWidget({ inv, id, messages }: GuestbookWidgetProps) {
  const totalMessages = messages.length;
  const pendingCount = messages.filter(m => !m.approved).length;
  const hasPending = inv.requireMessageModeration && pendingCount > 0;

  const desc = hasPending
    ? `${pendingCount} ${pendingCount === 1 ? "felicitação pendente" : "felicitações pendentes"} de moderação.`
    : totalMessages === 0
    ? "Ainda não recebeu mensagens dos convidados."
    : `${totalMessages} ${totalMessages === 1 ? "mensagem recebida" : "mensagens recebidas"}.`;

  return (
    <div className="guestbook-widget glass">
      <div className="guestbook-widget-icon">
        <div style={{ width: 48, height: 48, borderRadius: "50%", background: "hsl(var(--p)/0.1)", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <MessageSquare size={22} style={{ color: "hsl(var(--p))" }} />
        </div>
        <div className="guestbook-widget-count" style={{ background: "hsl(var(--p))" }}>
          {totalMessages}
        </div>
      </div>

      <div style={{ flex: 1, minWidth: 200 }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.35rem" }}>
          <span style={{ fontSize: "0.7rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: "hsl(var(--p))" }}>
            Mural de Felicitações
          </span>
          {hasPending && (
            <span style={{ fontSize: "0.65rem", fontWeight: 800, color: "white", background: "hsl(45 90% 45%)", padding: "0.08rem 0.45rem", borderRadius: "999px", textTransform: "uppercase" }}>
              Moderação necessária
            </span>
          )}
        </div>
        <p style={{ color: "hsl(var(--fg2))", fontSize: "0.85rem", lineHeight: 1.5, margin: 0 }}>{desc}</p>
      </div>

      <div style={{ flexShrink: 0 }}>
        <Link href={`/dashboard/${id}/messages`} className="btn btn-ghost" style={{ padding: "0.5rem 1.1rem", fontSize: "0.8rem" }}>
          Ver Mural
        </Link>
      </div>
    </div>
  );
}
