"use client";
import { Gift, Heart, Loader2, X } from "lucide-react";
import { WhatsAppIcon } from "@/components/dashboard/guests/GuestTableRow";

interface MessageSelectionToolbarProps {
  count: number;
  /** On the free plan nothing is sent in bulk: each guest has their own "Enviar". */
  byHandOnly?: boolean;
  whatsappEligibleCount: number;
  onSendWhatsApp: () => void;
  onMarkManual: () => void;
  markingManual: boolean;
  /** Resends the selected guests the reply to their answer (the Confirmados list only). */
  onResendConfirmation?: () => void;
  resendingConfirmation?: boolean;
  /** Sends the selected guests who haven't answered the invitation again,
   * instead of the reminder (the Já receberam/Abriram lists only). */
  onResendInvite?: () => void;
  resendInviteCount?: number;
  /** Sends the selected guests the gift-list message. */
  onSendRegistry?: () => void;
  registryCount?: number;
  /** Sends the selected guests the post-wedding thank-you (the Confirmados list only). */
  onSendThankYou?: () => void;
  thankYouCount?: number;
  /** False before the wedding day: the thank-you can't go yet. */
  thankYouOpen?: boolean;
  onClear: () => void;
}

/** Bulk actions only cover WhatsApp (a real server-side dispatch that can
 * genuinely be automated to many recipients) and marking as manually
 * contacted. */
export default function MessageSelectionToolbar({
  count,
  byHandOnly = false,
  whatsappEligibleCount,
  onSendWhatsApp,
  onMarkManual,
  markingManual,
  onResendConfirmation,
  resendingConfirmation = false,
  onResendInvite,
  resendInviteCount = 0,
  onSendRegistry,
  registryCount = 0,
  onSendThankYou,
  thankYouCount = 0,
  thankYouOpen = true,
  onClear,
}: MessageSelectionToolbarProps) {
  if (count === 0) return null;

  return (
    <div
      className="msg-selection-bar"
      style={{
        position: "sticky",
        bottom: "1rem",
        zIndex: 20,
        marginTop: "1rem",
        padding: "0.9rem 1.25rem",
        borderRadius: "1.25rem",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "1rem",
        flexWrap: "wrap",
        background: "hsl(var(--card))",
        boxShadow: "0 10px 40px rgba(0,0,0,0.15)",
        border: "1px solid hsl(var(--border))",
      }}
    >
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "0.25rem 0.6rem" }}>
        <span style={{ fontWeight: 700, fontSize: "0.9rem" }}>{count} selecionado{count > 1 ? "s" : ""}</span>
        {/* Why the buttons' numbers are smaller than this one. */}
        {count > whatsappEligibleCount && <span style={{ fontSize: "0.85rem", color: "hsl(var(--fg2))" }}>{count - whatsappEligibleCount} sem telemóvel</span>}
        <button type="button" onClick={onClear} className="btn btn-ghost btn-sm" style={{ display: "inline-flex", alignItems: "center", gap: "0.25rem" }}>
          <X size={12} /> Limpar
        </button>
      </div>
      <div className="msg-selection-actions" style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap" }}>
        <button
          type="button"
          onClick={onMarkManual}
          disabled={markingManual}
          className="btn btn-ghost"
          style={{ fontSize: "0.82rem", fontWeight: 600, display: "inline-flex", alignItems: "center", gap: "0.4rem" }}
        >
          {markingManual && <Loader2 className="spin" size={14} />} Marcar como contactado
        </button>
        {!byHandOnly && onResendConfirmation && (
          <button
            type="button"
            onClick={onResendConfirmation}
            disabled={resendingConfirmation || whatsappEligibleCount === 0}
            className="btn btn-ghost"
            style={{ fontSize: "0.82rem", fontWeight: 600, display: "inline-flex", alignItems: "center", gap: "0.4rem" }}
            title="Envia outra vez a confirmação (com o cartão) que receberam quando confirmaram"
          >
            {resendingConfirmation && <Loader2 className="spin" size={14} />} Reenviar confirmação ({whatsappEligibleCount})
          </button>
        )}
        {!byHandOnly && onResendInvite && (
          <button
            type="button"
            onClick={onResendInvite}
            disabled={resendInviteCount === 0}
            className="btn btn-ghost"
            style={{ fontSize: "0.82rem", fontWeight: 600, display: "inline-flex", alignItems: "center", gap: "0.4rem" }}
            title="Envia outra vez o convite, com a imagem e os botões para responder, em vez do lembrete"
          >
            Reenviar convite ({resendInviteCount})
          </button>
        )}
        {!byHandOnly && onSendRegistry && (
          <button
            type="button"
            onClick={onSendRegistry}
            disabled={registryCount === 0}
            className="btn btn-ghost"
            style={{ fontSize: "0.82rem", fontWeight: 600, display: "inline-flex", alignItems: "center", gap: "0.4rem" }}
            title="Avisa que a lista de presentes já está disponível, a quem confirmou ou já recebeu o convite e ainda não a recebeu"
          >
            <Gift size={14} /> Lista de presentes ({registryCount})
          </button>
        )}
        {!byHandOnly && onSendThankYou && (
          <button
            type="button"
            onClick={onSendThankYou}
            disabled={!thankYouOpen || thankYouCount === 0}
            className="btn btn-ghost"
            style={{ fontSize: "0.82rem", fontWeight: 600, display: "inline-flex", alignItems: "center", gap: "0.4rem" }}
            title={thankYouOpen
              ? "Envia o agradecimento aos selecionados que confirmaram, têm telemóvel e ainda não o receberam"
              : "O agradecimento só se envia a partir do dia do evento"}
          >
            <Heart size={14} /> Agradecimento ({thankYouCount})
          </button>
        )}
        {!byHandOnly && <button
          type="button"
          onClick={onSendWhatsApp}
          disabled={whatsappEligibleCount === 0}
          className="btn msg-selection-send"
          style={{
            background: "hsl(var(--ok-fill))",
            color: "white",
            fontSize: "0.85rem",
            fontWeight: 700,
            display: "inline-flex",
            alignItems: "center",
            gap: "0.5rem",
            opacity: whatsappEligibleCount === 0 ? 0.5 : 1,
          }}
          title={whatsappEligibleCount === 0 ? "Nenhum convidado selecionado tem telemóvel" : undefined}
        >
          <WhatsAppIcon size={16} /> Enviar por WhatsApp ({whatsappEligibleCount})
        </button>}
      </div>
    </div>
  );
}
