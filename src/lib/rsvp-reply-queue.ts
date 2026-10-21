import { prisma } from "@/lib/db";
import { checkWhatsAppStatus } from "@/lib/integrations";
import { logError, logInfo } from "@/lib/logger";
import { humanSendGaps } from "@/lib/whatsapp-pacing";
import { inWhatsAppLane } from "@/lib/whatsapp-lane";
import { buildRsvpReplyMessage, sendRsvpReply, recordRsvpReply, type RsvpAnswer, type RsvpReplyGuest } from "@/lib/rsvp-reply";

/**
 * The replies to guests' RSVPs that wait for WhatsApp. When WhatsApp is set
 * up but not connected (the number was banned, the phone unpaired), a reply
 * isn't failed and forwarded to the couple — their WhatsApp is the one
 * that's down — but kept in QueuedRsvpReply, text and all, and sent as it
 * was once it's back, by
 * drainRsvpReplyQueue(): from POST /api/cron/rsvp-replies, the owner's
 * "Enviar agora" in the Messages tab, or the next reply that goes through.
 */

/** Configured but not connected. Not set up at all isn't "down": sends are only mocked then. */
async function whatsAppDown(): Promise<boolean> {
  return (await checkWhatsAppStatus()).state === "error";
}

export type RsvpReplyOutcome = "sent" | "failed" | "queued";

/** The answer a guest's status has a reply for, if any. */
export function rsvpAnswerOf(status: string): RsvpAnswer | null {
  return status === "CONFIRMED" || status === "DECLINED" ? status : null;
}

/** Keeps the reply for later; a newer answer replaces the one waiting. */
export async function queueRsvpReply(guest: Pick<RsvpReplyGuest, "id" | "invitationId">, status: RsvpAnswer, message: string): Promise<void> {
  await prisma.queuedRsvpReply.upsert({
    where: { guestId: guest.id },
    create: { guestId: guest.id, invitationId: guest.invitationId, status, message },
    update: { status, message },
  });
}

/**
 * Replies to a guest who just answered: sends now if WhatsApp is up, else
 * queues it. A send that fails because WhatsApp went down meanwhile is
 * queued too; any other failure is logged and forwarded to the couple, as
 * before. Never throws.
 */
export async function replyToRsvp(guest: RsvpReplyGuest, status: RsvpAnswer): Promise<RsvpReplyOutcome> {
  try {
    const message = buildRsvpReplyMessage(guest, status);
    if (await whatsAppDown()) {
      await queueRsvpReply(guest, status, message);
      return "queued";
    }
    const attempt = await sendRsvpReply(guest, status, message);
    if (!attempt.result.success && !attempt.result.notOnWhatsApp && (await whatsAppDown())) {
      await queueRsvpReply(guest, status, message);
      return "queued";
    }
    await recordRsvpReply(guest, status, attempt);
    // They've heard back: an older answer waiting in the queue must not go too.
    await prisma.queuedRsvpReply.deleteMany({ where: { guestId: guest.id } });
    // WhatsApp works again: send whatever waited while it didn't.
    if (attempt.result.success && (await prisma.queuedRsvpReply.count()) > 0) {
      void drainRsvpReplyQueue();
    }
    return attempt.result.success ? "sent" : "failed";
  } catch (error) {
    logError("RSVP Auto-Notify", error);
    return "failed";
  }
}

export interface DrainResult {
  sent: number;
  failed: number;
  /** Dropped: the guest changed their answer since, or has no phone any more. */
  skipped: number;
  /** Still waiting, because WhatsApp is (or went) down. */
  remaining: number;
}

export interface DrainOptions {
  gaps?: (count: number) => number[];
  wait?: (ms: number) => Promise<void>;
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

let draining: Promise<DrainResult> | null = null;

/**
 * Sends the queued replies, oldest first, with the same person-like pauses
 * as a bulk send (humanSendGaps()), since a burst of them right after
 * WhatsApp comes back is just what gets a number banned. Each goes with the
 * text it was queued with. Stops, keeping the rest, if
 * WhatsApp goes down again. Only one run at a time: a second call while one
 * runs gets that run's result. Never throws.
 */
export function drainRsvpReplyQueue(options: DrainOptions = {}): Promise<DrainResult> {
  if (!draining) {
    draining = inWhatsAppLane(() => drain(options))
      .catch((error) => {
        logError("RSVP Reply Queue", error);
        return { sent: 0, failed: 0, skipped: 0, remaining: -1 };
      })
      .finally(() => { draining = null; });
  }
  return draining;
}

async function drain({ gaps = humanSendGaps, wait = sleep }: DrainOptions): Promise<DrainResult> {
  const queued = await prisma.queuedRsvpReply.findMany({ orderBy: { createdAt: "asc" }, select: { id: true } });
  const result: DrainResult = { sent: 0, failed: 0, skipped: 0, remaining: queued.length };
  if (queued.length === 0 || (await checkWhatsAppStatus()).state !== "connected") return result;

  const pauses = gaps(queued.length);
  let sends = 0;
  for (const { id } of queued) {
    if (sends > 0) await wait(pauses[sends - 1] ?? 0);

    // Read fresh after the wait: the guest may have answered again since.
    const item = await prisma.queuedRsvpReply.findUnique({ where: { id }, include: { guest: { include: { invitation: true } } } });
    if (!item) { result.remaining--; continue; }
    const { guest } = item;
    const status = item.status as RsvpAnswer;
    if (guest.status !== status || !guest.phone) {
      await prisma.queuedRsvpReply.delete({ where: { id } });
      result.skipped++;
      result.remaining--;
      continue;
    }

    const replyGuest = { ...guest, phone: guest.phone };
    const attempt = await sendRsvpReply(replyGuest, status, item.message);
    sends++;
    if (!attempt.result.success && !attempt.result.notOnWhatsApp && (await whatsAppDown())) break;
    await recordRsvpReply(replyGuest, status, attempt);
    await prisma.queuedRsvpReply.delete({ where: { id } });
    result.remaining--;
    if (attempt.result.success) result.sent++;
    else result.failed++;
  }

  logInfo("RSVP Reply Queue", `Sent ${result.sent}, failed ${result.failed}, skipped ${result.skipped}, ${result.remaining} still waiting.`);
  return result;
}
