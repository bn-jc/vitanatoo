import type { Guest, Invitation, Table } from "@/lib/invitations";
import type { WhatsAppTemplate } from "@/lib/whatsapp";
import { chooseGuestTemplate, inviteTextByHand, META_TEMPLATE_NAMES } from "@/lib/whatsapp-templates";
import { isTableRevealed } from "@/lib/invite-image-seal";
import { RSVP_REMINDER_RECENT_CONTACT_DAYS, wasRecentlyAutoReminded, wasRecentlyContacted } from "@/lib/rsvp-reminder-notifications";
import { guestPath } from "@/lib/customer-handle";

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

/** Whether any message to the guest ever went out, as the server decides
 * between the invitation and the reminder (guestMessageTemplate()): a later
 * failed attempt doesn't undo it. */
export function wasReached(guest: Guest): boolean {
  return guest.lastMessageStatus === "SENT" || !!guest.everReached;
}

/** The approved template a guest would get from the Messages tab right now
 * (chooseGuestTemplate()), or null for a guest who declined. */
export function guestTemplate(
  inv: Invitation,
  guest: Guest,
  { tables, inviteLink = "", now = new Date() }: { tables: Pick<Table, "id" | "name">[]; inviteLink?: string; now?: Date },
): WhatsAppTemplate | null {
  const table = guest.tableId ? tables.find((t) => t.id === guest.tableId) : undefined;
  return chooseGuestTemplate(inv, guest, {
    reached: wasReached(guest),
    tableName: table && isTableRevealed(inv, now) ? table.name : null,
    inviteLink,
  });
}

/**
 * That template's text for sending by hand: the export and "marcar como
 * contactado". The same text WhatsApp sends, but for the invitation's map
 * links (inviteTextByHand()). Empty for a guest who declined (no template).
 */
export function guestMessageText(
  inv: Invitation,
  guest: Guest,
  { tables, origin, now }: { tables: Pick<Table, "id" | "name">[]; origin: string; now?: Date },
): string {
  const inviteLink = `${origin}${guestPath(inv, guest.slug)}`;
  const template = guestTemplate(inv, guest, { tables, inviteLink, now });
  if (!template) return "";
  const isInvite = template.name === META_TEMPLATE_NAMES.invite || template.name === META_TEMPLATE_NAMES.birthdayInvite;
  return forSendingByHand(isInvite ? inviteTextByHand(inv, guest) : template.preview, inviteLink);
}

/**
 * A template's text as sent by hand, where there are no buttons: the guest's
 * own link goes where the template points at them ("através dos botões
 * abaixo", "disponível no botão abaixo"), or at the end when it doesn't, so
 * the guest can always open their invitation and answer. Otherwise word for
 * word the approved text.
 */
export function forSendingByHand(text: string, inviteLink: string): string {
  let placed = false;
  const out = text
    .replace(/, através dos botões abaixo([^.]*)\./g, (_m, rest: string) => { placed = true; return `${rest}, no seu convite:\n${inviteLink}`; })
    .replace(/, disponível no botão abaixo\./g, () => { placed = true; return `:\n${inviteLink}`; });
  return placed || out.includes(inviteLink) ? out : `${out}\n\nO seu convite: ${inviteLink}`;
}

/** Why a bulk send leaves a guest out. */
export type BulkSkipReason = "declined" | "thank-you" | "recent";

/**
 * Why a bulk send from the Messages tab shouldn't reach this guest, or null
 * when it should: they declined (there's no template for them), they already
 * got the post-wedding thank-you (any later bulk message would be a second
 * one), or they still haven't answered but were messaged, by the owner or
 * the automatic reminder, in the last few days. A single send to one guest
 * is still the owner's call.
 */
export function getBulkSkipReason(guest: Guest, now: Date = new Date()): BulkSkipReason | null {
  if (guest.status === "DECLINED") return "declined";
  if (guest.thankYouNotifiedAt) return "thank-you";
  if (wasRecentlyAutoReminded(guest, now) || wasRecentlyContacted(guest, now)) return "recent";
  return null;
}

/** Splits guests into who a bulk send goes to and a sentence on who stays out and why (empty when nobody does). */
export function planBulkSend(guests: Guest[], now: Date = new Date()): { toSend: Guest[]; leftOut: string } {
  const toSend: Guest[] = [];
  const out = { phone: 0, declined: 0, "thank-you": 0, recent: 0 };
  for (const guest of guests) {
    const reason = getBulkSkipReason(guest, now) ?? (guest.phone ? null : "phone");
    if (reason) out[reason]++;
    else toSend.push(guest);
  }
  const reasons = [
    out.phone > 0 && `${out.phone} sem número de telemóvel`,
    out.declined > 0 && `${out.declined} que ${out.declined === 1 ? "recusou" : "recusaram"}`,
    out.recent > 0 && `${out.recent} sem resposta, ${out.recent === 1 ? "contactado" : "contactados"} nos últimos ${RSVP_REMINDER_RECENT_CONTACT_DAYS} dias`,
    out["thank-you"] > 0 && `${out["thank-you"]} que já ${out["thank-you"] === 1 ? "recebeu" : "receberam"} o agradecimento`,
  ].filter((r): r is string => !!r);
  if (reasons.length === 0) return { toSend, leftOut: "" };
  const list = reasons.length === 1 ? reasons[0] : `${reasons.slice(0, -1).join("; ")}; e ${reasons[reasons.length - 1]}`;
  return { toSend, leftOut: `${guests.length - toSend.length === 1 ? "Fica" : "Ficam"} de fora: ${list}.` };
}
