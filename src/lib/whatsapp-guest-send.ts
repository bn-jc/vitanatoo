import { sendWhatsAppTemplate, type WhatsAppResult, type WhatsAppTemplate } from "@/lib/whatsapp";
import { guestPhones, type GuestPhones } from "@/lib/guest-phones";
import { normalizeSendStatus } from "@/lib/sent-message-status";

/** One message to a guest, at one of their numbers. */
export interface GuestSend extends WhatsAppResult {
  recipient: string;
}

/**
 * Sends a template to every number the guest has (src/lib/guest-phones.ts).
 * At the same time, not one after the other: Meta can report a failed
 * delivery within a second, and that only finds a message already logged.
 */
export function sendTemplateToGuest(
  guest: GuestPhones,
  message: { template: WhatsAppTemplate; headerImage?: { data: Buffer; fileName: string } | null },
): Promise<GuestSend[]> {
  return Promise.all(guestPhones(guest).map(async (recipient) => ({ recipient, ...(await sendWhatsAppTemplate({ recipient, ...message })) })));
}

/** The same outcome for a message that couldn't even be tried (its image couldn't be drawn). */
export function failedSends(guest: GuestPhones): GuestSend[] {
  return guestPhones(guest).map((recipient) => ({ recipient, success: false }));
}

/** The guest was reached if any of their numbers was. */
export function anySent(sends: GuestSend[]): boolean {
  return sends.some((s) => s.success);
}

/**
 * The SentMessage rows for one message: one per number, since Meta reports
 * delivery per number. Rows of the same message share their createdAt, which
 * is how lastSend() tells them from an earlier message.
 */
export function sentMessageRows({ guestId, invitationId, message, sends }: { guestId: string; invitationId: string; message: string; sends: GuestSend[] }) {
  const createdAt = new Date();
  return sends.map((send) => ({
    guestId,
    invitationId,
    channel: "WHATSAPP",
    recipient: send.recipient,
    message,
    status: send.success ? "SENT" : "FAILED", // see src/lib/sent-message-status.ts
    messageId: send.messageId,
    ...(sends.length > 1 ? { createdAt } : {}),
  }));
}

/**
 * How the guest's last message went, from their latest rows (newest first):
 * failed only if it reached none of their numbers, and which it didn't reach.
 */
export function lastSend(rows: { status: string; createdAt: Date; recipient: string }[]): { status: "SENT" | "FAILED" | null; failedPhones: string[] } {
  if (rows.length === 0) return { status: null, failedPhones: [] };
  const last = rows.filter((r) => r.createdAt.getTime() === rows[0].createdAt.getTime());
  const failed = last.filter((r) => normalizeSendStatus(r.status) === "FAILED");
  return { status: failed.length < last.length ? "SENT" : "FAILED", failedPhones: failed.map((r) => r.recipient) };
}
