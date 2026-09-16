"use client";
import { useState } from "react";
import { Loader2, Send, X } from "lucide-react";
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
  onClose: () => void;
  onSend: (guest: Guest, channel: "WHATSAPP" | "SMS", message: string) => Promise<boolean>;
}

/** Single-guest send: always previews the actual, context-aware message
 * before dispatching — replacing the old one-click "send whatever the
 * invite template says" button that ignored the guest's real status. */
export default function SendMessageModal({ guest, eventSlug, templates, coupleNames = "", onClose, onSend }: SendMessageModalProps) {
  const template = resolveTemplateForGuest(guest, templates);
  const defaultMessage =
    typeof window !== "undefined"
      ? getMessagePreview(template, guest.name, guest.slug ?? "", window.location.origin, eventSlug, coupleNames, guest.count)
      : template;

  const [message, setMessage] = useState(defaultMessage);
  const [sendingChannel, setSendingChannel] = useState<"WHATSAPP" | "SMS" | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const hasPhone = !!guest.phone;

  const handleSend = async (channel: "WHATSAPP" | "SMS") => {
    setErrorMsg(null);
    setSendingChannel(channel);
    try {
      const ok = await onSend(guest, channel, message);
      if (ok) {
        onClose();
      } else {
        setErrorMsg(`Erro ao enviar mensagem por ${channel === "WHATSAPP" ? "WhatsApp" : "SMS"}.`);
      }
    } finally {
      setSendingChannel(null);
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
            <h4 style={{ margin: 0, fontWeight: 700, fontSize: "1.05rem" }}>Enviar para {guest.name}</h4>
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

          {!hasPhone && (
            <div style={{ color: "hsl(0 80% 60%)", fontSize: "0.85rem", fontWeight: 600 }}>
              ⚠️ Este convidado não tem telemóvel configurado.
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

          <MessagePhonePreview guestName={guest.name} message={message} />

          {errorMsg && (
            <div style={{ color: "hsl(0 80% 60%)", fontSize: "0.82rem", fontWeight: 600 }}>{errorMsg}</div>
          )}

          <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
            <button
              type="button"
              disabled={!hasPhone || sendingChannel !== null}
              onClick={() => handleSend("WHATSAPP")}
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
              {sendingChannel === "WHATSAPP" ? <Loader2 className="spin" size={18} /> : <WhatsAppIcon size={18} />}
              WhatsApp
            </button>
            <button
              type="button"
              disabled={!hasPhone || sendingChannel !== null}
              onClick={() => handleSend("SMS")}
              className="btn btn-primary"
              style={{
                flex: 1,
                minWidth: 160,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "0.5rem",
                opacity: !hasPhone ? 0.5 : 1,
              }}
            >
              {sendingChannel === "SMS" ? <Loader2 className="spin" size={18} /> : <Send size={18} />}
              SMS
            </button>
          </div>
        </div>
      </div>
    </Portal>
  );
}
