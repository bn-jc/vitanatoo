import type { Guest } from "@/lib/invitations";

export const DEFAULT_WA_TEMPLATE =
  "Olá *{{nome}}*! Temos o prazer de vos convidar para o nosso casamento. Por favor confirmem a vossa presença através do link personalizado: {{link}}";
export const DEFAULT_NUDGE_TEMPLATE =
  "Olá *{{nome}}*! Só para lembrar que o prazo para confirmar a presença no nosso casamento está a terminar. Confirma o RSVP no link: {{link}}";
export const DEFAULT_INFO_TEMPLATE =
  "Olá *{{nome}}*! Obrigado por confirmares a tua presença no nosso casamento. Acede ao link para ver o mapa de mesas e outras novidades: {{link}}";

/** Every guest bucket shown in the Messages tab. FAILED groups guests whose
 * most recent send attempt failed, regardless of RSVP status, so a failure
 * is never invisible inside the NOT_SENT/NUDGE/CONFIRMED buckets. */
export type MessageFilter = "NOT_SENT" | "NUDGE" | "CONFIRMED" | "FAILED" | "ALL";

export interface MessageTemplates {
  waTemplate: string;
  nudgeTemplate: string;
  infoTemplate: string;
}

export type TemplateField = keyof MessageTemplates;

/**
 * Which bucket a guest currently belongs to, by priority: a failed send
 * attempt always surfaces first (so it's never silently hidden inside
 * NOT_SENT/NUDGE/CONFIRMED), then RSVP status + whether they were ever
 * successfully contacted before.
 */
export function getGuestMessageBucket(guest: Guest): MessageFilter {
  if (guest.lastMessageStatus === "FAILED") return "FAILED";
  if (guest.status === "CONFIRMED") return "CONFIRMED";
  if (guest.status === "PENDING" && guest.lastMessageStatus === "SENT") return "NUDGE";
  if (guest.status === "PENDING") return "NOT_SENT";
  return "ALL"; // DECLINED guests only ever appear under "Todos"
}

/**
 * Single source of truth for "which of the 3 templates applies to this
 * guest right now" — previously duplicated across the broadcast queue, the
 * CSV export, and the send handlers, each with its own copy of this
 * branching. On retry (FAILED bucket) this falls back to whichever
 * template the guest's underlying RSVP status implies, since a failed send
 * isn't itself a message category.
 */
export function resolveTemplateForGuest(guest: Guest, templates: MessageTemplates): string {
  const bucket = getGuestMessageBucket(guest);
  if (bucket === "CONFIRMED") return templates.infoTemplate;
  if (bucket === "NUDGE") return templates.nudgeTemplate;
  if (bucket === "FAILED") {
    // Retry with the template that matches everything except the failure.
    if (guest.status === "CONFIRMED") return templates.infoTemplate;
    if (guest.status === "PENDING" && guest.lastMessageChannel) return templates.nudgeTemplate;
  }
  return templates.waTemplate;
}

export interface TemplateChipInfo {
  label: string;
  color: string;
  bg: string;
}

/** Display info for the "Modelo: ..." chip shown above a guest's message preview. */
export function getTemplateChipInfo(guest: Guest): TemplateChipInfo {
  const bucket = getGuestMessageBucket(guest);
  if (bucket === "NUDGE" || (bucket === "FAILED" && guest.status === "PENDING" && guest.lastMessageChannel)) {
    return { label: "⏰ Lembrete de Presença", color: "hsl(45 90% 38%)", bg: "hsl(45 90% 55%/0.1)" };
  }
  if (bucket === "CONFIRMED" || (bucket === "FAILED" && guest.status === "CONFIRMED")) {
    return { label: "🎉 Mensagem de Confirmados", color: "hsl(145 60% 38%)", bg: "hsl(145 60% 50%/0.1)" };
  }
  return { label: "📩 Convite Inicial", color: "hsl(var(--p))", bg: "hsl(var(--p)/0.08)" };
}
