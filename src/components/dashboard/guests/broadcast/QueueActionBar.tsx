"use client";
import { X, ChevronRight, Send, Loader2 } from "lucide-react";
import type { Guest } from "@/lib/invitations";
import { WhatsAppIcon } from "@/components/dashboard/guests/GuestTableRow";

const CONFETTI_PARTICLES = [
  { tx: "-45px", ty: "-55px", c: "#FFD700", d: "0s" },
  { tx: "45px", ty: "-55px", c: "#FF6B6B", d: "0.04s" },
  { tx: "-60px", ty: "0px", c: "#25D366", d: "0.02s" },
  { tx: "60px", ty: "0px", c: "#4FC3F7", d: "0.05s" },
  { tx: "-35px", ty: "48px", c: "#A78BFA", d: "0.01s" },
  { tx: "35px", ty: "48px", c: "#F472B6", d: "0.03s" },
  { tx: "0px", ty: "-65px", c: "#34D399", d: "0.02s" },
  { tx: "0px", ty: "58px", c: "#FB923C", d: "0.04s" },
];

interface QueueActionBarProps {
  guest: Guest;
  sendingSMS: boolean;
  sendingWhatsApp: boolean;
  confettiGuestId: string | null;
  handleBroadcastWhatsAppShare: (g: Guest) => void | Promise<void>;
  handleBroadcastSMSSend: (g: Guest) => void | Promise<void>;
  isShared: boolean;
  markAsShared: (guestId: string) => void;
  unmarkAsShared: (guestId: string) => void;
  onSuccess: (message: string) => void;
  startAutoAdvance: () => void;
  onSkip: () => void;
  skipDisabled: boolean;
}

export default function QueueActionBar({
  guest,
  sendingSMS,
  sendingWhatsApp,
  confettiGuestId,
  handleBroadcastWhatsAppShare,
  handleBroadcastSMSSend,
  isShared,
  markAsShared,
  unmarkAsShared,
  onSuccess,
  startAutoAdvance,
  onSkip,
  skipDisabled,
}: QueueActionBarProps) {
  const showConfetti = confettiGuestId === guest.id;

  return (
    <div
      className="queue-actions-row"
      style={{
        display: "flex",
        gap: "1rem",
        flexWrap: "wrap",
        borderTop: "1px solid hsl(var(--border))",
        paddingTop: "1.5rem",
        marginTop: "0.5rem",
      }}
    >
      {/* WhatsApp button with confetti burst */}
      <div style={{ position: "relative", flex: 1, minWidth: "200px", display: "flex", alignItems: "stretch" }}>
        <button
          type="button"
          disabled={sendingWhatsApp}
          onClick={() => handleBroadcastWhatsAppShare(guest)}
          className="btn queue-action-btn"
          style={{
            background: "#25D366",
            color: "white",
            width: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "0.5rem",
            boxShadow: showConfetti
              ? "0 4px 28px rgba(37, 211, 102, 0.65)"
              : "0 4px 14px rgba(37, 211, 102, 0.3)",
            transition: "box-shadow 0.3s ease",
          }}
        >
          {sendingWhatsApp ? <Loader2 className="spin" size={20} /> : <WhatsAppIcon size={20} />}
          Enviar pelo WhatsApp
        </button>
        {showConfetti &&
          CONFETTI_PARTICLES.map((p, i) => (
            <span
              key={i}
              style={{
                position: "absolute",
                left: "50%",
                top: "50%",
                width: 9,
                height: 9,
                borderRadius: "50%",
                background: p.c,
                animation: `confettiBurst 0.75s ease-out ${p.d} forwards`,
                pointerEvents: "none",
                ["--tx" as string]: p.tx,
                ["--ty" as string]: p.ty,
              }}
            />
          ))}
      </div>

      {/* SMS button */}
      <div style={{ position: "relative", flex: 1, minWidth: "200px", display: "flex", alignItems: "stretch" }}>
        <button
          type="button"
          disabled={sendingSMS}
          onClick={() => handleBroadcastSMSSend(guest)}
          className="btn queue-action-btn btn-primary"
          style={{
            width: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "0.5rem",
            boxShadow: showConfetti ? "0 4px 28px hsl(var(--p)/0.65)" : "0 4px 14px hsl(var(--p)/0.3)",
            transition: "box-shadow 0.3s ease",
          }}
        >
          {sendingSMS ? <Loader2 className="spin" size={20} /> : <Send size={20} />}
          Enviar por SMS
        </button>
      </div>

      {isShared ? (
        <button
          type="button"
          onClick={() => {
            unmarkAsShared(guest.id);
            onSuccess(`${guest.name} desmarcado como enviado!`);
          }}
          className="btn btn-ghost queue-action-btn"
          style={{
            flex: 1,
            minWidth: "160px",
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "0.5rem",
            color: "hsl(var(--fg2)/0.65)",
          }}
        >
          <X size={16} /> Marcar como Não Enviado
        </button>
      ) : (
        <button
          type="button"
          onClick={() => {
            markAsShared(guest.id);
            onSuccess(`${guest.name} marcado como enviado!`);
            startAutoAdvance();
          }}
          className="btn btn-ghost queue-action-btn"
          style={{
            flex: 1,
            minWidth: "160px",
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "0.5rem",
          }}
        >
          Marcar como Enviado
        </button>
      )}

      <button
        type="button"
        onClick={onSkip}
        disabled={skipDisabled}
        className="btn btn-ghost queue-action-btn"
        style={{
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          gap: "0.4rem",
          flexShrink: 0,
          padding: "0.75rem 1.1rem",
          color: "hsl(var(--fg2))",
        }}
        title="Saltar este convidado"
      >
        <ChevronRight size={16} /> Saltar
      </button>
    </div>
  );
}
