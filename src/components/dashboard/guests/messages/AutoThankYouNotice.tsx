"use client";
import Link from "next/link";
import { Send } from "lucide-react";
import type { Guest, Invitation } from "@/lib/invitations";
import { isBirthday } from "@/lib/invitation-types";
import { canGetThankYou, canSendThankYouNow, getThankYouState } from "@/lib/thank-you-notifications";

// The send date is a UTC calendar day, so format it in UTC too.
function formatDay(date: Date): string {
  return date.toLocaleDateString("pt-MZ", { day: "2-digit", month: "2-digit", timeZone: "UTC" });
}

function guestsPhrase(n: number): string {
  return `${n} convidado${n === 1 ? "" : "s"}`;
}

/**
 * Shown above the "Confirmados" bucket: where POST /api/cron/thank-you
 * stands for this invitation and how many guests it has already thanked, so
 * the owner doesn't send a second thank-you by hand. From the wedding day on,
 * with `onSend`, it also offers to send it now to the confirmed guests it
 * hasn't reached, whatever the automatic setting.
 */
export default function AutoThankYouNotice({ inv, guests, onSend }: {
  inv: Invitation;
  guests: Guest[];
  /** Sends the thank-you to `pending` (after a confirmation). */
  onSend?: (pending: Guest[]) => void;
}) {
  const ofEvent = isBirthday(inv) ? "da festa" : "do casamento";
  const state = getThankYouState(inv);
  const thanked = guests.filter((g) => g.thankYouNotifiedAt).length;
  const pending = onSend && canSendThankYouNow(inv.eventDate) ? guests.filter(canGetThankYou) : [];
  const audience = "os convidados confirmados";

  let text: string;
  let action = "Configurar";
  switch (state.kind) {
    case "off":
      text = `O agradecimento automático ${isBirthday(inv) ? "depois da festa" : "pós-casamento"} está desativado.`;
      action = "Ativar nas Definições";
      break;
    case "no-date":
      text = `O agradecimento automático está ativado, mas não há data ${ofEvent} definida, por isso nada será enviado.`;
      action = "Definir data";
      break;
    case "scheduled":
      text = `Agradecimento automático ativado: a ${formatDay(state.date)}, ${audience} com telefone recebem uma mensagem de agradecimento por WhatsApp, exceto quem já contactou depois ${ofEvent}.`;
      break;
    case "sending":
      text = `O agradecimento automático está a ser enviado desde ${formatDay(state.date)} a ${audience} — já chegou a ${guestsPhrase(thanked)}.`;
      break;
    case "past":
      text = `O agradecimento automático foi enviado a partir de ${formatDay(state.date)} a ${guestsPhrase(thanked)}.`;
      break;
  }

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
        border: "1px solid hsl(330 60% 50% / 0.3)",
        background: "hsl(330 60% 50% / 0.07)",
        fontSize: "0.82rem",
        lineHeight: 1.45,
      }}
    >
      <span style={{ flex: "1 1 16rem", minWidth: 0 }}>
        💛 {text}
        {pending.length > 0 && ` Ainda ${pending.length === 1 ? "falta 1 convidado confirmado" : `faltam ${pending.length} convidados confirmados`} com telefone.`}
      </span>
      {pending.length > 0 && (
        <button type="button" className="btn btn-primary thank-you-send" onClick={() => onSend?.(pending)} style={{ color: "white", whiteSpace: "nowrap" }}>
          <Send size={14} /> Enviar agora a {guestsPhrase(pending.length)}
        </button>
      )}
      <Link href={state.kind === "no-date" ? `/dashboard/${inv.id}/settings` : `/dashboard/${inv.id}/settings/advanced#thank-you`} style={{ fontWeight: 700, color: "hsl(var(--p))", whiteSpace: "nowrap" }}>
        {action} ›
      </Link>
    </div>
  );
}
