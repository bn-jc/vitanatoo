"use client";
import { useEffect, useState } from "react";
import { Send } from "lucide-react";
import { getQueuedRsvpReplies, sendQueuedRsvpReplies, type QueuedRsvpReply } from "@/lib/invitations";
import type { IntegrationState } from "@/lib/integrations";

/** How often to look again while the replies go out (they're paced, so slowly). */
const POLL_MS = 30_000;

function namesLine(replies: QueuedRsvpReply[]): string {
  const names = replies.slice(0, 3).map((r) => r.guestName);
  const more = replies.length - names.length;
  return more > 0 ? `${names.join(", ")} e mais ${more}` : names.join(", ").replace(/, ([^,]*)$/, " e $1");
}

/**
 * Shown at the top of the Messages tab while replies to guests' RSVPs wait
 * for WhatsApp (src/lib/rsvp-reply-queue.ts): who's waiting, and, once
 * WhatsApp is connected again, a button to send them now rather than wait
 * for the next automatic run. Nothing when none wait.
 */
export default function RsvpReplyQueueNotice({ invitationId, whatsAppState, sendingStarted = false }: {
  invitationId: string;
  whatsAppState: IntegrationState | null;
  /** The page just queued replies and the server started sending them. */
  sendingStarted?: boolean;
}) {
  const [replies, setReplies] = useState<QueuedRsvpReply[]>([]);
  const [sending, setSending] = useState(sendingStarted);
  const [refused, setRefused] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const load = () => getQueuedRsvpReplies(invitationId).then((r) => {
      if (cancelled) return;
      setReplies(r);
      if (r.length === 0) setSending(false);
    });
    load();
    const id = sending ? setInterval(load, POLL_MS) : undefined;
    return () => { cancelled = true; clearInterval(id); };
  }, [invitationId, sending]);

  if (replies.length === 0) return null;

  const connected = whatsAppState === "connected";
  const count = replies.length === 1 ? "1 resposta a quem respondeu ao convite está" : `${replies.length} respostas a quem respondeu ao convite estão`;

  const handleSend = async () => {
    setRefused(false);
    const ok = await sendQueuedRsvpReplies(invitationId);
    if (ok) setSending(true);
    else setRefused(true);
  };

  let status: string;
  if (sending) status = "A enviar, com pausas entre mensagens, para o WhatsApp não bloquear o número. Pode sair desta página.";
  else if (refused || !connected) status = "Saem sozinhas, com pausas entre mensagens, quando o WhatsApp voltar a estar ligado.";
  else status = "O WhatsApp está ligado outra vez: saem sozinhas em breve, ou envie-as já.";

  return (
    <div
      role="note"
      style={{
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        gap: "0.5rem 1rem",
        padding: "0.85rem 1.1rem",
        borderRadius: "1rem",
        border: "1px solid hsl(45 90% 50% / 0.35)",
        background: "hsl(45 90% 50% / 0.08)",
        fontSize: "0.82rem",
        lineHeight: 1.45,
      }}
    >
      <span style={{ flex: "1 1 16rem", minWidth: 0 }}>
        📥 {count} à espera do WhatsApp ({namesLine(replies)}). {status}
      </span>
      {connected && !sending && (
        <button type="button" className="btn btn-primary" onClick={handleSend} style={{ color: "white", whiteSpace: "nowrap" }}>
          <Send size={14} /> Enviar agora
        </button>
      )}
    </div>
  );
}
