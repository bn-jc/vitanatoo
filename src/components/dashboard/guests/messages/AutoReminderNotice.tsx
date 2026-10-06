"use client";
import Link from "next/link";
import type { Invitation } from "@/lib/invitations";
import { getAutoReminderState, RSVP_REMINDER_DAYS_BEFORE, RSVP_REMINDER_RECENT_CONTACT_DAYS } from "@/lib/rsvp-reminder-notifications";

// The trigger date is a UTC calendar day, so format it in UTC too — local
// time would show the previous day west of Greenwich.
function formatDay(date: Date): string {
  return date.toLocaleDateString("pt-MZ", { day: "2-digit", month: "2-digit", timeZone: "UTC" });
}

/**
 * Shown above the "Lembretes" bucket: says whether POST /api/cron/rsvp-reminder
 * will (or already did) WhatsApp these same guests, so the owner doesn't
 * nudge someone the automatic reminder just reached.
 */
export default function AutoReminderNotice({ inv }: { inv: Invitation }) {
  const state = getAutoReminderState(inv);
  const settingsHref = `/dashboard/${inv.id}/settings`;

  let text: string;
  let action: string | null = null;
  switch (state.kind) {
    case "off":
      text = "O lembrete automático está desativado — só recebem lembretes os convidados a quem enviar daqui.";
      action = "Ativar nas Definições";
      break;
    case "no-deadline":
      text = "O lembrete automático está ativado, mas não há prazo de confirmação definido, por isso nada será enviado.";
      action = "Definir prazo";
      break;
    case "scheduled":
      text = `Lembrete automático ativado: a ${formatDay(state.date)} (${RSVP_REMINDER_DAYS_BEFORE} dias antes do prazo) quem ainda não confirmou recebe o modelo de Lembrete por WhatsApp, exceto quem já contactou nos ${RSVP_REMINDER_RECENT_CONTACT_DAYS} dias anteriores.`;
      break;
    case "today":
      text = `O lembrete automático é enviado hoje por WhatsApp a quem ainda não confirmou, exceto quem já contactou nos últimos ${RSVP_REMINDER_RECENT_CONTACT_DAYS} dias.`;
      break;
    case "past":
      text = `O lembrete automático já foi enviado a ${formatDay(state.date)}. A partir de agora, os lembretes só saem quando os enviar daqui.`;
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
        border: "1px solid hsl(45 90% 50% / 0.35)",
        background: "hsl(45 90% 50% / 0.08)",
        fontSize: "0.82rem",
        lineHeight: 1.45,
      }}
    >
      <span style={{ flex: "1 1 16rem", minWidth: 0 }}>⏰ {text}</span>
      {action && (
        <Link href={settingsHref} style={{ fontWeight: 700, color: "hsl(var(--p))", whiteSpace: "nowrap" }}>
          {action} ›
        </Link>
      )}
    </div>
  );
}
