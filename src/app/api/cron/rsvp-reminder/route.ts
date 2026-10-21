import { NextRequest, NextResponse, after } from "next/server";
import { prisma } from "@/lib/db";
import { queueGuestMessage, drainGuestMessageQueue } from "@/lib/guest-message-queue";
import { isSameUtcDay } from "@/lib/date-utils";
import { getMessagePreview } from "@/lib/invitations";
import { DEFAULT_NUDGE_TEMPLATE } from "@/lib/guests/messageTemplates";
import { formatCoupleNames } from "@/lib/couple-names";
import { computeReminderTriggerDate, recentContactCutoff } from "@/lib/rsvp-reminder-notifications";
import { logInfo } from "@/lib/logger";
import { getSiteUrl } from "@/lib/site-url";
import { requireCronSecret } from "@/lib/cron-auth";

/**
 * Daily RSVP-reminder check, meant to be hit once a day by an external cron
 * (Coolify scheduled task, cron-job.org, etc.) — same no-in-process-scheduler
 * pattern as POST /api/cron/table-reveal and POST /api/cron/countdown (see
 * AGENTS.md §3).
 *
 * For every invitation with rsvpReminderEnabled and an rsvpDeadlineDate
 * landing RSVP_REMINDER_DAYS_BEFORE days from today (UTC calendar day),
 * queues a WhatsApp for every still-PENDING guest who has a phone number and
 * hasn't already been reminded, using the invitation's nudgeTemplate — the
 * same template the Messages tab's manual "Nudge" send uses. They go out one
 * at a time with pauses (src/lib/guest-message-queue.ts), and each guest is
 * marked once theirs has, so a later run or a retry never double-sends. Guests the
 * owner already messaged successfully in the last
 * RSVP_REMINDER_RECENT_CONTACT_DAYS days (e.g. a manual "Lembretes" send) are
 * skipped too — they were just nudged.
 */
export async function POST(req: NextRequest) {
  const unauthorized = requireCronSecret(req);
  if (unauthorized) return unauthorized;

  const now = new Date();
  const appUrl = getSiteUrl();

  const invitations = await prisma.invitation.findMany({
    where: {
      rsvpReminderEnabled: true,
      rsvpDeadlineDate: { not: null },
    },
    select: {
      id: true,
      slug: true,
      brideName: true,
      groomName: true,
      nameOrder: true,
      rsvpDeadlineDate: true,
      nudgeTemplate: true,
      guests: {
        where: {
          status: "PENDING",
          phone: { not: null },
          rsvpReminderNotifiedAt: null,
          sentMessages: { none: { status: "SENT", createdAt: { gte: recentContactCutoff(now) } } },
        },
        select: { id: true, name: true, phone: true, slug: true, companionNames: true },
      },
    },
  });

  let queued = 0;

  for (const inv of invitations) {
    if (!inv.rsvpDeadlineDate || !isSameUtcDay(computeReminderTriggerDate(inv.rsvpDeadlineDate), now)) continue;
    if (!inv.slug) continue; // unreachable invitation, nothing to link to

    const casal = formatCoupleNames(inv.groomName, inv.brideName, inv.nameOrder);

    for (const guest of inv.guests) {
      if (!guest.phone || !guest.slug) continue;

      const message = getMessagePreview(
        inv.nudgeTemplate || DEFAULT_NUDGE_TEMPLATE,
        guest.name,
        guest.slug,
        appUrl,
        inv.slug,
        casal,
        guest.companionNames
      );

      await queueGuestMessage({ guestId: guest.id, invitationId: inv.id, kind: "rsvpReminderNotifiedAt", message });
      queued++;
    }
  }

  // Sent after the response, one at a time with pauses: see guest-message-queue.ts.
  if (queued > 0) after(() => drainGuestMessageQueue());
  logInfo("RSVP Reminder Cron", `Queued ${queued} guest message(s).`);
  return NextResponse.json({ queued });
}
