"use client";
import { useState } from "react";
import { AlertTriangle, Loader2, Pencil, X } from "lucide-react";
import type { Guest } from "@/lib/invitations";
import { getMessagePreview } from "@/lib/invitations";
import { resolveTemplateForGuest, type MessageTemplates } from "@/lib/guests/messageTemplates";
import { WhatsAppIcon } from "@/components/dashboard/guests/GuestTableRow";
import MessagePhonePreview from "./MessagePhonePreview";
import Portal from "@/components/ui/Portal";

interface SendMessageModalProps {
  guest: Guest;
  eventSlug: string;
  templates: MessageTemplates;
  coupleNames?: string;
  /** Whether "with the image invite" starts ticked (Invitation.sendInviteImage). */
  defaultWithImage?: boolean;
  onClose: () => void;
  onSend: (guest: Guest, channel: "WHATSAPP", message: string, withImage: boolean) => Promise<boolean>;
  /** Opens the guest's own dialog, where the number is fixed (shown when the
   * last send failed or there's no number). */
  onEditGuest?: () => void;
}

/** Single-guest send: always previews the actual, context-aware message
 * before dispatching — replacing the old one-click "send whatever the
 * invite template says" button that ignored the guest's real status. */
export default function SendMessageModal({ guest, eventSlug, templates, coupleNames = "", defaultWithImage = false, onClose, onSend, onEditGuest }: SendMessageModalProps) {
  const template = resolveTemplateForGuest(guest, templates);
  const defaultMessage =
    typeof window !== "undefined"
      ? getMessagePreview(template, guest.name, guest.slug ?? "", window.location.origin, eventSlug, coupleNames, guest.companionNames ?? null)
      : template;

  const [message, setMessage] = useState(defaultMessage);
  const [withImage, setWithImage] = useState(defaultWithImage);
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const hasPhone = !!guest.phone;
  const lastFailed = guest.lastMessageStatus === "FAILED";
  const editGuestButton = onEditGuest && (
    <button type="button" className="guest-bulk-link" onClick={onEditGuest} style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem", marginTop: "0.4rem", fontSize: "0.82rem" }}>
      <Pencil size={12} /> Editar convidado
    </button>
  );

  const handleSend = async () => {
    setErrorMsg(null);
    setSending(true);
    try {
      const ok = await onSend(guest, "WHATSAPP", message, withImage);
      if (ok) {
        onClose();
      } else {
        setErrorMsg("Erro ao enviar mensagem por WhatsApp.");
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <Portal>
      <div
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 350,
          background: "rgba(0,0,0,0.6)",
          backdropFilter: "blur(6px)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "1rem",
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${lastFailed ? "Reenviar" : "Enviar"} mensagem a ${guest.name}`}
          className="modal-container anim-up"
          style={{
            background: "hsl(var(--card))",
            border: "1px solid hsl(var(--border))",
            borderRadius: "1.75rem",
            padding: "1.75rem",
            maxWidth: 480,
            width: "100%",
            maxHeight: "90vh",
            overflowY: "auto",
            display: "flex",
            flexDirection: "column",
            gap: "1.25rem",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <h4 style={{ margin: 0, fontWeight: 700, fontSize: "1.05rem" }}>{lastFailed ? "Reenviar" : "Enviar"} para {guest.name}</h4>
            <button
              type="button"
              onClick={onClose}
              style={{
                background: "hsl(var(--card2))",
                border: "1px solid hsl(var(--border))",
                borderRadius: "50%",
                width: "2rem",
                height: "2rem",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "hsl(var(--fg2))",
              }}
            >
              <X size={14} />
            </button>
          </div>

          {lastFailed && hasPhone && (
            <div style={{ display: "flex", gap: "0.6rem", alignItems: "flex-start", padding: "0.75rem 0.9rem", borderRadius: "1rem", border: "1px solid hsl(350 75% 55% / 0.3)", background: "hsl(350 75% 55% / 0.06)", fontSize: "0.84rem", lineHeight: 1.45 }}>
              <AlertTriangle size={16} style={{ color: "hsl(350 75% 55%)", flexShrink: 0, marginTop: "0.1rem" }} />
              <span>O último envio para <strong>{guest.phone}</strong> não chegou. Se o número estiver errado ou sem WhatsApp, corrija-o no convidado antes de reenviar.
                {editGuestButton && <span style={{ display: "block" }}>{editGuestButton}</span>}
              </span>
            </div>
          )}

          {!hasPhone && (
            <div style={{ color: "hsl(0 80% 60%)", fontSize: "0.85rem", fontWeight: 600 }}>
              ⚠️ Este convidado não tem telemóvel configurado.
              {editGuestButton && <span style={{ display: "block" }}>{editGuestButton}</span>}
            </div>
          )}

          <div className="field" style={{ margin: 0 }}>
            <label className="label">Texto da mensagem (só para este envio)</label>
            <textarea
              className="input"
              rows={4}
              style={{ borderRadius: "1rem", width: "100%", fontFamily: "var(--font)", resize: "vertical", boxSizing: "border-box" }}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
          </div>

          <label style={{ display: "flex", alignItems: "flex-start", gap: "0.6rem", cursor: "pointer", fontSize: "0.88rem", lineHeight: 1.4 }}>
            <input type="checkbox" checked={withImage} onChange={(e) => setWithImage(e.target.checked)} style={{ marginTop: "0.2rem", width: 16, height: 16, accentColor: "hsl(var(--p))" }} />
            <span>
              <strong>Com o convite em imagem</strong>
              <span style={{ display: "block", color: "hsl(var(--fg2))", fontSize: "0.78rem" }}>O texto vai como legenda da imagem, personalizada para {guest.name}.</span>
            </span>
          </label>
          {withImage && (
            <a href={`/api/guests/${encodeURIComponent(guest.id)}/invite-image?format=png&inline=1`} target="_blank" rel="noopener noreferrer" aria-label="Ver o convite em imagem em tamanho real" style={{ display: "block", width: 140, aspectRatio: "4 / 5", margin: "0 auto", borderRadius: "0.6rem", overflow: "hidden", border: "1px solid hsl(var(--border))", background: "hsl(var(--card2))" }}>
              <img src={`/api/guests/${encodeURIComponent(guest.id)}/invite-image?format=png&inline=1`} alt={`Convite em imagem para ${guest.name}`} data-testid="send-invite-image-preview" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            </a>
          )}

          <MessagePhonePreview guestName={guest.name} message={message} />

          {errorMsg && (
            <div style={{ color: "hsl(0 80% 60%)", fontSize: "0.82rem", fontWeight: 600 }}>{errorMsg}</div>
          )}

          <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
            <button
              type="button"
              disabled={!hasPhone || sending}
              onClick={handleSend}
              className="btn"
              style={{
                flex: 1,
                minWidth: 160,
                background: "#25D366",
                color: "white",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "0.5rem",
                opacity: !hasPhone ? 0.5 : 1,
              }}
            >
              {sending ? <Loader2 className="spin" size={18} /> : <WhatsAppIcon size={18} />}
              WhatsApp
            </button>
          </div>
        </div>
      </div>
    </Portal>
  );
}
