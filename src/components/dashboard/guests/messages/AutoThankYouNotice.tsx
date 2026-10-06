"use client";
import Link from "next/link";
import type { Guest, Invitation } from "@/lib/invitations";
import { getThankYouState, isThankYouAudience, THANK_YOU_DEFAULT_AUDIENCE, type ThankYouAudience } from "@/lib/thank-you-notifications";

const AUDIENCE_PHRASE: Record<ThankYouAudience, string> = {
  CONFIRMED: "os convidados confirmados",
  RESPONDED: "os convidados que responderam",
  ALL: "todos os convidados",
};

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
 * the owner doesn't send a second thank-you by hand.
 */
export default function AutoThankYouNotice({ inv, guests }: { inv: Invitation; guests: Guest[] }) {
  const state = getThankYouState(inv);
  const thanked = guests.filter((g) => g.thankYouNotifiedAt).length;
  const audience = AUDIENCE_PHRASE[isThankYouAudience(inv.thankYouAudience) ? inv.thankYouAudience : THANK_YOU_DEFAULT_AUDIENCE];

  let text: string;
  let action = "Configurar";
  switch (state.kind) {
    case "off":
      text = "O agradecimento automático pós-casamento está desativado.";
      action = "Ativar nas Definições";
      break;
    case "no-date":
      text = "O agradecimento automático está ativado, mas não há data do casamento definida, por isso nada será enviado.";
      action = "Definir data";
      break;
    case "scheduled":
      text = `Agradecimento automático ativado: a ${formatDay(state.date)}, ${audience} com telefone recebem uma mensagem de agradecimento por WhatsApp, exceto quem já contactou depois do casamento.`;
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
      <span style={{ flex: "1 1 16rem", minWidth: 0 }}>💛 {text}</span>
      <Link href={state.kind === "no-date" ? `/dashboard/${inv.id}/settings` : `/dashboard/${inv.id}/settings/advanced#thank-you`} style={{ fontWeight: 700, color: "hsl(var(--p))", whiteSpace: "nowrap" }}>
        {action} ›
      </Link>
    </div>
  );
}
