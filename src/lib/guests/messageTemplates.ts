import type { Guest, Invitation, Table } from "@/lib/invitations";
import { chooseGuestTemplate, formatTemplateDate, formatTemplateDeadline } from "@/lib/whatsapp-templates";
import { ageLabel, isBirthday, ofHonoree } from "@/lib/invitation-types";
import { isTableRevealed } from "@/lib/invite-image-seal";
import { wasRecentlyAutoReminded } from "@/lib/rsvp-reminder-notifications";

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

/**
 * The text of the approved template a guest would get from the Messages tab
 * right now (chooseGuestTemplate()), for sending by hand: the export and
 * "marcar como contactado". The same text WhatsApp sends, so a message is
 * the same however it goes. Empty for a guest who declined (no template).
 */
export function guestMessageText(
  inv: Invitation,
  guest: Guest,
  { tables, origin, now = new Date() }: { tables: Pick<Table, "id" | "name">[]; origin: string; now?: Date },
): string {
  const table = guest.tableId ? tables.find((t) => t.id === guest.tableId) : undefined;
  if (isBirthday(inv)) {
    return birthdayMessageText(inv, guest, {
      tableName: table && isTableRevealed(inv, now) ? table.name : null,
      inviteLink: `${origin}/${inv.slug ?? ""}/${guest.slug ?? ""}`,
    });
  }
  const template = chooseGuestTemplate(inv, guest, {
    reached: guest.lastMessageStatus === "SENT",
    tableName: table && isTableRevealed(inv, now) ? table.name : null,
    inviteLink: `${origin}/${inv.slug ?? ""}/${guest.slug ?? ""}`,
  });
  return template?.preview ?? "";
}

/**
 * A birthday guest's message, sent by hand from the hosts' own WhatsApp
 * (a birthday has no approved WhatsApp templates yet, see
 * canSendWhatsAppTemplates()): the invitation to a guest never reached, a
 * reminder to one reached who hasn't answered, the details (and table, once
 * revealed) to one who confirmed; nothing for one who declined. Written by
 * the hosts ("convidamos"), signed with `hostsLine` when there is one.
 */
export function birthdayMessageText(
  inv: Invitation,
  guest: Guest,
  { tableName, inviteLink }: { tableName: string | null; inviteLink: string },
): string {
  if (guest.status === "DECLINED") return "";
  const event = `festa de aniversário ${ofHonoree(inv)}${inv.honoreeAge ? ` (${ageLabel(inv.honoreeAge)})` : ""}`;
  const date = formatTemplateDate(inv.eventDate);
  const where = inv.location?.trim() ? `, em ${inv.location.trim()}` : "";
  const deadline = formatTemplateDeadline(inv);
  const signature = inv.hostsLine?.trim() ? `\n\n${inv.hostsLine.trim()}` : "";
  let body: string;
  if (guest.status === "CONFIRMED") {
    body = `Olá ${guest.name}! Obrigado por confirmar a sua presença na ${event}, no dia ${date}${where}.`
      + (tableName ? ` A sua mesa: ${tableName}.` : "")
      + `\n\nTodos os detalhes estão no seu convite: ${inviteLink}`;
  } else if (guest.lastMessageStatus === "SENT") {
    body = `Olá ${guest.name}! Ainda não recebemos a sua resposta ao convite para a ${event}, no dia ${date}.`
      + `\n\nPor favor, confirme a sua presença até ${deadline} no seu convite: ${inviteLink}`;
  } else {
    const party = guest.count > 1 ? ` O convite é válido para ${guest.count} pessoas.` : "";
    body = `Olá ${guest.name}! É com muito gosto que o(a) convidamos para a ${event}, no dia ${date}${where}.${party}`
      + `\n\nVeja o convite e confirme a sua presença até ${deadline}: ${inviteLink}`;
  }
  return body + signature;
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
