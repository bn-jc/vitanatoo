import type { Guest } from "@/lib/invitations";

// All three address the guest in the singular ("te"/"tua"), matching the
// single {{nome}} they're personalized with — the old waTemplate default
// mixed in plural forms ("vos convidar", "confirmem", "vossa presença") left
// over from an earlier draft aimed at a whole family, which read as a typo
// when sent to one guest.
export const DEFAULT_WA_TEMPLATE =
  "Olá *{{nome}}*! Temos o prazer de te convidar para o nosso casamento 💍 Confirma a tua presença aqui: {{link}}\n\n— {{casal}}";
export const DEFAULT_NUDGE_TEMPLATE =
  "Olá *{{nome}}*! ⏰ O prazo para confirmares presença no nosso casamento está a terminar — não queremos que fiques de fora! Confirma aqui: {{link}}\n\n— {{casal}}";
export const DEFAULT_INFO_TEMPLATE =
  "Olá *{{nome}}*! 🎉 Obrigado por confirmares presença no nosso casamento! Aqui tens o mapa de mesas e outras novidades: {{link}}\n\n— {{casal}}";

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

/** Singular → plural forms of every greeting/salutation word used across the
 * default templates and the RECOMMENDATIONS_BY_TYPE suggestions, keyed by the
 * exact singular string (case-sensitive, since it always opens the message).
 * "Olá"/"Oi"/"Ei"/"Eba" aren't listed — they're invariant interjections with
 * no plural form in Portuguese. */
const GREETING_PLURALS: Record<string, string> = {
  "Querido(a)": "Queridos(as)",
  "Estimado(a)": "Estimados(as)",
  "Prezado(a)": "Prezados(as)",
  "Caro(a)": "Caros(as)",
};

/**
 * Swaps a message's opening honorific to its plural form when the invite
 * covers more than one guest (guest.count > 1, e.g. "Ana + 2 filhos") — so a
 * party invite reads "Queridos(as) Ana" instead of "Querido(a) Ana". Only the
 * greeting word itself changes; the rest of the template's grammar (still
 * addressed to the one named guest) is untouched.
 */
export function pluralizeGreeting(message: string, guestCount?: number | null): string {
  if (!guestCount || guestCount <= 1) return message;
  let result = message;
  for (const [singular, plural] of Object.entries(GREETING_PLURALS)) {
    result = result.replaceAll(singular, plural);
  }
  return result;
}

/** "Michael & Sarah" sign-off for the {{casal}} placeholder — groom first,
 * matching the formal ordering used everywhere else (calendar events, the
 * public invite title). Joins whichever of the invitation's two names are
 * actually set, so it never renders a lone " & " when one half is blank
 * (e.g. an old demo invitation). */
export function formatCoupleNames(groomName?: string | null, brideName?: string | null): string {
  return [groomName, brideName].filter((n): n is string => !!n && n.trim() !== "").join(" & ");
}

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
