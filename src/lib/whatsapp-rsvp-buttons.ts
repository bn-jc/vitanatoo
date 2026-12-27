import { prisma } from "@/lib/db";
import { formatPhoneNumber } from "@/lib/phone";
import { guestPhones } from "@/lib/guest-phones";
import { isRsvpDeadlinePassed } from "@/lib/rsvp-deadline";
import { checkRateLimit } from "@/lib/rate-limit";
import { replyToRsvp } from "@/lib/rsvp-reply-queue";
import { sendWhatsAppText } from "@/lib/whatsapp";
import { logError, logInfo } from "@/lib/logger";
import { parseRsvpButtonPayload } from "@/lib/whatsapp-templates";

/**
 * A guest answering with the buttons on the invitation or reminder template
 * (src/lib/whatsapp-templates.ts): Meta posts the tap to
 * POST /api/whatsapp/webhook, and this records it like an answer from the
 * RSVP form, then replies.
 */

export interface ButtonTap {
  /** The sender's WhatsApp number, as Meta gives it (digits, country code first). */
  from: string;
  /** What the button carries: rsvpButtonPayload(). */
  payload: string;
  /** Meta's id for the tap, so a webhook delivered twice is handled once. */
  messageId: string;
}

/** Same cap as the RSVP form's automatic replies (src/app/api/guests/[id]/route.ts). */
const RSVP_NOTIFICATIONS_PER_GUEST_PER_HOUR = 3;

const SEEN_LIMIT = 500;
const seen = new Set<string>();

function alreadyHandled(messageId: string): boolean {
  if (seen.has(messageId)) return true;
  seen.add(messageId);
  if (seen.size > SEEN_LIMIT) seen.delete(seen.values().next().value!);
  return false;
}

/** Pulls the template button taps out of a webhook body; ignores everything else (statuses, texts). */
export function extractButtonTaps(body: unknown): ButtonTap[] {
  const taps: ButtonTap[] = [];
  const entries = (body as { entry?: unknown[] })?.entry;
  if (!Array.isArray(entries)) return taps;
  for (const entry of entries) {
    for (const change of (entry as { changes?: unknown[] })?.changes ?? []) {
      const messages = (change as { value?: { messages?: unknown[] } })?.value?.messages ?? [];
      for (const message of messages) {
        const m = message as { type?: string; from?: string; id?: string; button?: { payload?: string } };
        if (m.type === "button" && m.from && m.id && m.button?.payload) {
          taps.push({ from: m.from, payload: m.button.payload, messageId: m.id });
        }
      }
    }
  }
  return taps;
}

export type ButtonTapOutcome = "recorded" | "unchanged" | "ignored" | "deadline_passed";

/** Records one tap and replies; never throws. */
export async function handleRsvpButtonTap(tap: ButtonTap): Promise<ButtonTapOutcome> {
  try {
    if (alreadyHandled(tap.messageId)) return "ignored";
    const parsed = parseRsvpButtonPayload(tap.payload);
    if (!parsed) return "ignored";

    const guest = await prisma.guest.findUnique({ where: { id: parsed.guestId }, include: { invitation: true } });
    // Only the guest the invitation was sent to can answer with its buttons, from either of their numbers.
    const tappedFrom = guest ? guestPhones(guest).find((p) => formatPhoneNumber(p) === tap.from.replace(/\D/g, "")) : undefined;
    if (!guest || !tappedFrom) {
      logInfo("WhatsApp RSVP Button", `Ignored a tap for guest ${parsed.guestId} from ${tap.from}: not that guest's number.`);
      return "ignored";
    }

    if (isRsvpDeadlinePassed(guest.invitation)) {
      // The tap opened Meta's 24-hour window, so free text reaches them.
      await sendWhatsAppText({
        recipient: tappedFrom,
        message: "O prazo para confirmar presença já terminou. Para qualquer alteração, por favor contacte os noivos.",
      });
      return "deadline_passed";
    }

    const changed = guest.status !== parsed.answer;
    const updated = changed
      ? await prisma.guest.update({ where: { id: guest.id }, data: { status: parsed.answer, respondedAt: new Date() } })
      : guest;

    if (
      guest.invitation.notifyGuestOnRsvp !== false &&
      checkRateLimit(guest.id, "rsvp-notify", RSVP_NOTIFICATIONS_PER_GUEST_PER_HOUR, 60 * 60 * 1000)
    ) {
      // Both numbers hear a new answer; the same one again (the other half of
      // a couple tapping too) is only answered to whoever tapped.
      const phones = changed ? { phone: guest.phone ?? tappedFrom, secondPhone: guest.secondPhone } : { phone: tappedFrom, secondPhone: null };
      await replyToRsvp({ ...guest, ...phones, companionNames: updated.companionNames, attendingCount: updated.attendingCount, count: updated.count }, parsed.answer);
    }
    return changed ? "recorded" : "unchanged";
  } catch (error) {
    logError("WhatsApp RSVP Button", error);
    return "ignored";
  }
}
