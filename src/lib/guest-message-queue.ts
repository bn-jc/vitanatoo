import { prisma } from "@/lib/db";
import { checkWhatsAppStatus } from "@/lib/integrations";
import { logError, logInfo } from "@/lib/logger";
import { humanSendGaps } from "@/lib/whatsapp-pacing";
import { inWhatsAppLane } from "@/lib/whatsapp-lane";
import { sendAutoGuestMessage, type GuestNotifiedField } from "@/lib/guest-auto-message";

/**
 * The automatic guest messages (POST /api/cron/rsvp-reminder, table-reveal
 * and thank-you) waiting their turn. A daily job used to WhatsApp every
 * guest it found back to back, the same text to dozens of numbers within
 * seconds, which is just what gets a number banned. Now it only queues
 * them in QueuedGuestMessage, and drainGuestMessageQueue() sends them one
 * at a time with the same person-like pauses as a bulk send
 * (humanSendGaps()), from the job itself or POST /api/cron/rsvp-replies.
 */

const LOG_LABELS: Record<GuestNotifiedField, string> = {
  rsvpReminderNotifiedAt: "RSVP Reminder Auto-Notify",
  tableRevealNotifiedAt: "Table Reveal Auto-Notify",
  thankYouNotifiedAt: "Thank-You Auto-Notify",
};

export interface GuestMessageToQueue {
  guestId: string;
  invitationId: string;
  /** The Guest column marked once it has gone out. */
  kind: GuestNotifiedField;
  message: string;
}

/** Queues it, unless one of that kind already waits for the guest (a second run of the same day's job). */
export async function queueGuestMessage({ guestId, invitationId, kind, message }: GuestMessageToQueue): Promise<void> {
  await prisma.queuedGuestMessage.upsert({
    where: { guestId_kind: { guestId, kind } },
    create: { guestId, invitationId, kind, message },
    update: {},
  });
}

/** Configured but not connected. Not set up at all isn't "down": sends are only mocked then. */
async function whatsAppDown(): Promise<boolean> {
  return (await checkWhatsAppStatus()).state === "error";
}

export interface DrainResult {
  sent: number;
  failed: number;
  /** Dropped: already sent, no phone any more, or (a reminder) the guest has answered since. */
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
 * Sends the queued messages, oldest first, pausing before each one (the
 * first too: it may follow straight on from another batch). Stops, keeping
 * the rest, while WhatsApp is down. Only one run at a time, and never
 * alongside the RSVP reply queue (inWhatsAppLane()). Never throws.
 */
export function drainGuestMessageQueue(options: DrainOptions = {}): Promise<DrainResult> {
  if (!draining) {
    draining = inWhatsAppLane(() => drain(options))
      .catch((error) => {
        logError("Guest Message Queue", error);
        return { sent: 0, failed: 0, skipped: 0, remaining: -1 };
      })
      .finally(() => { draining = null; });
  }
  return draining;
}

async function drain({ gaps = humanSendGaps, wait = sleep }: DrainOptions): Promise<DrainResult> {
  const queued = await prisma.queuedGuestMessage.findMany({ orderBy: { createdAt: "asc" }, select: { id: true } });
  const result: DrainResult = { sent: 0, failed: 0, skipped: 0, remaining: queued.length };
  if (queued.length === 0 || (await whatsAppDown())) return result;

  const pauses = gaps(queued.length + 1);
  let sends = 0;
  for (const { id } of queued) {
    // Read fresh: the guest may have answered or changed number since it was queued.
    const item = await prisma.queuedGuestMessage.findUnique({
      where: { id },
      include: { guest: { select: { phone: true, status: true, rsvpReminderNotifiedAt: true, tableRevealNotifiedAt: true, thankYouNotifiedAt: true } } },
    });
    if (!item) { result.remaining--; continue; }
    const kind = item.kind as GuestNotifiedField;
    const { guest } = item;
    if (guest[kind] || !guest.phone || (kind === "rsvpReminderNotifiedAt" && guest.status !== "PENDING")) {
      await prisma.queuedGuestMessage.delete({ where: { id } });
      result.skipped++;
      result.remaining--;
      continue;
    }

    await wait(pauses[sends] ?? 0);
    sends++;
    if (await whatsAppDown()) break;

    const sent = await sendAutoGuestMessage({
      guestId: item.guestId,
      invitationId: item.invitationId,
      phone: guest.phone,
      message: item.message,
      markField: kind,
      now: new Date(),
      logLabel: LOG_LABELS[kind],
    });
    await prisma.queuedGuestMessage.delete({ where: { id } });
    result.remaining--;
    if (sent) result.sent++;
    else result.failed++;
  }

  logInfo("Guest Message Queue", `Sent ${result.sent}, failed ${result.failed}, skipped ${result.skipped}, ${result.remaining} still waiting.`);
  return result;
}
