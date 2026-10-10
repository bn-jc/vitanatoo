import type { Guest } from "@/lib/invitations";
import { wasRecentlyAutoReminded } from "@/lib/rsvp-reminder-notifications";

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
 * is never invisible inside the NOT_SENT/NUDGE/CONFIRMED buckets. OPENED,
 * like ALL, cuts across the others: see isOpenedWithoutReply(). */
export type MessageFilter = "NOT_SENT" | "NUDGE" | "OPENED" | "CONFIRMED" | "FAILED" | "ALL";

/** Opened their invitation but haven't answered yet: the guests most likely
 * to confirm after a reminder. Whether or not the app sent them the link
 * (the couple may have shared it themselves). */
export function isOpenedWithoutReply(guest: Guest): boolean {
  return guest.status === "PENDING" && (guest.openedCount ?? 0) > 0;
}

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


/**
 * Whether an automatic message already reached this guest with what a bulk
 * send from the Messages tab would repeat: the post-wedding thank-you (any
 * later bulk message to them would be a second one), or a recent RSVP
 * reminder to a guest who still hasn't answered. Bulk sends skip these
 * guests; a single send to one guest is still the owner's call.
 */
export function getAutoMessageOverlap(guest: Guest, now: Date = new Date()): "thank-you" | "reminder" | null {
  if (guest.thankYouNotifiedAt) return "thank-you";
  if (wasRecentlyAutoReminded(guest, now)) return "reminder";
  return null;
}
