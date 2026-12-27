"use client";
import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Loader2, Pencil, X } from "lucide-react";
import type { Guest } from "@/lib/invitations";
import { displayPhone, guestPhones } from "@/lib/guest-phones";
import { WhatsAppIcon } from "@/components/dashboard/guests/GuestTableRow";
import MessagePhonePreview from "./MessagePhonePreview";
import Portal from "@/components/ui/Portal";
import { useDialogA11y } from "@/hooks/useDialogA11y";

interface SendMessageModalProps {
  guest: Guest;
  onClose: () => void;
  onSend: (guest: Guest) => Promise<boolean>;
  /** Opens the guest's own dialog, where the number is fixed (shown when the
   * last send failed or there's no number). */
  onEditGuest?: () => void;
}

interface TemplatePreview {
  name: string;
  preview: string;
  imageHeader: boolean;
}

/** Single-guest WhatsApp send: shows the approved template that fits the
 * guest right now (invitation, reminder or the day's details), exactly as
 * it will go (GET /api/guests/[id]/whatsapp-preview), before sending it. */
export default function SendMessageModal({ guest, onClose, onSend, onEditGuest }: SendMessageModalProps) {
  // undefined while loading, null for a guest no template fits (declined).
  const [template, setTemplate] = useState<TemplatePreview | null | undefined>(undefined);
  const [loadFailed, setLoadFailed] = useState(false);
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  useDialogA11y(dialogRef, true, sending ? undefined : onClose);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/guests/${encodeURIComponent(guest.id)}/whatsapp-preview`)
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
      .then((data: { template: TemplatePreview | null }) => { if (!cancelled) setTemplate(data.template); })
      .catch(() => { if (!cancelled) setLoadFailed(true); });
    return () => { cancelled = true; };
  }, [guest.id]);

  const phones = guestPhones(guest);
  const hasPhone = phones.length > 0;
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
      const ok = await onSend(guest);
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
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-label={`${lastFailed ? "Reenviar" : "Enviar"} mensagem a ${guest.name}`}
          tabIndex={-1}
          className="modal-container anim-up"
          style={{
            outline: "none",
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
            <h2 style={{ margin: 0, fontWeight: 700, fontSize: "1.05rem" }}>{lastFailed ? "Reenviar" : "Enviar"} para {guest.name}</h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar"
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
              <span>O último envio para <strong>{phones.map(displayPhone).join(" e ")}</strong> não chegou. {phones.length > 1 ? "Se os números estiverem errados ou sem WhatsApp, corrija-os" : "Se o número estiver errado ou sem WhatsApp, corrija-o"} no convidado antes de reenviar.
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

          {template === undefined && !loadFailed && (
            <p role="status" style={{ margin: 0, fontSize: "0.85rem", color: "hsl(var(--fg2))", display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <Loader2 className="spin" size={16} /> A preparar a mensagem…
            </p>
          )}
          {loadFailed && (
            <div style={{ color: "hsl(0 80% 60%)", fontSize: "0.85rem", fontWeight: 600 }}>Não foi possível preparar a mensagem. Tente novamente.</div>
          )}
          {template === null && (
            <div style={{ fontSize: "0.85rem", color: "hsl(var(--fg2))" }}>
              {guest.name} recusou o convite e não há um modelo aprovado do WhatsApp para lhe enviar.
            </div>
          )}
          {template && (
            <>
              {template.imageHeader && (
                <img
                  src={`/api/guests/${encodeURIComponent(guest.id)}/whatsapp-preview?image=1`}
                  alt={`Convite em imagem para ${guest.name}`}
                  data-testid="send-invite-image-preview"
                  style={{ display: "block", width: "100%", aspectRatio: "1200 / 628", objectFit: "cover", borderRadius: "0.75rem", border: "1px solid hsl(var(--border))", background: "hsl(var(--card2))" }}
                />
              )}
              <MessagePhonePreview guestName={guest.name} message={template.preview} />
              <p style={{ margin: 0, fontSize: "0.75rem", color: "hsl(var(--fg2))" }}>
                Vai com o modelo aprovado pela Meta «{template.name}»{phones.length > 1 && <>, para os dois números: {phones.map(displayPhone).join(" e ")}</>}.
              </p>
            </>
          )}

          {errorMsg && (
            <div style={{ color: "hsl(0 80% 60%)", fontSize: "0.82rem", fontWeight: 600 }}>{errorMsg}</div>
          )}

          <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
            <button
              type="button"
              disabled={!hasPhone || sending || !template}
              onClick={handleSend}
              className="btn"
              style={{
                flex: 1,
                minWidth: 160,
                background: "hsl(var(--ok-fill))",
                color: "white",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "0.5rem",
                opacity: !hasPhone || !template ? 0.5 : 1,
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
