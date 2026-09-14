"use client";
import Link from "next/link";
import { type Invitation, type Message } from "@/lib/invitations";

interface GuestbookWidgetProps {
  inv: Invitation;
  invitationId: string;
  messages: Message[];
}

export default function GuestbookWidget({ inv, invitationId, messages }: GuestbookWidgetProps) {
  const totalMessages = messages.length;
  const pendingMessages = messages.filter(m => !m.approved);
  const pendingCount = pendingMessages.length;
  const hasPending = inv.requireMessageModeration && pendingCount > 0;

  const getGuestbookLabel = () => {
    if (hasPending) {
      return {
        emoji: "⚖️",
        title: "Moderação Pendente",
        desc: `Tem ${pendingCount} ${pendingCount === 1 ? "felicitação pendente" : "felitações pendentes"} para moderação. Aprove-as para que os outros convidados as vejam!`
      };
    }
    if (totalMessages === 0) {
      return {
        emoji: "✉️",
        title: "Mural Sem Mensagens",
        desc: "Ainda não recebeu mensagens dos seus convidados. Partilhe o link do convite para começar a receber felicitações!"
      };
    }
    if (totalMessages < 5) {
      return {
        emoji: "💖",
        title: "Primeiras Mensagens Recebidas!",
        desc: `Já recebeu ${totalMessages} ${totalMessages === 1 ? "felicitação cheia" : "felicitações cheias"} de amor dos seus convidados. Acompanhe a energia do altar!`
      };
    }
    return {
      emoji: "🎉",
      title: "Mural Popular!",
      desc: `Incrível! O vosso mural já conta com ${totalMessages} mensagens de felicitações. O amor está no ar!`
    };
  };

  const { emoji, title, desc } = getGuestbookLabel();
  const widgetColor = hasPending ? "hsl(45 90% 50%)" : totalMessages > 0 ? "hsl(340 80% 50%)" : "hsl(var(--p))";

  return (
    <div style={{
      background: "linear-gradient(135deg, hsl(var(--card)/0.85), hsl(var(--bg2)/0.85))",
      backdropFilter: "blur(24px)",
      WebkitBackdropFilter: "blur(24px)",
      border: `1px solid ${hasPending ? "hsl(45 90% 50%/0.3)" : "hsl(var(--border))"}`,
      borderRadius: "1.75rem",
      padding: "1.75rem 2rem",
      marginBottom: "2.5rem",
      display: "flex",
      alignItems: "center",
      gap: "2rem",
      flexWrap: "wrap"
    }}>
      {/* Message Bubbles SVG Icon */}
      <div style={{ position: "relative", width: 70, height: 70, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <svg viewBox="0 0 64 64" style={{ width: "100%", height: "100%", fill: "none", stroke: widgetColor, strokeWidth: "3", strokeLinecap: "round", strokeLinejoin: "round", transition: "stroke 0.3s ease" }}>
          {/* Left speech bubble */}
          <path d="M42,20 C42,10 32,10 24,10 C14,10 8,16 8,24 C8,29 11,33 14,35 L12,44 L22,40 C24,40 24,40 25,40" />
          {/* Right speech bubble */}
          <path d="M22,34 C22,42 30,44 38,44 C46,44 52,40 54,34 C55,31 56,29 56,26 C56,18 48,18 42,18" fill="none" strokeWidth="3" />

          {/* Heart in bubble */}
          <path d="M38,27 C36,25 36,22 38,20 C40,19 41,21 41,21 C41,21 42,19 44,20 C46,22 46,25 44,27 L41,30 Z" fill={widgetColor} stroke="none" />
        </svg>
        {/* Glow count badge */}
        <div style={{ position: "absolute", bottom: -2, right: -2, background: widgetColor, color: "white", borderRadius: "999px", padding: "0.15rem 0.5rem", fontSize: "0.68rem", fontWeight: 800, border: "2px solid hsl(var(--card))", transition: "background 0.3s ease" }}>
          {totalMessages}
        </div>
      </div>

      {/* Text info */}
      <div style={{ flex: 1, minWidth: 200 }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.35rem" }}>
          <span style={{ fontSize: "0.7rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: widgetColor }}>
            Mural de Felicitações
          </span>
          {hasPending && (
            <span style={{ fontSize: "0.65rem", fontWeight: 800, color: "white", background: "hsl(45 90% 45%)", padding: "0.08rem 0.45rem", borderRadius: "999px", textTransform: "uppercase" }}>
              Moderação necessária
            </span>
          )}
        </div>
        <h4 style={{ fontFamily: "var(--serif)", fontSize: "1.1rem", fontWeight: 700, marginBottom: "0.25rem" }}>
          {emoji} {title}
        </h4>
        <p style={{ color: "hsl(var(--fg2))", fontSize: "0.82rem", lineHeight: 1.5 }}>{desc}</p>
      </div>

      {/* Action button */}
      <div style={{ flexShrink: 0 }}>
        <Link
          href={`/dashboard/${invitationId}/messages`}
          className="btn hover-scale"
          style={{
            padding: "0.5rem 1.25rem",
            fontSize: "0.8rem",
            fontWeight: 700,
            color: "white",
            background: `linear-gradient(135deg, ${widgetColor}, hsl(var(--p2)))`,
            border: "none",
            borderRadius: "999px",
            boxShadow: `0 4px 12px ${widgetColor}20`,
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: "0.25rem",
            textDecoration: "none"
          }}
        >
          Ver Mural →
        </Link>
      </div>
    </div>
  );
}
