import { NextRequest, NextResponse } from "next/server";
import { WHATSAPP_TEMPLATE_TYPES } from "@/lib/invitation-types";
import { prisma } from "@/lib/db";
import { sendAutoGuestMessage } from "@/lib/guest-auto-message";
import { isSameUtcDay } from "@/lib/date-utils";
import { computeReminderTriggerDate, recentContactCutoff } from "@/lib/rsvp-reminder-notifications";
import { logInfo } from "@/lib/logger";
import { requireCronSecret } from "@/lib/cron-auth";
import { withPlanWhere } from "@/lib/plan-limits";
import { reminderTemplate } from "@/lib/whatsapp-templates";

/**
 * Daily RSVP-reminder check, meant to be hit once a day by an external cron
 * (Coolify scheduled task, cron-job.org, etc.) — same no-in-process-scheduler
 * pattern as POST /api/cron/table-reveal (see
 * AGENTS.md §3).
 *
 * For every invitation with rsvpReminderEnabled and an rsvpDeadlineDate
 * landing RSVP_REMINDER_DAYS_BEFORE days from today (UTC calendar day),
 * WhatsApps every still-PENDING guest who has a phone number and hasn't
 * already been reminded the vitana_lembrete_convite template — the same one
 * the Messages tab sends to its "Lembretes" — and marks them so
 * a later run on the same day (or a retry) never double-sends. Guests the
 * owner already messaged successfully in the last
 * RSVP_REMINDER_RECENT_CONTACT_DAYS days (e.g. a manual "Lembretes" send) are
 * skipped too — they were just nudged.
 */
export async function POST(req: NextRequest) {
  const unauthorized = requireCronSecret(req);
  if (unauthorized) return unauthorized;

  const now = new Date();

  const invitations = await prisma.invitation.findMany({
    where: {
      // A draft's guest links don't open.
      status: "PUBLISHED",
      rsvpReminderEnabled: true,
      // Only types with approved WhatsApp templates (canSendWhatsAppTemplates).
      type: { in: WHATSAPP_TEMPLATE_TYPES },
      // On the shared app, only invitations with a plan (src/lib/plan-limits.ts).
      ...withPlanWhere(),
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
      guests: {
        where: {
          status: "PENDING",
          phone: { not: null },
          rsvpReminderNotifiedAt: null,
          sentMessages: { none: { status: "SENT", createdAt: { gte: recentContactCutoff(now) } } },
        },
        select: { id: true, name: true, phone: true, secondPhone: true, slug: true },
      },
    },
  });

  let notified = 0;
  let failed = 0;

  for (const inv of invitations) {
    if (!inv.rsvpDeadlineDate || !isSameUtcDay(computeReminderTriggerDate(inv.rsvpDeadlineDate), now)) continue;
    if (!inv.slug) continue; // unreachable invitation, nothing to link to

    for (const guest of inv.guests) {
      if (!guest.phone || !guest.slug) continue;

      const sent = await sendAutoGuestMessage({
        guestId: guest.id,
        invitationId: inv.id,
        phone: guest.phone,
        secondPhone: guest.secondPhone,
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
