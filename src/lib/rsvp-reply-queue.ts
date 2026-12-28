import { prisma } from "@/lib/db";
import { checkWhatsAppStatus } from "@/lib/integrations";
import { logError, logInfo } from "@/lib/logger";
import { rsvpReplyTemplate, sendRsvpReply, recordRsvpReply, type RsvpAnswer, type RsvpReplyGuest } from "@/lib/rsvp-reply";
import { whatsAppSendRefusal } from "@/lib/plan-limits";
import { canSendWhatsAppTemplates } from "@/lib/invitation-types";

/**
 * The replies to guests' RSVPs that wait for WhatsApp. When WhatsApp is set
 * up but Meta doesn't accept it (an expired token, the number disconnected),
 * a reply isn't failed but kept in QueuedRsvpReply and sent once it's back,
 * by drainRsvpReplyQueue(): from POST /api/cron/rsvp-replies, the owner's
 * "Enviar agora" in the Messages tab, or the next reply that goes through.
 */

/** Configured but not accepted. Not set up at all isn't "down": sends are only mocked then. */
async function whatsAppDown(): Promise<boolean> {
  return (await checkWhatsAppStatus()).state === "error";
}

export type RsvpReplyOutcome = "sent" | "failed" | "queued";

/** The answer a guest's status has a reply for, if any. */
export function rsvpAnswerOf(status: string): RsvpAnswer | null {
  return status === "CONFIRMED" || status === "DECLINED" ? status : null;
}

/** Keeps the reply for later (with its text, for the log); a newer answer replaces the one waiting. */
export async function queueRsvpReply(guest: RsvpReplyGuest, status: RsvpAnswer): Promise<void> {
  const message = rsvpReplyTemplate(guest, status).preview;
  await prisma.queuedRsvpReply.upsert({
    where: { guestId: guest.id },
    create: { guestId: guest.id, invitationId: guest.invitationId, status, message },
    update: { status, message },
  });
}

/**
 * Replies to a guest who just answered: sends straight away, and only if
 * that fails asks Meta whether WhatsApp itself is down — then the reply is
 * queued rather than failed. Any other failure is logged, to resend from
 * the Messages tab. Never throws.
 */
export async function replyToRsvp(guest: RsvpReplyGuest, status: RsvpAnswer): Promise<RsvpReplyOutcome> {
  // Only a wedding's guests can get the approved (wedding-worded) templates.
  if (!canSendWhatsAppTemplates(guest.invitation)) return "failed";
  // Nor does Vitana send anything on the free plan.
  if (whatsAppSendRefusal(guest.invitation)) return "failed";
  try {
    const attempt = await sendRsvpReply(guest, status);
    if (!attempt.result.success && (await whatsAppDown())) {
      await queueRsvpReply(guest, status);
      return "queued";
    }
    await recordRsvpReply(guest, attempt);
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

let draining: Promise<DrainResult> | null = null;

/**
 * Sends the queued replies, oldest first. Stops, keeping the rest, if
 * WhatsApp goes down again. Only one run at a time: a second call while one
 * runs gets that run's result. Never throws.
 */
export function drainRsvpReplyQueue(): Promise<DrainResult> {
  if (!draining) {
    draining = drain()
      .catch((error) => {
        logError("RSVP Reply Queue", error);
        return { sent: 0, failed: 0, skipped: 0, remaining: -1 };
      })
      .finally(() => { draining = null; });
  }
  return draining;
}

async function drain(): Promise<DrainResult> {
  const queued = await prisma.queuedRsvpReply.findMany({ orderBy: { createdAt: "asc" }, select: { id: true } });
  const result: DrainResult = { sent: 0, failed: 0, skipped: 0, remaining: queued.length };
  if (queued.length === 0 || (await checkWhatsAppStatus()).state !== "connected") return result;

  for (const { id } of queued) {
    // Read fresh: the guest may have answered again since.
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
    const attempt = await sendRsvpReply(replyGuest, status);
    if (!attempt.result.success && (await whatsAppDown())) break;
    await recordRsvpReply(replyGuest, attempt);
    await prisma.queuedRsvpReply.delete({ where: { id } });
    result.remaining--;
    if (attempt.result.success) result.sent++;
    else result.failed++;
  }

  logInfo("RSVP Reply Queue", `Sent ${result.sent}, failed ${result.failed}, skipped ${result.skipped}, ${result.remaining} still waiting.`);
  return result;
}
