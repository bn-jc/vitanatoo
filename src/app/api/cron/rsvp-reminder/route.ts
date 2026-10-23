import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { sendAutoGuestMessage } from "@/lib/guest-auto-message";
import { isSameUtcDay } from "@/lib/date-utils";
import { getMessagePreview } from "@/lib/invitations";
import { DEFAULT_NUDGE_TEMPLATE } from "@/lib/guests/messageTemplates";
import { formatCoupleNames } from "@/lib/couple-names";
import { computeReminderTriggerDate, recentContactCutoff } from "@/lib/rsvp-reminder-notifications";
import { logInfo } from "@/lib/logger";
import { getSiteUrl } from "@/lib/site-url";
import { requireCronSecret } from "@/lib/cron-auth";
import { reminderTemplate } from "@/lib/whatsapp-meta-templates";

/**
 * Daily RSVP-reminder check, meant to be hit once a day by an external cron
 * (Coolify scheduled task, cron-job.org, etc.) — same no-in-process-scheduler
 * pattern as POST /api/cron/table-reveal and POST /api/cron/countdown (see
 * AGENTS.md §3).
 *
 * For every invitation with rsvpReminderEnabled and an rsvpDeadlineDate
 * landing RSVP_REMINDER_DAYS_BEFORE days from today (UTC calendar day),
 * WhatsApps every still-PENDING guest who has a phone number and hasn't
 * already been reminded, using the invitation's nudgeTemplate — the same
 * template the Messages tab's manual "Nudge" send uses — and marks them so
 * a later run on the same day (or a retry) never double-sends. Guests the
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
      eventDate: true,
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

  let notified = 0;
  let failed = 0;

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

      const sent = await sendAutoGuestMessage({
        guestId: guest.id,
        invitationId: inv.id,
        phone: guest.phone,
        message,
        template: reminderTemplate(inv, guest),
        markField: "rsvpReminderNotifiedAt",
        now,
        logLabel: "RSVP Reminder Auto-Notify",
      });
      if (sent) notified++;
      else failed++;
    }
  }

  logInfo("RSVP Reminder Cron", `Notified ${notified} guest(s), ${failed} failure(s).`);
  return NextResponse.json({ notified, failed });
}
